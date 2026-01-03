import cliProgress from "cli-progress";
import chalk from "chalk";
import ora, { type Ora } from "ora";
import type { ProviderName } from "../config/schema.js";

/**
 * Multi-bar progress display for benchmark execution
 */
export class BenchmarkProgress {
  private multibar: cliProgress.MultiBar;
  private providerBars: Map<ProviderName, cliProgress.SingleBar>;
  private judgingBar: cliProgress.SingleBar | null = null;
  private totalChallenges: number;
  private totalProviders: number;
  private startTime: number;
  
  constructor(providers: ProviderName[], totalChallenges: number) {
    this.providerBars = new Map();
    this.totalChallenges = totalChallenges;
    this.totalProviders = providers.length;
    this.startTime = Date.now();
    
    this.multibar = new cliProgress.MultiBar(
      {
        clearOnComplete: false,
        hideCursor: true,
        format: (options, params, payload) => {
          const { provider, status } = payload as { provider: string; status: string };
          const bar = options.barCompleteString?.slice(0, Math.round(params.progress * options.barsize!)) || "";
          const empty = options.barIncompleteString?.slice(0, Math.round((1 - params.progress) * options.barsize!)) || "";
          const progress = `${params.value}/${params.total}`;
          const statusIcon = status === "done" ? chalk.green("✓") : status === "error" ? chalk.red("✗") : " ";
          
          return `  ${statusIcon} ${chalk.cyan(provider.padEnd(10))} ${chalk.gray("│")} ${chalk.green(bar)}${chalk.gray(empty)} ${chalk.gray("│")} ${progress.padStart(7)} ${chalk.gray(status)}`;
        },
        barCompleteChar: "█",
        barIncompleteChar: "░",
        barsize: 30,
      },
      cliProgress.Presets.shades_grey
    );
    
    // Create bar for each provider
    for (const provider of providers) {
      const bar = this.multibar.create(totalChallenges, 0, { provider, status: "waiting" });
      this.providerBars.set(provider, bar);
    }
  }
  
  /**
   * Mark provider as started
   */
  startProvider(provider: ProviderName): void {
    const bar = this.providerBars.get(provider);
    if (bar) {
      bar.update(0, { provider, status: "running" });
    }
  }
  
  /**
   * Update provider progress
   */
  updateProvider(provider: ProviderName, completed: number): void {
    const bar = this.providerBars.get(provider);
    if (bar) {
      bar.update(completed, { provider, status: "running" });
    }
  }
  
  /**
   * Mark provider as complete
   */
  completeProvider(provider: ProviderName): void {
    const bar = this.providerBars.get(provider);
    if (bar) {
      bar.update(this.totalChallenges, { provider, status: "done" });
    }
  }
  
  /**
   * Mark provider as errored
   */
  errorProvider(provider: ProviderName): void {
    const bar = this.providerBars.get(provider);
    if (bar) {
      bar.update({ provider, status: "error" });
    }
  }
  
  /**
   * Get elapsed time string
   */
  getElapsedTime(): string {
    const elapsed = Date.now() - this.startTime;
    const seconds = Math.floor(elapsed / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    
    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${seconds}s`;
  }
  
  /**
   * Stop all progress bars
   */
  stop(): void {
    this.multibar.stop();
  }
}

/**
 * Create a spinner for loading states
 */
export function createSpinner(text: string): Ora {
  return ora({
    text,
    spinner: "dots",
  });
}

/**
 * Print section header
 */
export function printHeader(text: string): void {
  console.log();
  console.log(chalk.bold(text));
  console.log(chalk.gray("─".repeat(60)));
}

/**
 * Print success message
 */
export function printSuccess(text: string): void {
  console.log(chalk.green("✓") + " " + text);
}

/**
 * Print warning message
 */
export function printWarning(text: string): void {
  console.log(chalk.yellow("⚠") + " " + text);
}

/**
 * Print error message
 */
export function printError(text: string): void {
  console.log(chalk.red("✗") + " " + text);
}

/**
 * Print info message
 */
export function printInfo(text: string): void {
  console.log(chalk.blue("ℹ") + " " + text);
}
