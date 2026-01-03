import type { SearchProvider, SearchResponse, SearchResult } from "./types.js";
import { ProviderError } from "./types.js";
import { getProviderApiKey } from "../config/loader.js";

interface ExaOptions {
  type?: "auto" | "neural" | "keyword";
  num_results?: number;
}

interface ExaResult {
  title: string;
  url: string;
  text?: string;
  highlights?: string[];
  score?: number;
  publishedDate?: string;
  author?: string;
}

interface ExaApiResponse {
  results: ExaResult[];
  autopromptString?: string;
}

export function createExaProvider(options: ExaOptions = {}): SearchProvider {
  const searchType = options.type || "auto";
  const numResults = options.num_results || 10;
  
  return {
    name: "exa",
    
    async search(query: string): Promise<SearchResponse> {
      const apiKey = getProviderApiKey("exa");
      if (!apiKey) {
        throw new ProviderError("exa", "EXA_API_KEY not set");
      }
      
      const startTime = Date.now();
      
      try {
        const response = await fetch("https://api.exa.ai/search", {
          method: "POST",
          headers: {
            "x-api-key": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query,
            type: searchType,
            numResults,
            contents: {
              text: { maxCharacters: 1000 },
              highlights: true,
            },
          }),
        });
        
        const latencyMs = Date.now() - startTime;
        
        if (!response.ok) {
          const text = await response.text();
          throw new ProviderError("exa", `API error: ${response.status} - ${text}`, response.status);
        }
        
        const data = (await response.json()) as ExaApiResponse;
        
        const results: SearchResult[] = data.results.map((result) => ({
          title: result.title || "",
          url: result.url,
          snippet: result.highlights?.join(" ") || result.text || "",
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
          "exa",
          error instanceof Error ? error.message : "Unknown error",
          undefined,
          error instanceof Error ? error : undefined
        );
      }
    },
  };
}
