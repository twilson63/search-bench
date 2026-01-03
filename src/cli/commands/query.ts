import chalk from "chalk";
import { loadConfig, getEnabledProviders, getProviderApiKey } from "../../config/loader.js";
import type { ProviderName } from "../../config/schema.js";
import { createProvider } from "../../providers/registry.js";
import { createEvaluator } from "../../judge/evaluator.js";
import { executeSingleQuery } from "../../runner/executor.js";
import { createSpinner, printError, printWarning } from "../../ui/progress.js";
import { displayQueryResult } from "../../ui/summary.js";

interface QueryOptions {
  provider?: string;
  evaluate?: boolean;
  config?: string;
}

/**
 * Run a single query against a provider
 */
export async function queryCommand(queryText: string, options: QueryOptions): Promise<void> {
  console.log();
  
  // Load configuration
  const { config, errors } = loadConfig(options.config || "config.yaml");
  
  if (errors.length > 0) {
    for (const error of errors) {
      printError(error);
    }
    process.exit(1);
  }
  
  // Determine which provider to use
  let providerName: ProviderName;
  if (options.provider) {
    providerName = options.provider as ProviderName;
    const apiKey = getProviderApiKey(providerName);
    if (!apiKey) {
      printError(`API key not set for provider: ${providerName}`);
      process.exit(1);
    }
  } else {
    const enabledProviders = getEnabledProviders(config);
    if (enabledProviders.length === 0) {
      printError("No providers available. Check your configuration and API keys.");
      process.exit(1);
    }
    providerName = enabledProviders[0];
    printWarning(`Using default provider: ${providerName}`);
  }
  
  // Create provider instance
  const providerConfig = config.providers[providerName];
  const provider = createProvider(providerName, providerConfig.options as Record<string, unknown>);
  
  // Execute query
  const spinner = createSpinner(`Searching with ${providerName}...`);
  spinner.start();
  
  const result = await executeSingleQuery(
    provider,
    queryText,
    config.benchmark.timeout_ms
  );
  
  if (!result.metrics.success) {
    spinner.fail("Query failed");
    printError(result.metrics.error || "Unknown error");
    process.exit(1);
  }
  
  spinner.succeed(`Found ${result.results.length} results`);
  
  // Optionally evaluate results
  let evaluation: { weighted_score: number; reasoning: string } | undefined;
  
  if (options.evaluate) {
    const evalSpinner = createSpinner("Evaluating results with LLM judge...");
    evalSpinner.start();
    
    try {
      const evaluator = createEvaluator(config.judge);
      const evalResult = await evaluator.evaluate(queryText, result.results);
      evaluation = {
        weighted_score: evalResult.weighted_score,
        reasoning: evalResult.reasoning,
      };
      evalSpinner.succeed(`Evaluation complete: ${evalResult.weighted_score}/100`);
    } catch (e) {
      evalSpinner.fail("Evaluation failed");
      printError(e instanceof Error ? e.message : String(e));
    }
  }
  
  // Display results
  displayQueryResult(
    providerName,
    queryText,
    result.results,
    result.metrics.latencyMs,
    evaluation
  );
}
