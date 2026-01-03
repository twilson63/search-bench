import { readFileSync, existsSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import type { Challenge, ChallengeSet, Category } from "./types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Built-in challenge sets location
const BUILTIN_SETS_DIR = join(__dirname, "sets");

/**
 * Load a single challenge set from a JSON file
 */
export function loadChallengeSet(filePath: string): ChallengeSet {
  if (!existsSync(filePath)) {
    throw new Error(`Challenge set not found: ${filePath}`);
  }
  
  const content = readFileSync(filePath, "utf-8");
  return JSON.parse(content) as ChallengeSet;
}

/**
 * Load a built-in challenge set by name
 */
export function loadBuiltinChallengeSet(name: string): ChallengeSet {
  const filePath = join(BUILTIN_SETS_DIR, `${name}.json`);
  return loadChallengeSet(filePath);
}

/**
 * Get list of available built-in challenge set names
 */
export function getBuiltinChallengeSetNames(): string[] {
  if (!existsSync(BUILTIN_SETS_DIR)) {
    return [];
  }
  
  return readdirSync(BUILTIN_SETS_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) => file.replace(".json", ""));
}

/**
 * Load multiple challenge sets by name
 */
export function loadChallengeSets(names: string[]): ChallengeSet[] {
  return names.map((name) => {
    try {
      return loadBuiltinChallengeSet(name);
    } catch {
      throw new Error(`Failed to load challenge set: ${name}`);
    }
  });
}

/**
 * Get all challenges from multiple sets, optionally filtered
 */
export function getChallenges(
  sets: ChallengeSet[],
  options: {
    categories?: Category[];
    difficulties?: ("easy" | "medium" | "hard")[];
    tags?: string[];
  } = {}
): Challenge[] {
  let challenges: Challenge[] = sets.flatMap((set) => set.challenges);
  
  if (options.categories && options.categories.length > 0) {
    challenges = challenges.filter((c) => options.categories!.includes(c.category));
  }
  
  if (options.difficulties && options.difficulties.length > 0) {
    challenges = challenges.filter((c) => options.difficulties!.includes(c.difficulty));
  }
  
  if (options.tags && options.tags.length > 0) {
    challenges = challenges.filter((c) =>
      options.tags!.some((tag) => c.tags.includes(tag))
    );
  }
  
  return challenges;
}

/**
 * Get challenge statistics
 */
export function getChallengeStats(challenges: Challenge[]): {
  total: number;
  byCategory: Record<string, number>;
  byDifficulty: Record<string, number>;
} {
  const byCategory: Record<string, number> = {};
  const byDifficulty: Record<string, number> = {};
  
  for (const challenge of challenges) {
    byCategory[challenge.category] = (byCategory[challenge.category] || 0) + 1;
    byDifficulty[challenge.difficulty] = (byDifficulty[challenge.difficulty] || 0) + 1;
  }
  
  return {
    total: challenges.length,
    byCategory,
    byDifficulty,
  };
}
