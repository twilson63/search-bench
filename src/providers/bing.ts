import type { SearchProvider, SearchResponse, SearchResult } from "./types.js";
import { ProviderError } from "./types.js";
import { getProviderApiKey } from "../config/loader.js";

interface BingOptions {
  count?: number;
}

interface BingWebPage {
  name: string;
  url: string;
  snippet: string;
  dateLastCrawled?: string;
}

interface BingApiResponse {
  webPages?: {
    value: BingWebPage[];
    totalEstimatedMatches?: number;
  };
  queryContext?: {
    originalQuery: string;
  };
}

export function createBingProvider(options: BingOptions = {}): SearchProvider {
  const count = options.count || 10;
  
  return {
    name: "bing",
    
    async search(query: string): Promise<SearchResponse> {
      const apiKey = getProviderApiKey("bing");
      if (!apiKey) {
        throw new ProviderError("bing", "BING_API_KEY not set");
      }
      
      const startTime = Date.now();
      
      try {
        const params = new URLSearchParams({
          q: query,
          count: count.toString(),
        });
        
        const response = await fetch(`https://api.bing.microsoft.com/v7.0/search?${params}`, {
          method: "GET",
          headers: {
            "Ocp-Apim-Subscription-Key": apiKey,
          },
        });
        
        const latencyMs = Date.now() - startTime;
        
        if (!response.ok) {
          const text = await response.text();
          throw new ProviderError("bing", `API error: ${response.status} - ${text}`, response.status);
        }
        
        const data = (await response.json()) as BingApiResponse;
        
        const results: SearchResult[] = (data.webPages?.value || []).map((result) => ({
          title: result.name,
          url: result.url,
          snippet: result.snippet,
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
          "bing",
          error instanceof Error ? error.message : "Unknown error",
          undefined,
          error instanceof Error ? error : undefined
        );
      }
    },
  };
}
