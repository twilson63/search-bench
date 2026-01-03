import { join } from "path";
import chalk from "chalk";
import { loadConfig, getEnabledProviders } from "../../config/loader.js";
import type { ProviderName } from "../../config/schema.js";
import { createEnabledProviders } from "../../providers/registry.js";
import { loadChallengeSets, getChallenges } from "../../challenges/loader.js";
import { runBenchmark, type ProgressCallback } from "../../runner/benchmark.js";
import { BenchmarkProgress, createSpinner, printError, printWarning, printHeader } from "../../ui/progress.js";
import { displaySummary } from "../../ui/summary.js";
import { writeJsonOutput } from "../../output/json.js";
import { writeMarkdownReport } from "../../output/markdown.js";

interface RunOptions {
  providers?: string;
  challenges?: string;
  config?: string;
  noEvaluate?: boolean;
}

/**
 * Run the benchmark
 */
export async function runCommand(options: RunOptions): Promise<void> {
  console.log();
  
  // Load configuration
  const spinner = createSpinner("Loading configuration...");
  spinner.start();
  
  const { config, warnings, errors } = loadConfig(options.config || "config.yaml");
  
  if (errors.length > 0) {
    spinner.fail("Configuration errors");
    for (const error of errors) {
      printError(error);
    }
    process.exit(1);
  }
  
  spinner.succeed("Configuration loaded");
  
  // Show warnings (but don't fail on judge key missing if --no-evaluate)
  for (const warning of warnings) {
    if (options.noEvaluate && warning.includes("judge provider")) {
      continue; // Skip judge warnings when not evaluating
    }
    printWarning(warning);
  }
  
  // Determine which providers to run
  let providerNames: ProviderName[];
  if (options.providers) {
    const requestedProviders = options.providers.split(",").map((p) => p.trim() as ProviderName);
    const enabledProviders = getEnabledProviders(config);
    providerNames = requestedProviders.filter((p) => enabledProviders.includes(p));
    
    const invalidProviders = requestedProviders.filter((p) => !enabledProviders.includes(p));
    if (invalidProviders.length > 0) {
      printWarning(`Skipping unavailable providers: ${invalidProviders.join(", ")}`);
    }
  } else {
    providerNames = getEnabledProviders(config);
  }
  
  if (providerNames.length === 0) {
    printError("No providers available. Check your configuration and API keys.");
    process.exit(1);
  }
  
  // Create provider instances
  const providers = createEnabledProviders(config.providers, providerNames);
  
  // Load challenges
  let challengeSetNames = config.benchmark.challenge_sets;
  if (options.challenges) {
    challengeSetNames = options.challenges.split(",").map((c) => c.trim());
  }
  
  const spinnerChallenges = createSpinner("Loading challenge sets...");
  spinnerChallenges.start();
  
  let challengeSets;
  try {
    challengeSets = loadChallengeSets(challengeSetNames);
  } catch (e) {
    spinnerChallenges.fail("Failed to load challenge sets");
    printError(e instanceof Error ? e.message : String(e));
    process.exit(1);
  }
  
  const challenges = getChallenges(challengeSets);
  spinnerChallenges.succeed(`Loaded ${challenges.length} challenges from ${challengeSetNames.length} sets`);
  
  console.log();
  printHeader("Running Benchmarks");
  console.log();
  console.log(chalk.gray(`  Providers: ${providerNames.join(", ")}`));
  console.log(chalk.gray(`  Challenges: ${challenges.length} per provider`));
  console.log(chalk.gray(`  Total queries: ${challenges.length * providerNames.length}`));
  console.log(chalk.gray(`  LLM Evaluation: ${options.noEvaluate ? "disabled" : "enabled"}`));
  console.log();
  
  // Create progress display
  const progress = new BenchmarkProgress(providerNames, challenges.length);
  
  const progressCallback: ProgressCallback = {
    onProviderStart: (provider) => {
      progress.startProvider(provider);
    },
    onProviderProgress: (provider, completed) => {
      progress.updateProvider(provider, completed);
    },
    onProviderComplete: (provider) => {
      progress.completeProvider(provider);
    },
  };
  
  // Run benchmark
  let results;
  try {
    results = await runBenchmark(config, providers, challenges, progressCallback, options.noEvaluate);
  } catch (e) {
    progress.stop();
    printError(`Benchmark failed: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
  
  progress.stop();
  
  // Generate output files
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const mdPath = join(config.output.directory, `benchmark-${timestamp}.md`);
  const jsonPath = join(config.output.directory, `benchmark-${timestamp}.json`);
  
  const spinnerOutput = createSpinner("Generating reports...");
  spinnerOutput.start();
  
  try {
    writeMarkdownReport(results, config, mdPath);
    writeJsonOutput(results, config, jsonPath);
    spinnerOutput.succeed("Reports generated");
  } catch (e) {
    spinnerOutput.fail("Failed to generate reports");
    printError(e instanceof Error ? e.message : String(e));
  }
  
  // Display summary
  displaySummary(results, { md: mdPath, json: jsonPath });
}
