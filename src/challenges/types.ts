/**
 * Challenge difficulty levels
 */
export type Difficulty = "easy" | "medium" | "hard";

/**
 * Challenge category types
 */
export type Category = "factual" | "recent-events" | "technical" | "ai-tool-use" | "obscure";

/**
 * Single challenge definition
 */
export interface Challenge {
  /** Unique identifier */
  id: string;
  
  /** The search query to execute */
  query: string;
  
  /** Challenge category */
  category: Category;
  
  /** Difficulty level */
  difficulty: Difficulty;
  
  /** Description of the search intent */
  intent: string;
  
  /** Tags for filtering */
  tags: string[];
  
  /** Whether results are time-sensitive */
  time_sensitive?: boolean;
}

/**
 * Challenge set - a collection of challenges with metadata
 */
export interface ChallengeSet {
  /** Set name (e.g., "factual") */
  name: string;
  
  /** Description of the challenge set */
  description: string;
  
  /** Version */
  version: string;
  
  /** Challenges in this set */
  challenges: Challenge[];
}

/**
 * All challenge categories
 */
export const CATEGORIES: Category[] = ["factual", "recent-events", "technical", "ai-tool-use", "obscure"];

/**
 * All difficulty levels
 */
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];
