import type { SearchProvider, SearchResponse, SearchResult } from "./types.js";
import { ProviderError } from "./types.js";
import { getProviderApiKey } from "../config/loader.js";

interface SerpAPIOptions {
  num?: number;
}

interface SerpAPIOrganicResult {
  title: string;
  link: string;
  snippet: string;
  position?: number;
}

interface SerpAPIResponse {
  organic_results?: SerpAPIOrganicResult[];
  search_parameters?: {
    q: string;
    num: string;
  };
}

export function createSerpAPIProvider(options: SerpAPIOptions = {}): SearchProvider {
  const num = options.num || 10;
  
  return {
    name: "serpapi",
    
    async search(query: string): Promise<SearchResponse> {
      const apiKey = getProviderApiKey("serpapi");
      if (!apiKey) {
        throw new ProviderError("serpapi", "SERPAPI_API_KEY not set");
      }
      
      const startTime = Date.now();
      
      try {
        const params = new URLSearchParams({
          q: query,
          api_key: apiKey,
          engine: "google",
          num: num.toString(),
        });
        
        const response = await fetch(`https://serpapi.com/search?${params}`, {
          method: "GET",
          headers: {
            "Accept": "application/json",
          },
        });
        
        const latencyMs = Date.now() - startTime;
        
        if (!response.ok) {
          const text = await response.text();
          throw new ProviderError("serpapi", `API error: ${response.status} - ${text}`, response.status);
        }
        
        const data = (await response.json()) as SerpAPIResponse;
        
        const results: SearchResult[] = (data.organic_results || []).map((result) => ({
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
          "serpapi",
          error instanceof Error ? error.message : "Unknown error",
          undefined,
          error instanceof Error ? error : undefined
        );
      }
    },
  };
}
