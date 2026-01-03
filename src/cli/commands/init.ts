import { existsSync, writeFileSync } from "fs";
import chalk from "chalk";
import { defaultConfigYaml, defaultEnvExample } from "../../config/defaults.js";
import { printSuccess, printWarning, printInfo } from "../../ui/progress.js";

/**
 * Initialize configuration files
 */
export async function initCommand(options: { force?: boolean }): Promise<void> {
  console.log();
  console.log(chalk.bold("Initializing search-bench configuration..."));
  console.log();
  
  const configPath = "config.yaml";
  const envPath = ".env.example";
  
  let created = 0;
  let skipped = 0;
  
  // Create config.yaml
  if (existsSync(configPath) && !options.force) {
    printWarning(`${configPath} already exists (use --force to overwrite)`);
    skipped++;
  } else {
    writeFileSync(configPath, defaultConfigYaml);
    printSuccess(`Created ${configPath}`);
    created++;
  }
  
  // Create .env.example
  if (existsSync(envPath) && !options.force) {
    printWarning(`${envPath} already exists (use --force to overwrite)`);
    skipped++;
  } else {
    writeFileSync(envPath, defaultEnvExample);
    printSuccess(`Created ${envPath}`);
    created++;
  }
  
  console.log();
  
  if (created > 0) {
    printInfo("Next steps:");
    console.log(chalk.gray("  1. Copy .env.example to .env and add your API keys"));
    console.log(chalk.gray("  2. Edit config.yaml to enable/configure providers"));
    console.log(chalk.gray("  3. Run: search-bench run"));
  }
  
  console.log();
}
