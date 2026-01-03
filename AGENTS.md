# AGENTS.md - Coding Agent Guidelines

This document provides guidelines for AI coding agents working in the search-bench repository.

## Project Overview

search-bench is a TypeScript CLI tool that benchmarks web search APIs using LLM-as-judge evaluation. It uses Commander.js for CLI, Zod for validation, and the Vercel AI SDK for LLM integration.

## Build & Development Commands

```bash
# Build TypeScript to dist/
npm run build

# Run in development mode (no build required)
npm run dev -- <command>

# Type-check without emitting
npm run typecheck

# Run compiled output
npm start

# Example commands
npm run dev -- run --challenges factual
npm run dev -- query "test query" --provider exa
npm run dev -- list providers
npm run dev -- validate
```

**Note:** No test framework is configured. No lint/format commands exist.

## Project Structure

```
src/
├── index.ts              # CLI entry point (shebang: #!/usr/bin/env node)
├── cli/commands/         # Commander.js command implementations
├── config/               # Zod schemas, config loading, defaults
├── providers/            # Search provider implementations (factory pattern)
├── judge/                # LLM evaluation (Vercel AI SDK)
├── challenges/           # Challenge types and loader
│   └── sets/             # JSON challenge files
├── runner/               # Benchmark orchestration with p-limit
├── ui/                   # Progress bars (ora, cli-progress, boxen)
└── output/               # Report generation (markdown, JSON)
```

## TypeScript Configuration

- **Target:** ES2022
- **Module:** ESNext (ESM)
- **Strict mode:** Enabled
- **Module resolution:** Bundler

## Code Style Guidelines

### Imports

1. Use `.js` extension for all local imports (required for ESM):
   ```typescript
   import { loadConfig } from "./loader.js";
   import type { Config } from "./schema.js";
   ```

2. Use `import type` for type-only imports:
   ```typescript
   import type { SearchResult } from "../providers/types.js";
   ```

3. Import order:
   - External packages first
   - Local imports second
   - Type imports can be mixed or separate

### Formatting

- **Indentation:** 2 spaces
- **Quotes:** Double quotes (`"`)
- **Semicolons:** Always
- **Trailing commas:** Yes, in multi-line constructs

### Naming Conventions

| Element       | Convention        | Example                          |
|---------------|-------------------|----------------------------------|
| Files         | kebab-case        | `benchmark.ts`, `cli-progress.ts`|
| Directories   | lowercase         | `cli`, `config`, `providers`     |
| Functions     | camelCase         | `createTavilyProvider`           |
| Variables     | camelCase         | `providerLimit`, `startTime`     |
| Constants     | UPPER_SNAKE_CASE  | `PROVIDER_NAMES`, `JUDGE_SYSTEM_PROMPT` |
| Interfaces    | PascalCase        | `SearchProvider`, `BenchmarkResults` |
| Types         | PascalCase        | `ProviderName`, `Difficulty`     |
| Classes       | PascalCase        | `BenchmarkRunner`, `Evaluator`   |

### Type Patterns

1. **Interfaces** for object shapes:
   ```typescript
   export interface SearchResult {
     title: string;
     url: string;
     snippet: string;
     raw?: unknown;
   }
   ```

2. **Type aliases** for unions:
   ```typescript
   export type Difficulty = "easy" | "medium" | "hard";
   ```

3. **Zod schemas** with inferred types:
   ```typescript
   export const ConfigSchema = z.object({ ... });
   export type Config = z.infer<typeof ConfigSchema>;
   ```

### Error Handling

1. Use custom error classes with context:
   ```typescript
   throw new ProviderError(
     "tavily",
     error instanceof Error ? error.message : "Unknown error",
     undefined,
     error instanceof Error ? error : undefined
   );
   ```

2. Re-throw known errors, wrap unknown:
   ```typescript
   try {
     // ...
   } catch (error) {
     if (error instanceof ProviderError) throw error;
     throw new ProviderError("name", error instanceof Error ? error.message : "Unknown error");
   }
   ```

3. Use Zod's `safeParse()` for config validation.

### Comments

- Use JSDoc for exported functions/classes/interfaces
- Single-line comments for inline explanations
- No trailing comments on code lines

```typescript
/**
 * LLM Judge for evaluating search results
 */
export class Evaluator {
  /**
   * Evaluate search results for a query
   */
  async evaluate(query: string, results: SearchResult[]): Promise<EvaluationResult> {
    // Handle empty results
    if (results.length === 0) {
```

### Export Patterns

1. Use barrel exports via `index.ts` in each module
2. Prefer named exports over default exports
3. Re-export patterns:
   ```typescript
   export * from "./types.js";
   export { createTavilyProvider } from "./tavily.js";
   ```

## Provider Implementation Pattern

All search providers follow this factory pattern:

```typescript
export function createXProvider(options: XOptions = {}): SearchProvider {
  return {
    name: "x",
    async search(query: string): Promise<SearchResponse> {
      // 1. Get API key from env
      // 2. Make fetch request
      // 3. Parse and normalize results
      // 4. Return SearchResponse with results array
    },
  };
}
```

## Async Patterns

- Use async/await consistently (no `.then()` chains)
- Use `Promise.all` for parallel execution
- Use `Promise.race` for timeouts
- Use `p-limit` for concurrency control:
  ```typescript
  const limit = pLimit(5);
  const results = await Promise.all(items.map(item => limit(() => process(item))));
  ```

## Configuration

- **Config file:** `config.yaml` (Zod-validated)
- **Secrets:** `.env` file (dotenv)
- **Defaults:** `src/config/defaults.ts`

## Key Dependencies

- `commander` - CLI framework
- `zod` - Schema validation
- `ai` - Vercel AI SDK for LLM
- `p-limit` - Concurrency control
- `ora` - Spinners
- `chalk` - Terminal colors
- `cli-progress` - Progress bars
- `yaml` - YAML parsing
- `dotenv` - Environment variables
