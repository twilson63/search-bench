import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { JudgeConfig } from "../config/schema.js";
import { getJudgeApiKey } from "../config/loader.js";

// Use a more permissive type to avoid version mismatches
type AnyLanguageModel = ReturnType<ReturnType<typeof createOpenAI>> | 
                        ReturnType<ReturnType<typeof createAnthropic>> |
                        ReturnType<ReturnType<typeof createGoogleGenerativeAI>>;

/**
 * Create an LLM model instance based on config
 */
export function createJudgeModel(config: JudgeConfig): AnyLanguageModel {
  const apiKey = getJudgeApiKey(config.provider);
  
  if (!apiKey) {
    throw new Error(`API key not found for judge provider: ${config.provider}`);
  }
  
  switch (config.provider) {
    case "openai": {
      const openai = createOpenAI({ apiKey });
      return openai(config.model);
    }
    case "anthropic": {
      const anthropic = createAnthropic({ apiKey });
      return anthropic(config.model);
    }
    case "google": {
      const google = createGoogleGenerativeAI({ apiKey });
      return google(config.model);
    }
    case "openrouter": {
      // OpenRouter uses OpenAI-compatible API
      const openrouter = createOpenAI({
        apiKey,
        baseURL: "https://openrouter.ai/api/v1",
      });
      return openrouter(config.model);
    }
    default:
      throw new Error(`Unknown judge provider: ${config.provider}`);
  }
}

/**
 * Get default model for a provider
 */
export function getDefaultModel(provider: string): string {
  switch (provider) {
    case "openai":
      return "gpt-4-turbo";
    case "anthropic":
      return "claude-3-opus-20240229";
    case "google":
      return "gemini-pro";
    case "openrouter":
      return "openai/gpt-4-turbo";
    default:
      return "gpt-4-turbo";
  }
}
