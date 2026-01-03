import type { SearchProvider, SearchResponse, SearchResult } from "./types.js";
import { ProviderError } from "./types.js";
import { getProviderApiKey } from "../config/loader.js";

interface TavilyOptions {
  search_depth?: "basic" | "advanced";
  max_results?: number;
}

interface TavilyApiResult {
  title: string;
  url: string;
  content: string;
  score?: number;
  raw_content?: string;
}

interface TavilyApiResponse {
  query: string;
  answer?: string;
  results: TavilyApiResult[];
  response_time?: number;
}

export function createTavilyProvider(options: TavilyOptions = {}): SearchProvider {
  const searchDepth = options.search_depth || "advanced";
  const maxResults = options.max_results || 10;
  
  return {
    name: "tavily",
    
    async search(query: string): Promise<SearchResponse> {
      const apiKey = getProviderApiKey("tavily");
      if (!apiKey) {
        throw new ProviderError("tavily", "TAVILY_API_KEY not set");
      }
      
      const startTime = Date.now();
      
      try {
        const response = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            api_key: apiKey,
            query,
            search_depth: searchDepth,
            max_results: maxResults,
            include_answer: false,
            include_raw_content: false,
          }),
        });
        
        const latencyMs = Date.now() - startTime;
        
        if (!response.ok) {
          const text = await response.text();
          throw new ProviderError("tavily", `API error: ${response.status} - ${text}`, response.status);
        }
        
        const data = (await response.json()) as TavilyApiResponse;
        
        const results: SearchResult[] = data.results.map((result) => ({
          title: result.title,
          url: result.url,
          snippet: result.content,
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
          "tavily",
          error instanceof Error ? error.message : "Unknown error",
          undefined,
          error instanceof Error ? error : undefined
        );
      }
    },
  };
}
