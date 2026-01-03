import type { SearchProvider, ProviderFactory } from "./types.js";
import type { ProviderName, ProvidersConfig } from "../config/schema.js";
import { createTavilyProvider } from "./tavily.js";
import { createSerperProvider } from "./serper.js";
import { createBraveProvider } from "./brave.js";
import { createExaProvider } from "./exa.js";
import { createSerpAPIProvider } from "./serpapi.js";
import { createBingProvider } from "./bing.js";

/**
 * Registry of all available search providers
 */
const providerFactories: Record<ProviderName, ProviderFactory> = {
  tavily: createTavilyProvider,
  serper: createSerperProvider,
  brave: createBraveProvider,
  exa: createExaProvider,
  serpapi: createSerpAPIProvider,
  bing: createBingProvider,
};

/**
 * Create a provider instance by name with options
 */
export function createProvider(name: ProviderName, options: Record<string, unknown> = {}): SearchProvider {
  const factory = providerFactories[name];
  if (!factory) {
    throw new Error(`Unknown provider: ${name}`);
  }
  return factory(options);
}

/**
 * Create provider instances for all enabled providers
 */
export function createEnabledProviders(
  providersConfig: ProvidersConfig,
  enabledNames: ProviderName[]
): Map<ProviderName, SearchProvider> {
  const providers = new Map<ProviderName, SearchProvider>();
  
  for (const name of enabledNames) {
    const config = providersConfig[name];
    const provider = createProvider(name, config.options as Record<string, unknown>);
    providers.set(name, provider);
  }
  
  return providers;
}

/**
 * Get list of all available provider names
 */
export function getAvailableProviders(): ProviderName[] {
  return Object.keys(providerFactories) as ProviderName[];
}

/**
 * Provider metadata for display
 */
export const providerMeta: Record<ProviderName, { displayName: string; description: string; website: string }> = {
  tavily: {
    displayName: "Tavily",
    description: "AI-optimized search with included answers",
    website: "https://tavily.com",
  },
  serper: {
    displayName: "Serper",
    description: "Fast Google search results API",
    website: "https://serper.dev",
  },
  brave: {
    displayName: "Brave Search",
    description: "Independent index, privacy-focused",
    website: "https://brave.com/search/api",
  },
  exa: {
    displayName: "Exa",
    description: "Neural/semantic search engine",
    website: "https://exa.ai",
  },
  serpapi: {
    displayName: "SerpAPI",
    description: "Multi-engine search results",
    website: "https://serpapi.com",
  },
  bing: {
    displayName: "Bing",
    description: "Microsoft enterprise search",
    website: "https://www.microsoft.com/bing/apis",
  },
};
