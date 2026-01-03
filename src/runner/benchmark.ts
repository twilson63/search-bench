import pLimit from "p-limit";
import type { Config, ProviderName } from "../config/schema.js";
import type { Challenge } from "../challenges/types.js";
import type { SearchProvider } from "../providers/types.js";
import type { EvaluationResult } from "../judge/criteria.js";
import { createEvaluator, type Evaluator } from "../judge/evaluator.js";
import { executeChallengeWithRetry, type ExecutionResult } from "./executor.js";
import { aggregateMetrics, calculateCost, calculateScoreStats, type ProviderMetrics, type QueryMetrics, type ScoreStats } from "./metrics.js";

/**
 * Result for a single challenge-provider combination
 */
export interface ChallengeResult {
  challengeId: string;
  category: string;
  difficulty: string;
  query: string;
  provider: ProviderName;
  execution: ExecutionResult;
  evaluation: EvaluationResult | null;
  error?: string;
}

/**
 * Aggregated results for a provider
 */
export interface ProviderResult {
  provider: ProviderName;
  challenges: ChallengeResult[];
  metrics: ProviderMetrics;
  scores: ScoreStats;
  costUsd: number;
  categoryScores: Record<string, ScoreStats>;
}

/**
 * Full benchmark results
 */
export interface BenchmarkResults {
  meta: {
    startTime: Date;
    endTime: Date;
    durationMs: number;
    judgeProvider: string;
    judgeModel: string;
    evaluationEnabled: boolean;
  };
  providers: ProviderResult[];
  flaggedForReview: ChallengeResult[];
  rankings: {
    overall: Array<{ provider: ProviderName; score: number }>;
    byCategory: Record<string, Array<{ provider: ProviderName; score: number }>>;
    fastest: ProviderName;
    mostReliable: ProviderName;
  };
}

/**
 * Progress callback for UI updates
 */
export interface ProgressCallback {
  onProviderStart?: (provider: ProviderName) => void;
  onProviderProgress?: (provider: ProviderName, completed: number, total: number) => void;
  onProviderComplete?: (provider: ProviderName) => void;
  onJudgeProgress?: (completed: number, total: number) => void;
  onChallengeComplete?: (result: ChallengeResult) => void;
}

/**
 * Main benchmark orchestrator
 */
export class BenchmarkRunner {
  private config: Config;
  private providers: Map<ProviderName, SearchProvider>;
  private evaluator: Evaluator | null;
  private challenges: Challenge[];
  private skipEvaluation: boolean;
  
  constructor(
    config: Config,
    providers: Map<ProviderName, SearchProvider>,
    challenges: Challenge[],
    skipEvaluation: boolean = false
  ) {
    this.config = config;
    this.providers = providers;
    this.challenges = challenges;
    this.skipEvaluation = skipEvaluation;
    
    // Only create evaluator if we're doing evaluation
    if (!skipEvaluation) {
      try {
        this.evaluator = createEvaluator(config.judge);
      } catch {
        this.evaluator = null;
        this.skipEvaluation = true;
      }
    } else {
      this.evaluator = null;
    }
  }
  
  /**
   * Run the full benchmark
   */
  async run(progress?: ProgressCallback): Promise<BenchmarkResults> {
    const startTime = new Date();
    
    // Create concurrency limiters
    const providerLimit = pLimit(this.config.benchmark.provider_concurrency);
    const judgeLimit = pLimit(this.config.benchmark.judge_concurrency);
    
    // Create per-provider rate limiters
    const providerRateLimiters = new Map<ProviderName, ReturnType<typeof pLimit>>();
    for (const [name] of this.providers) {
      const providerConfig = this.config.providers[name];
      const rateLimit = providerConfig?.rate_limit ?? this.config.benchmark.challenge_concurrency;
      providerRateLimiters.set(name, pLimit(rateLimit));
    }
    
    // Run all providers in parallel (up to concurrency limit)
    const providerPromises = Array.from(this.providers.entries()).map(
      ([name, provider]) =>
        providerLimit(() => this.runProvider(name, provider, providerRateLimiters.get(name)!, judgeLimit, progress))
    );
    
    const providerResults = await Promise.all(providerPromises);
    
    const endTime = new Date();
    
    // Calculate rankings
    const rankings = this.calculateRankings(providerResults);
    
    // Find flagged results
    const flaggedForReview = providerResults
      .flatMap((pr) => pr.challenges)
      .filter((cr) => 
        cr.evaluation && 
        cr.evaluation.weighted_score < this.config.output.flag_for_review_threshold
      );
    
    return {
      meta: {
        startTime,
        endTime,
        durationMs: endTime.getTime() - startTime.getTime(),
        judgeProvider: this.config.judge.provider,
        judgeModel: this.config.judge.model,
        evaluationEnabled: !this.skipEvaluation,
      },
      providers: providerResults,
      flaggedForReview,
      rankings,
    };
  }
  
