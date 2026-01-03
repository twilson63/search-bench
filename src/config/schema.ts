import { z } from "zod";

// Judge configuration schema
export const JudgeConfigSchema = z.object({
  provider: z.enum(["openai", "anthropic", "google", "openrouter"]).default("openai"),
  model: z.string().default("gpt-4-turbo"),
  temperature: z.number().min(0).max(2).default(0.1),
});

// Provider options schemas
export const TavilyOptionsSchema = z.object({
  search_depth: z.enum(["basic", "advanced"]).default("advanced"),
  max_results: z.number().min(1).max(20).default(10),
});

export const SerperOptionsSchema = z.object({
  num: z.number().min(1).max(100).default(10),
});

export const BraveOptionsSchema = z.object({
  count: z.number().min(1).max(20).default(10),
});

export const ExaOptionsSchema = z.object({
  type: z.enum(["auto", "neural", "keyword"]).default("auto"),
  num_results: z.number().min(1).max(20).default(10),
});

export const SerpAPIOptionsSchema = z.object({
  num: z.number().min(1).max(100).default(10),
});

export const BingOptionsSchema = z.object({
  count: z.number().min(1).max(50).default(10),
});

// Individual provider config schema
export const ProviderConfigSchema = z.object({
  enabled: z.boolean().default(false),
  rate_limit: z.number().min(1).max(10).optional(),
  options: z.record(z.unknown()).default({}),
});

// All providers schema
export const ProvidersConfigSchema = z.object({
  tavily: ProviderConfigSchema.extend({
    options: TavilyOptionsSchema.default({}),
  }).default({}),
  serper: ProviderConfigSchema.extend({
    options: SerperOptionsSchema.default({}),
  }).default({}),
  brave: ProviderConfigSchema.extend({
    options: BraveOptionsSchema.default({}),
  }).default({}),
  exa: ProviderConfigSchema.extend({
    options: ExaOptionsSchema.default({}),
  }).default({}),
  serpapi: ProviderConfigSchema.extend({
    options: SerpAPIOptionsSchema.default({}),
  }).default({}),
  bing: ProviderConfigSchema.extend({
    options: BingOptionsSchema.default({}),
  }).default({}),
});

// Benchmark settings schema
export const BenchmarkConfigSchema = z.object({
  provider_concurrency: z.number().min(1).max(10).default(4),
  challenge_concurrency: z.number().min(1).max(10).default(3),
  judge_concurrency: z.number().min(1).max(10).default(5),
  timeout_ms: z.number().min(1000).max(120000).default(30000),
  retries: z.number().min(0).max(5).default(1),
  challenge_sets: z.array(z.string()).default(["factual", "recent-events", "technical", "ai-tool-use"]),
});

// Output settings schema
export const OutputConfigSchema = z.object({
  directory: z.string().default("./results"),
  include_raw_responses: z.boolean().default(false),
  flag_for_review_threshold: z.number().min(0).max(100).default(70),
});

// Main configuration schema
export const ConfigSchema = z.object({
  version: z.string().default("1.0"),
  judge: JudgeConfigSchema.default({}),
  providers: ProvidersConfigSchema.default({}),
  benchmark: BenchmarkConfigSchema.default({}),
  output: OutputConfigSchema.default({}),
});

// Type exports
export type JudgeConfig = z.infer<typeof JudgeConfigSchema>;
export type ProviderConfig = z.infer<typeof ProviderConfigSchema>;
export type ProvidersConfig = z.infer<typeof ProvidersConfigSchema>;
export type BenchmarkConfig = z.infer<typeof BenchmarkConfigSchema>;
export type OutputConfig = z.infer<typeof OutputConfigSchema>;
export type Config = z.infer<typeof ConfigSchema>;

// Provider names type
export type ProviderName = keyof ProvidersConfig;
export const PROVIDER_NAMES: ProviderName[] = ["tavily", "serper", "brave", "exa", "serpapi", "bing"];
