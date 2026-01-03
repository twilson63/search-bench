import type { SearchProvider, SearchResponse, SearchResult } from "./types.js";
import { ProviderError } from "./types.js";
import { getProviderApiKey } from "../config/loader.js";

interface SerperOptions {
  num?: number;
}

interface SerperOrganicResult {
  title: string;
  link: string;
  snippet: string;
  position?: number;
}

interface SerperApiResponse {
  organic: SerperOrganicResult[];
  searchParameters?: {
    q: string;
    num: number;
  };
}

export function createSerperProvider(options: SerperOptions = {}): SearchProvider {
  const num = options.num || 10;
  
  return {
    name: "serper",
    
    async search(query: string): Promise<SearchResponse> {
      const apiKey = getProviderApiKey("serper");
      if (!apiKey) {
        throw new ProviderError("serper", "SERPER_API_KEY not set");
      }
      
      const startTime = Date.now();
      
      try {
        const response = await fetch("https://google.serper.dev/search", {
          method: "POST",
          headers: {
            "X-API-KEY": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            q: query,
            num,
          }),
        });
        
        const latencyMs = Date.now() - startTime;
        
        if (!response.ok) {
          const text = await response.text();
          throw new ProviderError("serper", `API error: ${response.status} - ${text}`, response.status);
        }
        
        const data = (await response.json()) as SerperApiResponse;
        
        const results: SearchResult[] = (data.organic || []).map((result) => ({
          title: result.title,
          url: result.link,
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
          "serper",
          error instanceof Error ? error.message : "Unknown error",
          undefined,
          error instanceof Error ? error : undefined
        );
      }
    },
  };
}