  /**
   * Run all challenges for a single provider
   */
  private async runProvider(
    name: ProviderName,
    provider: SearchProvider,
    challengeLimit: ReturnType<typeof pLimit>,
    judgeLimit: ReturnType<typeof pLimit>,
    progress?: ProgressCallback
  ): Promise<ProviderResult> {
    progress?.onProviderStart?.(name);
    
    let completed = 0;
    
    // Run all challenges for this provider
    const challengePromises = this.challenges.map((challenge) =>
      challengeLimit(async () => {
        // Execute the search
        const execution = await executeChallengeWithRetry(
          provider,
          challenge,
          this.config.benchmark.timeout_ms,
          this.config.benchmark.retries
        );
        
        // Evaluate results (with judge concurrency limit) - only if evaluation is enabled
        let evaluation: EvaluationResult | null = null;
        let error: string | undefined;
        
        if (execution.metrics.success && this.evaluator && !this.skipEvaluation) {
          try {
            evaluation = await judgeLimit(() =>
              this.evaluator!.evaluate(challenge.query, execution.results)
            );
          } catch (e) {
            error = `Evaluation failed: ${e instanceof Error ? e.message : String(e)}`;
          }
        } else if (!execution.metrics.success) {
          error = execution.metrics.error;
        }
        
        completed++;
        progress?.onProviderProgress?.(name, completed, this.challenges.length);
        
        const result: ChallengeResult = {
          challengeId: challenge.id,
          category: challenge.category,
          difficulty: challenge.difficulty,
          query: challenge.query,
          provider: name,
          execution,
          evaluation,
          error,
        };
        
        progress?.onChallengeComplete?.(result);
        
        return result;
      })
    );
    
    const challenges = await Promise.all(challengePromises);
    progress?.onProviderComplete?.(name);
    
    // Calculate aggregated metrics
    const queryMetrics: QueryMetrics[] = challenges.map((c) => c.execution.metrics);
    const metrics = aggregateMetrics(queryMetrics);
    
    // Calculate score stats (only if we have evaluations)
    const scores = challenges
      .filter((c) => c.evaluation)
      .map((c) => c.evaluation!.weighted_score);
    const scoreStats = calculateScoreStats(scores);
    
    // Calculate category scores
    const categoryScores: Record<string, ScoreStats> = {};
    const categories = [...new Set(challenges.map((c) => c.category))];
    
    for (const category of categories) {
      const catScores = challenges
        .filter((c) => c.category === category && c.evaluation)
        .map((c) => c.evaluation!.weighted_score);
      categoryScores[category] = calculateScoreStats(catScores);
    }
    
    return {
      provider: name,
      challenges,
      metrics,
      scores: scoreStats,
      costUsd: calculateCost(name, challenges.length),
      categoryScores,
    };
  }
  
  /**
   * Calculate rankings from results
   */
  private calculateRankings(results: ProviderResult[]): BenchmarkResults["rankings"] {
    // Overall ranking by average score (or by success rate if no evaluations)
    const overall = results
      .map((r) => ({ 
        provider: r.provider, 
        score: r.scores.avg > 0 ? r.scores.avg : r.metrics.successRate 
      }))
      .sort((a, b) => b.score - a.score);
    
    // By category
    const categories = [...new Set(results.flatMap((r) => Object.keys(r.categoryScores)))];
    const byCategory: Record<string, Array<{ provider: ProviderName; score: number }>> = {};
    
    for (const category of categories) {
      byCategory[category] = results
        .filter((r) => r.categoryScores[category])
        .map((r) => ({ provider: r.provider, score: r.categoryScores[category].avg }))
        .sort((a, b) => b.score - a.score);
    }
    
    // Fastest (lowest avg latency)
    const fastest = results
      .filter((r) => r.metrics.successfulQueries > 0)
      .sort((a, b) => a.metrics.avgLatencyMs - b.metrics.avgLatencyMs)[0]?.provider || results[0]?.provider;
    
    // Most reliable (highest success rate)
    const mostReliable = results
      .sort((a, b) => b.metrics.successRate - a.metrics.successRate)[0]?.provider || results[0]?.provider;
    
    return {
      overall,
      byCategory,
      fastest,
      mostReliable,
    };
  }
}

/**
 * Create and run a benchmark
 */
export async function runBenchmark(
  config: Config,
  providers: Map<ProviderName, SearchProvider>,
  challenges: Challenge[],
  progress?: ProgressCallback,
  skipEvaluation: boolean = false
): Promise<BenchmarkResults> {
  const runner = new BenchmarkRunner(config, providers, challenges, skipEvaluation);
  return runner.run(progress);
}
