import type { ProviderName } from "../config/schema.js";
import type { EvaluationResult } from "../judge/criteria.js";

/**
 * Performance metrics for a single query
 */
export interface QueryMetrics {
  latencyMs: number;
  resultCount: number;
  success: boolean;
  error?: string;
}

/**
 * Aggregated metrics for a provider
 */
export interface ProviderMetrics {
  totalQueries: number;
  successfulQueries: number;
  failedQueries: number;
  avgLatencyMs: number;
  minLatencyMs: number;
  maxLatencyMs: number;
  avgResultCount: number;
  successRate: number;
}

/**
 * Cost per query for each provider (in USD)
 * These are approximate and should be updated based on actual pricing
 */
export const PROVIDER_COST_PER_QUERY: Record<ProviderName, number> = {
  tavily: 0.002,
  serper: 0.001,
  brave: 0.005,
  exa: 0.005,
  serpapi: 0.006,
  bing: 0.003,
};

/**
 * Calculate aggregated metrics from individual query metrics
 */
export function aggregateMetrics(queryMetrics: QueryMetrics[]): ProviderMetrics {
  if (queryMetrics.length === 0) {
    return {
      totalQueries: 0,
      successfulQueries: 0,
      failedQueries: 0,
      avgLatencyMs: 0,
      minLatencyMs: 0,
      maxLatencyMs: 0,
      avgResultCount: 0,
      successRate: 0,
    };
  }
  
  const successful = queryMetrics.filter((m) => m.success);
  const latencies = successful.map((m) => m.latencyMs);
  const resultCounts = successful.map((m) => m.resultCount);
  
  return {
    totalQueries: queryMetrics.length,
    successfulQueries: successful.length,
    failedQueries: queryMetrics.length - successful.length,
    avgLatencyMs: latencies.length > 0 
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) 
      : 0,
    minLatencyMs: latencies.length > 0 ? Math.min(...latencies) : 0,
    maxLatencyMs: latencies.length > 0 ? Math.max(...latencies) : 0,
    avgResultCount: resultCounts.length > 0 
      ? Math.round(resultCounts.reduce((a, b) => a + b, 0) / resultCounts.length * 10) / 10 
      : 0,
    successRate: queryMetrics.length > 0 
      ? Math.round((successful.length / queryMetrics.length) * 100) 
      : 0,
  };
}

/**
 * Calculate cost for a provider based on query count
 */
export function calculateCost(provider: ProviderName, queryCount: number): number {
  return PROVIDER_COST_PER_QUERY[provider] * queryCount;
}

/**
 * Score statistics
 */
export interface ScoreStats {
  avg: number;
  min: number;
  max: number;
  median: number;
}

/**
 * Calculate score statistics from evaluation results
 */
export function calculateScoreStats(scores: number[]): ScoreStats {
  if (scores.length === 0) {
    return { avg: 0, min: 0, max: 0, median: 0 };
  }
  
  const sorted = [...scores].sort((a, b) => a - b);
  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10;
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const median = sorted.length % 2 === 0
    ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
    : sorted[Math.floor(sorted.length / 2)];
  
  return { avg, min, max, median };
}
