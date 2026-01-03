# Adding New Search Providers

This guide explains how to add a new search provider to search-bench.

## Overview

Each provider implements the `SearchProvider` interface and is registered in the provider registry. The process involves:

1. Creating a provider implementation file
2. Registering the provider in the registry
3. Adding configuration schema
4. Updating environment variable documentation

## Step 1: Create Provider Implementation

Create a new file in `src/providers/` for your provider:

```typescript
// src/providers/myprovider.ts
import type { SearchProvider, SearchResponse, SearchResult } from "./types.js";
import { ProviderError } from "./types.js";
import { getProviderApiKey } from "../config/loader.js";

interface MyProviderOptions {
  // Define provider-specific options
  max_results?: number;
}

interface MyProviderApiResponse {
  // Define the API response structure
  results: Array<{
    title: string;
    url: string;
    description: string;
  }>;
}

export function createMyProvider(options: MyProviderOptions = {}): SearchProvider {
  const maxResults = options.max_results || 10;
  
  return {
    name: "myprovider",
    
    async search(query: string): Promise<SearchResponse> {
      const apiKey = getProviderApiKey("myprovider");
      if (!apiKey) {
        throw new ProviderError("myprovider", "MYPROVIDER_API_KEY not set");
      }
      
      const startTime = Date.now();
      
      try {
        const response = await fetch("https://api.myprovider.com/search", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query,
            limit: maxResults,
          }),
        });
        
        const latencyMs = Date.now() - startTime;
        
        if (!response.ok) {
          const text = await response.text();
          throw new ProviderError("myprovider", `API error: ${response.status} - ${text}`, response.status);
        }
        
        const data = (await response.json()) as MyProviderApiResponse;
        
        // Transform results to standard format
        const results: SearchResult[] = data.results.map((result) => ({
          title: result.title,
          url: result.url,
          snippet: result.description,
          raw: result, // Preserve raw data for debugging
        }));
        
        return {
          results,
          latencyMs,
          raw: data,
        };
      } catch (error) {
        if (error instanceof ProviderError) throw error;
        throw new ProviderError(
          "myprovider",
          error instanceof Error ? error.message : "Unknown error",
          undefined,
          error instanceof Error ? error : undefined
        );
      }
    },
  };
}
```

## Step 2: Register the Provider

Update `src/providers/registry.ts`:

```typescript
import { createMyProvider } from "./myprovider.js";

// Add to providerFactories
const providerFactories: Record<ProviderName, ProviderFactory> = {
  // ... existing providers
  myprovider: createMyProvider,
};

// Add to providerMeta
export const providerMeta: Record<ProviderName, { displayName: string; description: string; website: string }> = {
  // ... existing providers
  myprovider: {
    displayName: "My Provider",
    description: "Description of what this provider does",
    website: "https://myprovider.com",
  },
};
```

Export from `src/providers/index.ts`:

```typescript
export { createMyProvider } from "./myprovider.js";
```

## Step 3: Add Configuration Schema

Update `src/config/schema.ts`:

```typescript
// Add options schema
export const MyProviderOptionsSchema = z.object({
  max_results: z.number().min(1).max(50).default(10),
});

// Add to ProvidersConfigSchema
export const ProvidersConfigSchema = z.object({
  // ... existing providers
  myprovider: ProviderConfigSchema.extend({
    options: MyProviderOptionsSchema.default({}),
  }).default({}),
});

// Update ProviderName type
export type ProviderName = keyof ProvidersConfig;
export const PROVIDER_NAMES: ProviderName[] = [
  // ... existing providers
  "myprovider"
];
```

Update `src/config/loader.ts`:

```typescript
const PROVIDER_API_KEY_ENV: Record<ProviderName, string> = {
  // ... existing providers
  myprovider: "MYPROVIDER_API_KEY",
};
```

## Step 4: Add Cost Information

Update `src/runner/metrics.ts`:

```typescript
export const PROVIDER_COST_PER_QUERY: Record<ProviderName, number> = {
  // ... existing providers
  myprovider: 0.002, // USD per query
};
```

## Step 5: Update Documentation

Add the API key to `.env.example`:

```bash
MYPROVIDER_API_KEY=...
```

Update the default configuration in `src/config/defaults.ts`:

```typescript
myprovider: {
  enabled: false,
  options: {
    max_results: 10,
  },
},
```

## Testing Your Provider

1. Add your API key to `.env`
2. Enable the provider in `config.yaml`
3. Test with a single query:

```bash
npm run dev -- query "test query" --provider myprovider
```

4. Run the full benchmark:

```bash
npm run dev -- run --providers myprovider
```

## Best Practices

1. **Error Handling**: Always use `ProviderError` for consistent error handling
2. **Timeouts**: Respect the timeout passed by the executor
3. **Rate Limiting**: Consider implementing retry logic if the API has rate limits
4. **Raw Data**: Preserve raw API responses for debugging
5. **Normalization**: Ensure results conform to the `SearchResult` interface
6. **Cost Accuracy**: Update the cost-per-query based on actual provider pricing

## Submitting Your Provider

1. Create a feature branch
2. Implement the provider following this guide
3. Add tests if applicable
4. Submit a pull request with:
   - Description of the provider
   - Link to API documentation
   - Pricing information
