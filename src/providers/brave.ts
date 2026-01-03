import type { SearchProvider, SearchResponse, SearchResult } from "./types.js";
import { ProviderError } from "./types.js";
import { getProviderApiKey } from "../config/loader.js";

interface BraveOptions {
  count?: number;
}

interface BraveWebResult {
  title: string;
  url: string;
  description: string;
  age?: string;
}

interface BraveApiResponse {
  web?: {
    results: BraveWebResult[];
  };
  query?: {
    original: string;
  };
}

export function createBraveProvider(options: BraveOptions = {}): SearchProvider {
  const count = options.count || 10;
  
  return {
    name: "brave",
    
    async search(query: string): Promise<SearchResponse> {
      const apiKey = getProviderApiKey("brave");
      if (!apiKey) {
        throw new ProviderError("brave", "BRAVE_API_KEY not set");
      }
      
      const startTime = Date.now();
      
      try {
        const params = new URLSearchParams({
          q: query,
          count: count.toString(),
        });
        
        const response = await fetch(`https://api.search.brave.com/res/v1/web/search?${params}`, {
          method: "GET",
          headers: {
            "Accept": "application/json",
            "X-Subscription-Token": apiKey,
          },
        });
        
        const latencyMs = Date.now() - startTime;
        
        if (!response.ok) {
          const text = await response.text();
          throw new ProviderError("brave", `API error: ${response.status} - ${text}`, response.status);
        }
        
        const data = (await response.json()) as BraveApiResponse;
        
        const results: SearchResult[] = (data.web?.results || []).map((result) => ({
          title: result.title,
          url: result.url,
          snippet: result.description,
          raw: result,
        }));
        
        return {
          results,
          latencyMs,
          raw: data,
        };
      } catch (error) {
        if (error instanceof ProviderError) throw error;
        throw new ProviderError(
          "brave",
          error instanceof Error ? error.message : "Unknown error",
          undefined,
          error instanceof Error ? error : undefined
        );
      }
    },
  };
}
