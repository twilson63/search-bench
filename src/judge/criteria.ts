/**
 * Scoring dimensions and their weights
 */
export const SCORING_CRITERIA = {
  relevance: {
    name: "Relevance",
    weight: 0.25,
    description: "Do results directly address the query?",
    scale: {
      0: "Off-topic",
      1: "Tangential",
      2: "Partially relevant",
      3: "Directly relevant",
    },
  },
  accuracy: {
    name: "Accuracy",
    weight: 0.25,
    description: "Is information factually correct?",
    scale: {
      0: "Incorrect",
      1: "Mixed",
      2: "Mostly accurate",
      3: "Fully accurate",
    },
  },
  completeness: {
    name: "Completeness",
    weight: 0.15,
    description: "Does it cover all aspects of the query?",
    scale: {
      0: "Missing critical info",
      1: "Basic coverage",
      2: "Good coverage",
      3: "Comprehensive",
    },
  },
  source_quality: {
    name: "Source Quality",
    weight: 0.10,
    description: "Are sources authoritative?",
    scale: {
      0: "Unreliable",
      1: "Mixed quality",
      2: "Generally reliable",
      3: "Highly authoritative",
    },
  },
  ai_usability: {
    name: "AI Usability",
    weight: 0.25,
    description: "Can an AI agent use this effectively?",
    scale: {
      0: "Unusable",
      1: "Requires significant processing",
      2: "Usable with some effort",
      3: "Immediately actionable",
    },
  },
} as const;

export type ScoreDimension = keyof typeof SCORING_CRITERIA;

export interface DimensionScores {
  relevance: number;
  accuracy: number;
  completeness: number;
  source_quality: number;
  ai_usability: number;
}

export interface EvaluationResult {
  reasoning: string;
  scores: DimensionScores;
  weighted_score: number;
  issues: string[];
}

/**
 * Calculate weighted score from individual dimension scores (0-3 scale each)
 * Returns a 0-100 score
 */
export function calculateWeightedScore(scores: DimensionScores): number {
  let weightedSum = 0;
  
  for (const [dimension, criteria] of Object.entries(SCORING_CRITERIA)) {
    const score = scores[dimension as ScoreDimension];
    weightedSum += (score / 3) * criteria.weight;
  }
  
  return Math.round(weightedSum * 100);
}
