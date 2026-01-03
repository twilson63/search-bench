import type { SearchResult } from "../providers/types.js";
import { SCORING_CRITERIA } from "./criteria.js";

/**
 * Format search results for LLM evaluation
 */
export function formatResultsForEvaluation(results: SearchResult[]): string {
  if (results.length === 0) {
    return "No results returned.";
  }
  
  return results
    .map((result, index) => {
      return `[${index + 1}] ${result.title}
URL: ${result.url}
Snippet: ${result.snippet}`;
    })
    .join("\n\n");
}

/**
 * Build the evaluation prompt for the LLM judge
 */
export function buildEvaluationPrompt(query: string, results: SearchResult[]): string {
  const formattedResults = formatResultsForEvaluation(results);
  
  return `You are evaluating web search results for quality. Given a query and the search results from a provider, evaluate on these criteria.

QUERY: ${query}

SEARCH RESULTS:
${formattedResults}

Rate each criterion 0-3:

RELEVANCE (${SCORING_CRITERIA.relevance.weight * 100}%): ${SCORING_CRITERIA.relevance.description}
  0: ${SCORING_CRITERIA.relevance.scale[0]}  1: ${SCORING_CRITERIA.relevance.scale[1]}  2: ${SCORING_CRITERIA.relevance.scale[2]}  3: ${SCORING_CRITERIA.relevance.scale[3]}

ACCURACY (${SCORING_CRITERIA.accuracy.weight * 100}%): ${SCORING_CRITERIA.accuracy.description}
  0: ${SCORING_CRITERIA.accuracy.scale[0]}  1: ${SCORING_CRITERIA.accuracy.scale[1]}  2: ${SCORING_CRITERIA.accuracy.scale[2]}  3: ${SCORING_CRITERIA.accuracy.scale[3]}

COMPLETENESS (${SCORING_CRITERIA.completeness.weight * 100}%): ${SCORING_CRITERIA.completeness.description}
  0: ${SCORING_CRITERIA.completeness.scale[0]}  1: ${SCORING_CRITERIA.completeness.scale[1]}  2: ${SCORING_CRITERIA.completeness.scale[2]}  3: ${SCORING_CRITERIA.completeness.scale[3]}

SOURCE_QUALITY (${SCORING_CRITERIA.source_quality.weight * 100}%): ${SCORING_CRITERIA.source_quality.description}
  0: ${SCORING_CRITERIA.source_quality.scale[0]}  1: ${SCORING_CRITERIA.source_quality.scale[1]}  2: ${SCORING_CRITERIA.source_quality.scale[2]}  3: ${SCORING_CRITERIA.source_quality.scale[3]}

AI_USABILITY (${SCORING_CRITERIA.ai_usability.weight * 100}%): ${SCORING_CRITERIA.ai_usability.description}
  0: ${SCORING_CRITERIA.ai_usability.scale[0]}  1: ${SCORING_CRITERIA.ai_usability.scale[1]}  2: ${SCORING_CRITERIA.ai_usability.scale[2]}  3: ${SCORING_CRITERIA.ai_usability.scale[3]}

Output as JSON only, no additional text:
{
  "reasoning": "your brief analysis",
  "scores": {
    "relevance": 0-3,
    "accuracy": 0-3,
    "completeness": 0-3,
    "source_quality": 0-3,
    "ai_usability": 0-3
  },
  "weighted_score": 0-100,
  "issues": ["any problems found"]
}`;
}

/**
 * System prompt for the LLM judge
 */
export const JUDGE_SYSTEM_PROMPT = `You are an expert evaluator of web search results. Your job is to objectively assess the quality of search results for AI tool use.

Key considerations for AI Usability:
- Can an LLM extract a clear answer from these results?
- Is the content well-structured (not cluttered with ads/noise)?
- Are snippets self-contained or require clicking through?
- Would an AI agent be able to cite this source confidently?

Be strict but fair. Consider the intent behind the query.
Always output valid JSON matching the requested format.`;
