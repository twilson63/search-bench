import { Command } from "commander";
import { initCommand, listCommand, runCommand, queryCommand, validateCommand } from "./commands/index.js";

/**
 * Create and configure the CLI program
 */
export function createProgram(): Command {
  const program = new Command();
  
  program
    .name("search-bench")
    .description("Benchmark web search APIs using LLM-as-judge evaluation")
    .version("1.0.0");
  
  // init command
  program
    .command("init")
    .description("Initialize configuration files")
    .option("-f, --force", "Overwrite existing files")
    .action(initCommand);
  
  // run command
  program
    .command("run")
    .description("Run the benchmark")
    .option("-p, --providers <providers>", "Comma-separated list of providers to benchmark")
    .option("-c, --challenges <challenges>", "Comma-separated list of challenge sets to run")
    .option("--config <path>", "Path to configuration file", "config.yaml")
    .option("--no-evaluate", "Skip LLM evaluation (only measure latency and success)")
    .action(runCommand);
  
  // query command
  program
    .command("query <query>")
    .description("Run a single query against a provider")
    .option("-p, --provider <provider>", "Provider to use")
    .option("-e, --evaluate", "Evaluate results with LLM judge")
    .option("--config <path>", "Path to configuration file", "config.yaml")
    .action(queryCommand);
  
  // list command
  program
    .command("list <type>")
    .description("List available providers or challenges")
    .action(listCommand);
  
  // validate command
  program
    .command("validate")
    .description("Validate configuration")
    .option("--config <path>", "Path to configuration file", "config.yaml")
    .action(validateCommand);
  
  return program;
}
