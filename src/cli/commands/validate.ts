import chalk from "chalk";
import { loadConfig, validateConfig, getEnabledProviders } from "../../config/loader.js";
import { getBuiltinChallengeSetNames, loadChallengeSets, getChallengeStats } from "../../challenges/loader.js";
import { printSuccess, printError, printWarning, printInfo, printHeader } from "../../ui/progress.js";

interface ValidateOptions {
  config?: string;
}

/**
 * Validate configuration
 */
export async function validateCommand(options: ValidateOptions): Promise<void> {
  console.log();
  printHeader("Validating Configuration");
  console.log();
  
  let hasErrors = false;
  
  // Load and validate config
  const { config, warnings, errors } = loadConfig(options.config || "config.yaml");
  
  if (errors.length > 0) {
    for (const error of errors) {
      printError(error);
    }
    hasErrors = true;
  } else {
    printSuccess("Configuration file parsed successfully");
  }
  
  for (const warning of warnings) {
    printWarning(warning);
  }
  
  // Validate config
  const validation = validateConfig(config);
  
  if (!validation.valid) {
    for (const issue of validation.issues) {
      printError(issue);
    }
    hasErrors = true;
  }
  
  // Check providers
  const enabledProviders = getEnabledProviders(config);
  if (enabledProviders.length > 0) {
    printSuccess(`${enabledProviders.length} provider(s) ready: ${enabledProviders.join(", ")}`);
  } else {
    printError("No providers are enabled with valid API keys");
    hasErrors = true;
  }
  
  // Validate challenge sets
  const challengeSetNames = config.benchmark.challenge_sets;
  const availableSets = getBuiltinChallengeSetNames();
  
  const missingSets = challengeSetNames.filter((name) => !availableSets.includes(name));
  if (missingSets.length > 0) {
    printError(`Challenge sets not found: ${missingSets.join(", ")}`);
    hasErrors = true;
  }
  
  const validSets = challengeSetNames.filter((name) => availableSets.includes(name));
  if (validSets.length > 0) {
    try {
      const sets = loadChallengeSets(validSets);
      const stats = getChallengeStats(sets.flatMap((s) => s.challenges));
      printSuccess(`${stats.total} challenges loaded from ${validSets.length} sets`);
    } catch (e) {
      printError(`Failed to load challenge sets: ${e instanceof Error ? e.message : String(e)}`);
      hasErrors = true;
    }
  }
  
  // Summary
  console.log();
  if (hasErrors) {
    printError("Validation failed. Please fix the issues above.");
    process.exit(1);
  } else {
    printSuccess("Configuration is valid and ready to run!");
    console.log();
    printInfo("Run 'search-bench run' to start benchmarking");
  }
  console.log();
}
