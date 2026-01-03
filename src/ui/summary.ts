import chalk from "chalk";
import boxen from "boxen";
import type { BenchmarkResults, ProviderResult } from "../runner/benchmark.js";
import type { ProviderName } from "../config/schema.js";

/**
 * ASCII art banner
 */
const BANNER = `
███████╗███████╗ █████╗ ██████╗  ██████╗██╗  ██╗
██╔════╝██╔════╝██╔══██╗██╔══██╗██╔════╝██║  ██║
███████╗█████╗  ███████║██████╔╝██║     ███████║
╚════██║██╔══╝  ██╔══██║██╔══██╗██║     ██╔══██║
███████║███████╗██║  ██║██║  ██║╚██████╗██║  ██║
╚══════╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝  BENCHMARK COMPLETE`;

/**
 * Format duration in human-readable format
 */
function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${seconds}s`;
}

/**
 * Create a progress bar string
 */
function createBar(value: number, max: number, width: number): string {
  const filled = Math.round((value / max) * width);
  const empty = width - filled;
  return chalk.green("█".repeat(filled)) + chalk.gray("░".repeat(empty));
}

/**
 * Format currency
 */
function formatCurrency(value: number): string {
  return `$${value.toFixed(3)}`;
}

/**
 * Format latency
 */
function formatLatency(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

/**
 * Get rank emoji
 */
function getRankEmoji(rank: number): string {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `${rank}`;
}

/**
 * Get special badge for a provider
 */
function getProviderBadge(
  provider: ProviderName,
  results: BenchmarkResults
): string {
  const badges: string[] = [];
  
  if (results.rankings.overall[0]?.provider === provider) {
    badges.push(chalk.yellow("BEST"));
  }
  if (results.rankings.fastest === provider) {
    badges.push(chalk.cyan("⚡ FASTEST"));
  }
  if (results.rankings.mostReliable === provider) {
    badges.push(chalk.green("RELIABLE"));
  }
  
  return badges.join(" ");
}

/**
 * Display the summary screen
 */
export function displaySummary(results: BenchmarkResults, outputPaths: { md: string; json: string }): void {
  console.log();
  console.log(boxen(chalk.cyan(BANNER), {
    padding: 1,
    borderStyle: "round",
    borderColor: "cyan",
  }));
  console.log();
  
  const hasEvaluation = results.meta.evaluationEnabled && 
    results.providers.some((p) => p.challenges.some((c) => c.evaluation));
  
  // Overall Rankings
  console.log(chalk.bold.white("  OVERALL RANKINGS"));
  if (!hasEvaluation) {
    console.log(chalk.gray("  (Ranked by success rate - LLM evaluation disabled)"));
  }
  console.log(chalk.gray("  " + "═".repeat(55)));
  console.log();
  
  const maxScore = 100;
  const barWidth = 40;
  
  results.rankings.overall.forEach((rank, index) => {
    const providerResult = results.providers.find((p) => p.provider === rank.provider);
    const badge = getProviderBadge(rank.provider, results);
    const score = rank.score.toFixed(1).padStart(5);
    const bar = createBar(rank.score, maxScore, barWidth);
    const rankNum = getRankEmoji(index + 1).padStart(3);
    const suffix = hasEvaluation ? "" : "%";
    
    console.log(`  ${rankNum}  ${chalk.cyan(rank.provider.padEnd(10))} ${bar} ${score}${suffix}   ${badge}`);
  });
  console.log();
  
  // Category Winners - only show if we have evaluation scores
  if (hasEvaluation && Object.keys(results.rankings.byCategory).length > 0) {
    console.log(chalk.bold.white("  CATEGORY WINNERS"));
    console.log(chalk.gray("  " + "═".repeat(55)));
    console.log();
    
    const categories = Object.keys(results.rankings.byCategory);
    for (const category of categories) {
      const winner = results.rankings.byCategory[category][0];
      if (winner && winner.score > 0) {
        const bar = createBar(winner.score, maxScore, barWidth);
        console.log(`  ${chalk.white(category.padEnd(15))} ${chalk.cyan(winner.provider.padEnd(10))} ${winner.score.toFixed(1)}  ${bar}`);
      }
    }
    console.log();
  }
  
  // Performance Stats
  console.log(chalk.bold.white("  PERFORMANCE STATS"));
  console.log(chalk.gray("  " + "═".repeat(55)));
  console.log();
  console.log(chalk.gray("  Provider     Latency (avg)    Cost/Query    Success Rate"));
  console.log(chalk.gray("  " + "─".repeat(55)));
  
  // Sort by latency for display
  const sortedByLatency = [...results.providers].sort(
    (a, b) => a.metrics.avgLatencyMs - b.metrics.avgLatencyMs
  );
  
  for (const provider of sortedByLatency) {
    const latency = formatLatency(provider.metrics.avgLatencyMs).padStart(5);
    const fastest = results.rankings.fastest === provider.provider ? chalk.cyan("⚡") : " ";
    const cost = formatCurrency(provider.costUsd / provider.metrics.totalQueries).padStart(7);
    const success = `${provider.metrics.successRate}%`.padStart(4);
    
    console.log(`  ${chalk.cyan(provider.provider.padEnd(12))} ${latency} ${fastest}        ${cost}        ${success}`);
  }
  console.log();
  
  // Flagged for Review
  if (results.flaggedForReview.length > 0) {
    console.log(chalk.yellow(`  ⚠️  FLAGGED FOR REVIEW: ${results.flaggedForReview.length} results scored below threshold`));
    console.log();
  }
  
  // Output files
  console.log(chalk.gray("  📄 Reports saved:"));
  console.log(chalk.gray(`     → ${outputPaths.md}`));
  console.log(chalk.gray(`     → ${outputPaths.json}`));
  console.log();
  
  // Summary stats
  const totalChallenges = results.providers.reduce((sum, p) => sum + p.challenges.length, 0);
  const totalJudgeCalls = results.providers.reduce(
    (sum, p) => sum + p.challenges.filter((c) => c.evaluation).length,
    0
  );
  
  const evalStr = hasEvaluation ? `Judge calls: ${totalJudgeCalls}` : "LLM evaluation: disabled";
  console.log(chalk.gray(`  Total time: ${formatDuration(results.meta.durationMs)} | Challenges: ${totalChallenges} | ${evalStr}`));
  console.log();
}

/**
 * Display quick query result
 */
export function displayQueryResult(
  provider: ProviderName,
  query: string,
  results: Array<{ title: string; url: string; snippet: string }>,
  latencyMs: number,
  evaluation?: { weighted_score: number; reasoning: string }
): void {
  console.log();
  console.log(chalk.bold(`Query: ${query}`));
  console.log(chalk.gray(`Provider: ${provider} | Latency: ${formatLatency(latencyMs)} | Results: ${results.length}`));
  console.log();
  
  if (results.length === 0) {
    console.log(chalk.yellow("No results returned"));
    return;
  }
  
  console.log(chalk.bold("Results:"));
  results.slice(0, 5).forEach((result, index) => {
    console.log(chalk.cyan(`  ${index + 1}. ${result.title}`));
    console.log(chalk.gray(`     ${result.url}`));
    console.log(chalk.white(`     ${result.snippet.slice(0, 150)}${result.snippet.length > 150 ? "..." : ""}`));
    console.log();
  });
  
  if (results.length > 5) {
    console.log(chalk.gray(`  ... and ${results.length - 5} more results`));
    console.log();
  }
  
  if (evaluation) {
    console.log(chalk.bold("Evaluation:"));
    console.log(`  Score: ${evaluation.weighted_score}/100`);
    console.log(`  ${evaluation.reasoning}`);
    console.log();
  }
}
