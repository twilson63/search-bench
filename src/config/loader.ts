import { readFileSync, existsSync } from "fs";
import { parse as parseYaml } from "yaml";
import { config as loadDotenv } from "dotenv";
import { ConfigSchema, type Config, type ProviderName, PROVIDER_NAMES } from "./schema.js";
import { defaultConfig } from "./defaults.js";

// Environment variable names for each provider
const PROVIDER_API_KEY_ENV: Record<ProviderName, string> = {
  tavily: "TAVILY_API_KEY",
  serper: "SERPER_API_KEY",
  brave: "BRAVE_API_KEY",
  exa: "EXA_API_KEY",
  serpapi: "SERPAPI_API_KEY",
  bing: "BING_API_KEY",
};

// Judge provider API key environment variables
const JUDGE_API_KEY_ENV: Record<string, string> = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  google: "GOOGLE_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
};

export interface LoadConfigResult {
  config: Config;
  warnings: string[];
  errors: string[];
}

export interface EnvKeys {
  judge: string | undefined;
  providers: Record<ProviderName, string | undefined>;
}

/**
 * Load environment variables from .env file
 */
export function loadEnv(): void {
  loadDotenv();
}

/**
 * Get all API keys from environment
 */
export function getApiKeys(): EnvKeys {
  return {
    judge: process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.GOOGLE_API_KEY,
    providers: {
      tavily: process.env.TAVILY_API_KEY,
      serper: process.env.SERPER_API_KEY,
      brave: process.env.BRAVE_API_KEY,
      exa: process.env.EXA_API_KEY,
      serpapi: process.env.SERPAPI_API_KEY,
      bing: process.env.BING_API_KEY,
    },
  };
}

/**
 * Get API key for a specific provider
 */
export function getProviderApiKey(provider: ProviderName): string | undefined {
  return process.env[PROVIDER_API_KEY_ENV[provider]];
}

/**
 * Get API key for the judge provider
 */
export function getJudgeApiKey(provider: string): string | undefined {
  return process.env[JUDGE_API_KEY_ENV[provider]];
}

/**
 * Load and validate configuration from file
 */
export function loadConfig(configPath: string = "config.yaml"): LoadConfigResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  
  // Load environment variables
  loadEnv();
  
  let rawConfig: unknown = {};
  
  // Try to load config file
  if (existsSync(configPath)) {
    try {
      const fileContent = readFileSync(configPath, "utf-8");
      rawConfig = parseYaml(fileContent);
    } catch (e) {
      errors.push(`Failed to parse config file: ${e instanceof Error ? e.message : String(e)}`);
      return { config: defaultConfig, warnings, errors };
    }
  } else {
    warnings.push(`Config file not found at ${configPath}, using defaults`);
  }
  
  // Validate and parse config
  const parseResult = ConfigSchema.safeParse(rawConfig);
  
  if (!parseResult.success) {
    errors.push(`Config validation failed: ${parseResult.error.message}`);
    return { config: defaultConfig, warnings, errors };
  }
  
  const config = parseResult.data;
  
  // Check for missing API keys
  const judgeApiKey = getJudgeApiKey(config.judge.provider);
  if (!judgeApiKey) {
    warnings.push(`Missing API key for judge provider: ${JUDGE_API_KEY_ENV[config.judge.provider]}`);
  }
  
  // Check enabled providers have API keys
  for (const providerName of PROVIDER_NAMES) {
    const providerConfig = config.providers[providerName];
    if (providerConfig.enabled) {
      const apiKey = getProviderApiKey(providerName);
      if (!apiKey) {
        warnings.push(`Provider ${providerName} is enabled but ${PROVIDER_API_KEY_ENV[providerName]} is not set`);
      }
    }
  }
  
  return { config, warnings, errors };
}

/**
 * Get list of enabled providers with valid API keys
 */
export function getEnabledProviders(config: Config): ProviderName[] {
  return PROVIDER_NAMES.filter((name) => {
    const providerConfig = config.providers[name];
    const apiKey = getProviderApiKey(name);
    return providerConfig.enabled && apiKey;
  });
}

/**
 * Validate that all required components are configured
 */
export function validateConfig(config: Config): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  
  // Check judge configuration
  const judgeApiKey = getJudgeApiKey(config.judge.provider);
  if (!judgeApiKey) {
    issues.push(`Judge provider '${config.judge.provider}' requires ${JUDGE_API_KEY_ENV[config.judge.provider]} to be set`);
  }
  
  // Check at least one provider is enabled and has API key
  const enabledProviders = getEnabledProviders(config);
  if (enabledProviders.length === 0) {
    issues.push("No providers are enabled with valid API keys");
  }
  
  // Check challenge sets exist
  if (config.benchmark.challenge_sets.length === 0) {
    issues.push("No challenge sets configured");
  }
  
  return {
    valid: issues.length === 0,
    issues,
  };
}
