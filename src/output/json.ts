import { writeFileSync, mkdirSync } from "fs";
import { dirname } from "path";
import type { BenchmarkResults } from "../runner/benchmark.js";
import type { Config } from "../config/schema.js";

/**
 * JSON output structure
 */
interface JsonOutput {
  meta: {
    version: string;
    generated_at: string;
    judge: {
      provider: string;
      model: string;
    };
    duration_ms: number;
  };
  summary: {
    rankings: {
      overall: Array<{ provider: string; score: number; latency_avg_ms: number }>;
      by_category: Record<string, Array<{ provider: string; score: number }>>;
      fastest: string;
      most_reliable: string;
    };
    provider_stats: Array<{
      provider: string;
      score_avg: number;
      score_min: number;
      score_max: number;
      latency_avg_ms: number;
      success_rate: number;
      cost_usd: number;
    }>;
  };
  flagged_for_review: Array<{
    challenge_id: string;
    query: string;
    provider: string;
    score: number;
    issues: string[];
  }>;
  results: Array<{
    challenge_id: string;
    category: string;
    difficulty: string;
    query: string;
    provider: string;
    latency_ms: number;
    result_count: number;
    success: boolean;
    error?: string;
    evaluation?: {
      weighted_score: number;
      scores: {
        relevance: number;
        accuracy: number;
        completeness: number;
        source_quality: number;
        ai_usability: number;
      };
      reasoning: string;
      issues: string[];
    };
    results?: Array<{
      title: string;
      url: string;
      snippet: string;
    }>;
  }>;
}

/**
 * Generate JSON output from benchmark results
 */
export function generateJsonOutput(
  results: BenchmarkResults,
  config: Config,
  includeRawResponses: boolean
): JsonOutput {
  return {
    meta: {
      version: "1.0.0",
      generated_at: results.meta.endTime.toISOString(),
      judge: {
        provider: results.meta.judgeProvider,
        model: results.meta.judgeModel,
      },
      duration_ms: results.meta.durationMs,
    },
    summary: {
      rankings: {
        overall: results.rankings.overall.map((r) => {
          const providerResult = results.providers.find((p) => p.provider === r.provider);
          return {
            provider: r.provider,
            score: r.score,
            latency_avg_ms: providerResult?.metrics.avgLatencyMs || 0,
          };
        }),
        by_category: results.rankings.byCategory,
        fastest: results.rankings.fastest,
        most_reliable: results.rankings.mostReliable,
      },
      provider_stats: results.providers.map((p) => ({
        provider: p.provider,
        score_avg: p.scores.avg,
        score_min: p.scores.min,
        score_max: p.scores.max,
        latency_avg_ms: p.metrics.avgLatencyMs,
        success_rate: p.metrics.successRate,
        cost_usd: p.costUsd,
      })),
    },
    flagged_for_review: results.flaggedForReview.map((c) => ({
      challenge_id: c.challengeId,
      query: c.query,
      provider: c.provider,
      score: c.evaluation?.weighted_score || 0,
      issues: c.evaluation?.issues || [],
    })),
    results: results.providers.flatMap((p) =>
      p.challenges.map((c) => ({
        challenge_id: c.challengeId,
        category: c.category,
        difficulty: c.difficulty,
        query: c.query,
        provider: c.provider,
        latency_ms: c.execution.metrics.latencyMs,
        result_count: c.execution.metrics.resultCount,
        success: c.execution.metrics.success,
        error: c.error,
        evaluation: c.evaluation
          ? {
              weighted_score: c.evaluation.weighted_score,
              scores: c.evaluation.scores,
              reasoning: c.evaluation.reasoning,
              issues: c.evaluation.issues,
            }
          : undefined,
        results: includeRawResponses
          ? c.execution.results.map((r) => ({
              title: r.title,
              url: r.url,
              snippet: r.snippet,
            }))
          : undefined,
      }))
    ),
  };
}

/**
 * Write JSON output to file
 */
export function writeJsonOutput(
  results: BenchmarkResults,
  config: Config,
  filePath: string
): void {
  const output = generateJsonOutput(results, config, config.output.include_raw_responses);
  
  // Ensure directory exists
  mkdirSync(dirname(filePath), { recursive: true });
  
  writeFileSync(filePath, JSON.stringify(output, null, 2));
}
