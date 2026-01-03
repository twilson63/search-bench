# search-bench

A TypeScript CLI tool that benchmarks web search APIs using LLM-as-judge evaluation, designed for AI product teams to find the optimal search service for their AI applications.

## Features

- **Multi-Provider Support**: Benchmark Tavily, Serper, Brave, Exa, SerpAPI, and Bing
- **LLM-as-Judge**: Uses GPT-4, Claude, Gemini, or any OpenRouter model to evaluate search quality
- **AI Usability Focus**: Specifically evaluates how useful results are for LLM consumption
- **Parallel Execution**: Benchmark multiple providers and challenges concurrently
- **Beautiful CLI**: Progress bars, spinners, and ASCII summary screen
- **Detailed Reports**: Markdown and JSON output with rankings and statistics

## Quick Start

```bash
# Install dependencies
npm install

# Initialize configuration
npm run dev -- init

# Edit .env with your API keys
cp .env.example .env

# Run the benchmark
npm run dev -- run
```

## Installation

```bash
npm install
npm run build
```

For global installation:

```bash
npm install -g .
search-bench --help
```

## Configuration

### config.yaml

```yaml
# LLM Judge settings
judge:
  provider: "openrouter"    # openai | anthropic | google | openrouter
  model: "openai/gpt-4o"    # model ID (OpenRouter format for openrouter provider)
  temperature: 0.1

# Providers to benchmark
providers:
  tavily:
    enabled: true
    rate_limit: 5           # max concurrent requests (optional, default varies by provider)
    options:
      search_depth: "advanced"
      max_results: 10
  brave:
    enabled: true
    rate_limit: 1           # free tier has 1 req/sec limit
    options:
      count: 10
  # ... more providers

# Benchmark settings
benchmark:
  provider_concurrency: 4
  challenge_concurrency: 3
  judge_concurrency: 5
  timeout_ms: 30000
  retries: 1
  challenge_sets:
    - "factual"
    - "recent-events"
    - "technical"
    - "ai-tool-use"

# Output settings
output:
  directory: "./results"
  include_raw_responses: false
  flag_for_review_threshold: 70
```

### Environment Variables

Create a `.env` file with your API keys:

```bash
# LLM Judge
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...
OPENROUTER_API_KEY=sk-or-...

# Search Providers
TAVILY_API_KEY=tvly-...
SERPER_API_KEY=...
BRAVE_API_KEY=...
EXA_API_KEY=...
SERPAPI_API_KEY=...
BING_API_KEY=...
```

## CLI Commands

### Initialize Configuration

```bash
search-bench init
search-bench init --force  # Overwrite existing files
```

### Run Benchmark

```bash
# Run with all enabled providers
search-bench run

# Run specific providers
search-bench run --providers tavily,serper,brave

# Run specific challenge sets
search-bench run --challenges factual,ai-tool-use

# Use custom config file
search-bench run --config my-config.yaml
```

### Quick Query Test

```bash
# Test a single query
search-bench query "What is the capital of France?"

# With specific provider
search-bench query "OpenAI pricing" --provider tavily

# With LLM evaluation
search-bench query "React hooks tutorial" --provider serper --evaluate
```

### List Resources

```bash
# List available providers
search-bench list providers

# List challenge sets
search-bench list challenges
```

### Validate Configuration

```bash
search-bench validate
search-bench validate --config custom.yaml
```

## Evaluation Criteria

Results are scored on five dimensions (0-3 scale each):

| Dimension | Weight | Description |
|-----------|--------|-------------|
| Relevance | 25% | Do results directly address the query? |
| Accuracy | 25% | Is information factually correct? |
| Completeness | 15% | Are all aspects covered? |
| Source Quality | 10% | Are sources authoritative? |
| AI Usability | 25% | How useful for an LLM to consume? |

The **AI Usability** dimension specifically evaluates:
- Can an LLM extract a clear answer from these results?
- Is content well-structured (not cluttered with ads/noise)?
- Are snippets self-contained or require clicking through?
- Would an AI agent be able to cite this source confidently?

## Challenge Sets

Built-in challenge datasets:

| Category | Challenges | Description |
|----------|------------|-------------|
| factual | 18 | General knowledge and facts |
| recent-events | 18 | Current events and news |
| technical | 20 | Programming and technical queries |
| ai-tool-use | 20 | Queries an AI agent might make |
| obscure | 15 | Long-tail and niche topics |

## Output

### Markdown Report

A human-readable report with:
- Overall rankings
- Category winners
- Performance statistics
- Flagged results for review

### JSON Output

Machine-readable output including:
- Full benchmark metadata
- Provider statistics
- Individual challenge results
- Evaluation scores and reasoning

## Supported Providers

| Provider | Key Features |
|----------|--------------|
| **Tavily** | AI-optimized, includes answers |
| **Serper** | Fastest, Google results |
| **Brave** | Independent index, privacy-focused |
| **Exa** | Neural/semantic search |
| **SerpAPI** | Multi-engine support |
| **Bing** | Enterprise, Azure integration |

## Adding Custom Providers

See [docs/adding-providers.md](docs/adding-providers.md) for a guide on implementing new search providers.

## Development

```bash
# Run in development mode
npm run dev -- <command>

# Type check
npm run typecheck

# Build
npm run build
```

## Project Structure

```
search-bench/
├── src/
│   ├── index.ts           # CLI entry point
│   ├── cli/               # Command implementations
│   ├── config/            # Configuration loading
│   ├── providers/         # Search provider implementations
│   ├── judge/             # LLM evaluation system
│   ├── challenges/        # Challenge datasets
│   ├── runner/            # Benchmark orchestration
│   ├── ui/                # Progress and summary display
│   └── output/            # Report generation
├── docs/
├── results/               # Generated reports
├── config.yaml
└── .env
```

## License

MIT
