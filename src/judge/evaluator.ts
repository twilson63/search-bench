import { generateText } from "ai";
import type { SearchResult } from "../providers/types.js";
import type { JudgeConfig } from "../config/schema.js";
import type { EvaluationResult, DimensionScores } from "./criteria.js";
import { calculateWeightedScore } from "./criteria.js";
import { buildEvaluationPrompt, JUDGE_SYSTEM_PROMPT } from "./prompts.js";
import { createJudgeModel } from "./models.js";

/**
 * LLM Judge for evaluating search results
 */
export class Evaluator {
  private model: ReturnType<typeof createJudgeModel>;
  private temperature: number;
  
  constructor(config: JudgeConfig) {
    this.model = createJudgeModel(config);
    this.temperature = config.temperature;
  }
  
  /**
   * Evaluate search results for a query
   */
  async evaluate(query: string, results: SearchResult[]): Promise<EvaluationResult> {
    // Handle empty results
    if (results.length === 0) {
      return {
        reasoning: "No search results were returned by the provider.",
        scores: {
          relevance: 0,
          accuracy: 0,
          completeness: 0,
          source_quality: 0,
          ai_usability: 0,
        },
        weighted_score: 0,
        issues: ["No results returned"],
      };
    }
    
    const prompt = buildEvaluationPrompt(query, results);
    
    try {
      const { text } = await generateText({
        model: this.model as Parameters<typeof generateText>[0]["model"],
        system: JUDGE_SYSTEM_PROMPT,
        prompt,
        temperature: this.temperature,
      });
      
      // Parse the JSON response
      const parsed = this.parseResponse(text);
      
      // Validate and normalize scores
      const scores = this.normalizeScores(parsed.scores);
      const weightedScore = calculateWeightedScore(scores);
      
      return {
        reasoning: parsed.reasoning || "No reasoning provided",
        scores,
        weighted_score: weightedScore,
        issues: Array.isArray(parsed.issues) ? parsed.issues : [],
      };
    } catch (error) {
      throw new Error(
        `Evaluation failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }
  
  /**
   * Parse JSON response from LLM
   */
  private parseResponse(text: string): {
    reasoning?: string;
    scores: Partial<DimensionScores>;
    issues?: string[];
  } {
    // Try to extract JSON from the response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON found in LLM response");
    }
    
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {
      throw new Error(`Failed to parse LLM response as JSON: ${text.slice(0, 200)}`);
    }
  }
  
  /**
   * Normalize scores to ensure they're valid (0-3)
   */
  private normalizeScores(scores: Partial<DimensionScores>): DimensionScores {
    const normalize = (value: unknown): number => {
      if (typeof value !== "number") return 0;
      return Math.max(0, Math.min(3, Math.round(value)));
    };
    
    return {
      relevance: normalize(scores.relevance),
      accuracy: normalize(scores.accuracy),
      completeness: normalize(scores.completeness),
      source_quality: normalize(scores.source_quality),
      ai_usability: normalize(scores.ai_usability),
    };
  }
}

/**
 * Create an evaluator instance
 */
export function createEvaluator(config: JudgeConfig): Evaluator {
  return new Evaluator(config);
}
