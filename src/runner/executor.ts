import type { SearchProvider, SearchResponse, SearchResult } from "../providers/types.js";
import type { Challenge } from "../challenges/types.js";
import type { QueryMetrics } from "./metrics.js";

/**
 * Result of executing a single challenge against a provider
 */
export interface ExecutionResult {
  challengeId: string;
  query: string;
  results: SearchResult[];
  metrics: QueryMetrics;
  raw?: unknown;
}

/**
 * Execute a challenge query against a provider
 */
export async function executeChallenge(
  provider: SearchProvider,
  challenge: Challenge,
  timeoutMs: number
): Promise<ExecutionResult> {
  const startTime = Date.now();
  
  try {
    // Create timeout promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Request timeout")), timeoutMs);
    });
    
    // Race between search and timeout
    const response = await Promise.race([
      provider.search(challenge.query),
      timeoutPromise,
    ]) as SearchResponse;
    
    return {
      challengeId: challenge.id,
      query: challenge.query,
      results: response.results,
      metrics: {
        latencyMs: response.latencyMs,
        resultCount: response.results.length,
        success: true,
      },
      raw: response.raw,
    };
  } catch (error) {
    const latencyMs = Date.now() - startTime;
    
    return {
      challengeId: challenge.id,
      query: challenge.query,
      results: [],
      metrics: {
        latencyMs,
        resultCount: 0,
        success: false,
        error: error instanceof Error ? error.message : String(error),
      },
    };
  }
}

/**
 * Execute a single query (for the query command)
 */
export async function executeSingleQuery(
  provider: SearchProvider,
  query: string,
  timeoutMs: number
): Promise<ExecutionResult> {
  const challenge: Challenge = {
    id: "single-query",
    query,
    category: "factual",
    difficulty: "easy",
    intent: "User query",
    tags: [],
  };
  
  return executeChallenge(provider, challenge, timeoutMs);
}

/**
 * Execute challenges with retry logic
 */
export async function executeChallengeWithRetry(
  provider: SearchProvider,
  challenge: Challenge,
  timeoutMs: number,
  retries: number
): Promise<ExecutionResult> {
  let lastResult: ExecutionResult | null = null;
  
  for (let attempt = 0; attempt <= retries; attempt++) {
    const result = await executeChallenge(provider, challenge, timeoutMs);
    lastResult = result;
    
    if (result.metrics.success) {
      return result;
    }
    
    // Add small delay before retry
    if (attempt < retries) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }
  }
  
  return lastResult!;
}
