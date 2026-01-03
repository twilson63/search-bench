import { writeFileSync, mkdirSync } from "fs";
import { dirname } from "path";
import type { BenchmarkResults, ProviderResult } from "../runner/benchmark.js";
import type { Config } from "../config/schema.js";

/**
 * Get rank emoji
 */
function getRankEmoji(rank: number): string {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return String(rank);
}

/**
 * Format duration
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
 * Format latency
 */
function formatLatency(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

/**
 * Format currency
 */
function formatCurrency(value: number): string {
  return `$${value.toFixed(3)}`;
}

/**
 * Generate markdown report
 */
export function generateMarkdownReport(
  results: BenchmarkResults,
  config: Config
): string {
  const lines: string[] = [];
  
  // Header
  lines.push("# search-bench Report");
  lines.push("");
  lines.push(`**Generated:** ${results.meta.endTime.toISOString()}`);
  lines.push(`**Judge Model:** ${results.meta.judgeModel}`);
  lines.push(`**Duration:** ${formatDuration(results.meta.durationMs)}`);
  lines.push(`**Challenges:** ${results.providers[0]?.challenges.length || 0} queries per provider`);
  lines.push("");
  lines.push("---");
  lines.push("");
  
  // Overall Rankings
  lines.push("## 🏆 Rankings");
  lines.push("");
  lines.push("### Overall Performance");
  lines.push("");
  lines.push("| Rank | Provider | Score | Latency (avg) | Cost/Query | Success Rate |");
  lines.push("|------|----------|-------|---------------|------------|--------------|");
  
  results.rankings.overall.forEach((rank, index) => {
    const providerResult = results.providers.find((p) => p.provider === rank.provider);
    if (!providerResult) return;
    
    const emoji = getRankEmoji(index + 1);
    const costPerQuery = providerResult.costUsd / providerResult.metrics.totalQueries;
    
    lines.push(
      `| ${emoji} | ${rank.provider} | ${rank.score.toFixed(1)} | ${formatLatency(providerResult.metrics.avgLatencyMs)} | ${formatCurrency(costPerQuery)} | ${providerResult.metrics.successRate}% |`
    );
  });
  lines.push("");
  
  // Category Rankings
  lines.push("### Category Rankings");
  lines.push("");
  
  for (const [category, rankings] of Object.entries(results.rankings.byCategory)) {
    lines.push(`#### ${category}`);
    lines.push("");
    lines.push("| Rank | Provider | Score |");
    lines.push("|------|----------|-------|");
    
    rankings.slice(0, 4).forEach((rank, index) => {
      lines.push(`| ${getRankEmoji(index + 1)} | ${rank.provider} | ${rank.score.toFixed(1)} |`);
    });
    lines.push("");
  }
  
  // Performance Highlights
  lines.push("## ⚡ Performance Highlights");
  lines.push("");
  lines.push(`- **Fastest Provider:** ${results.rankings.fastest}`);
  lines.push(`- **Most Reliable:** ${results.rankings.mostReliable}`);
  lines.push("");
  
  // Detailed Provider Stats
  lines.push("## 📊 Detailed Provider Statistics");
  lines.push("");
  
  for (const provider of results.providers) {
    lines.push(`### ${provider.provider}`);
    lines.push("");
    lines.push("| Metric | Value |");
    lines.push("|--------|-------|");
    lines.push(`| Average Score | ${provider.scores.avg.toFixed(1)} |`);
    lines.push(`| Min Score | ${provider.scores.min} |`);
    lines.push(`| Max Score | ${provider.scores.max} |`);
    lines.push(`| Avg Latency | ${formatLatency(provider.metrics.avgLatencyMs)} |`);
    lines.push(`| Min Latency | ${formatLatency(provider.metrics.minLatencyMs)} |`);
    lines.push(`| Max Latency | ${formatLatency(provider.metrics.maxLatencyMs)} |`);
    lines.push(`| Success Rate | ${provider.metrics.successRate}% |`);
    lines.push(`| Total Cost | ${formatCurrency(provider.costUsd)} |`);
    lines.push("");
    
    // Category breakdown
    lines.push("**By Category:**");
    lines.push("");
    lines.push("| Category | Avg Score |");
    lines.push("|----------|-----------|");
    for (const [category, stats] of Object.entries(provider.categoryScores)) {
      lines.push(`| ${category} | ${stats.avg.toFixed(1)} |`);
    }
    lines.push("");
  }
  
  // Flagged Results
  if (results.flaggedForReview.length > 0) {
    lines.push("## ⚠️ Flagged for Review");
    lines.push("");
    lines.push(`The following ${results.flaggedForReview.length} results scored below the threshold (${config.output.flag_for_review_threshold}):`);
    lines.push("");
    lines.push("| Provider | Challenge | Score | Query |");
    lines.push("|----------|-----------|-------|-------|");
    
    for (const flagged of results.flaggedForReview.slice(0, 20)) {
      const score = flagged.evaluation?.weighted_score || 0;
      const queryShort = flagged.query.length > 40 
        ? flagged.query.slice(0, 40) + "..." 
        : flagged.query;
      lines.push(`| ${flagged.provider} | ${flagged.challengeId} | ${score} | ${queryShort} |`);
    }
    
    if (results.flaggedForReview.length > 20) {
      lines.push("");
      lines.push(`_...and ${results.flaggedForReview.length - 20} more_`);
    }
    lines.push("");
  }
  
  // Footer
  lines.push("---");
  lines.push("");
  lines.push("_Generated by [search-bench](https://github.com/your-repo/search-bench)_");
  
  return lines.join("\n");
}

/**
 * Write markdown report to file
 */
export function writeMarkdownReport(
  results: BenchmarkResults,
  config: Config,
  filePath: string
): void {
  const content = generateMarkdownReport(results, config);
  
  // Ensure directory exists
  mkdirSync(dirname(filePath), { recursive: true });
  
  writeFileSync(filePath, content);
}
