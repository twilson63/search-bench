/**
 * Standard search result format returned by all providers
 */
export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  raw?: unknown; // Provider-specific raw data
}

/**
 * Response from a search provider
 */
export interface SearchResponse {
  results: SearchResult[];
  latencyMs: number;
  raw?: unknown; // Full raw API response
}

/**
 * Search provider interface - all providers must implement this
 */
export interface SearchProvider {
  /** Unique provider name */
  name: string;
  
  /** Execute a search query */
  search(query: string): Promise<SearchResponse>;
}

/**
 * Provider factory function type
 */
export type ProviderFactory = (options: Record<string, unknown>) => SearchProvider;

/**
 * Error thrown when a provider fails
 */
export class ProviderError extends Error {
  constructor(
    public provider: string,
    message: string,
    public statusCode?: number,
    public cause?: Error
  ) {
    super(`[${provider}] ${message}`);
    this.name = "ProviderError";
  }
}
