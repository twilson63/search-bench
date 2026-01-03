import chalk from "chalk";
import { loadConfig, getEnabledProviders, getProviderApiKey } from "../../config/loader.js";
import { PROVIDER_NAMES } from "../../config/schema.js";
import { providerMeta } from "../../providers/registry.js";
import { getBuiltinChallengeSetNames, loadBuiltinChallengeSet, getChallengeStats } from "../../challenges/loader.js";
import { printHeader } from "../../ui/progress.js";

/**
 * List available providers
 */
export async function listProvidersCommand(): Promise<void> {
  const { config } = loadConfig();
  const enabledProviders = getEnabledProviders(config);
  
  printHeader("Available Search Providers");
  console.log();
  
  for (const name of PROVIDER_NAMES) {
    const meta = providerMeta[name];
    const providerConfig = config.providers[name];
    const apiKey = getProviderApiKey(name);
    
    const enabledIcon = providerConfig.enabled ? chalk.green("●") : chalk.gray("○");
    const apiKeyIcon = apiKey ? chalk.green("✓") : chalk.red("✗");
    const status = providerConfig.enabled && apiKey 
      ? chalk.green("ready") 
      : providerConfig.enabled && !apiKey 
        ? chalk.yellow("missing key")
        : chalk.gray("disabled");
    
    console.log(`  ${enabledIcon} ${chalk.cyan(name.padEnd(10))} ${status.padEnd(20)} ${chalk.gray(meta.description)}`);
    console.log(chalk.gray(`      API Key: ${apiKeyIcon}  ${meta.website}`));
    console.log();
  }
  
  const readyCount = enabledProviders.length;
  console.log(chalk.gray(`  ${readyCount} provider(s) ready for benchmarking`));
  console.log();
}

/**
 * List available challenge sets
 */
export async function listChallengesCommand(): Promise<void> {
  const setNames = getBuiltinChallengeSetNames();
  
  printHeader("Available Challenge Sets");
  console.log();
  
  let totalChallenges = 0;
  
  for (const name of setNames) {
    try {
      const set = loadBuiltinChallengeSet(name);
      const stats = getChallengeStats(set.challenges);
      totalChallenges += stats.total;
      
      console.log(`  ${chalk.cyan(name.padEnd(15))} ${chalk.white(stats.total.toString().padStart(3))} challenges`);
      console.log(chalk.gray(`      ${set.description}`));
      console.log(chalk.gray(`      Easy: ${stats.byDifficulty.easy || 0} | Medium: ${stats.byDifficulty.medium || 0} | Hard: ${stats.byDifficulty.hard || 0}`));
      console.log();
    } catch (e) {
      console.log(`  ${chalk.red(name.padEnd(15))} ${chalk.red("Error loading")}`);
      console.log();
    }
  }
  
  console.log(chalk.gray(`  Total: ${totalChallenges} challenges across ${setNames.length} sets`));
  console.log();
}

/**
 * Main list command
 */
export async function listCommand(type: string): Promise<void> {
  switch (type) {
    case "providers":
      await listProvidersCommand();
      break;
    case "challenges":
      await listChallengesCommand();
      break;
    default:
      console.log(chalk.red(`Unknown list type: ${type}`));
      console.log(chalk.gray("Available types: providers, challenges"));
  }
}
