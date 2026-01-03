# search-bench - Product Requirements Document

> A TypeScript CLI tool that benchmarks web search APIs using LLM-as-judge evaluation, designed for AI product teams to find the optimal search service for their AI applications.

## Overview

**Name:** search-bench  
**Purpose:** Benchmark and compare web search APIs for AI/LLM tool use  
**Target Users:** AI Product Teams  
**Primary Goals:** Evaluate Quality, Speed, and AI Tool Effectiveness

---

## Tech Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| **Runtime** | Node.js + TypeScript | Type safety, async handling |
| **CLI Framework** | Commander.js | Lightweight, well-documented |
| **LLM Integration** | Vercel AI SDK | Multi-provider support (OpenAI, Anthropic, Google, etc.) |
| **Config Parsing** | Zod + dotenv | Type-safe config, `.env` for secrets |
| **HTTP Client** | Native fetch | No extra dependencies |
| **Output** | Markdown + JSON | Human + machine readable |
| **Progress UI** | cli-progress + chalk + boxen | Beautiful terminal experience |

---

## Project Structure

```
search-bench/
├── src/
│   ├── index.ts                 # CLI entry point
│   ├── cli/
│   │   ├── commands/
│   │   │   ├── run.ts           # Main benchmark command
│   │   │   ├── list.ts          # List challenges/providers
│   │   │   └── init.ts          # Initialize config
│   │   └── index.ts
│   ├── config/
│   │   ├── schema.ts            # Zod schemas for config
│   │   ├── loader.ts            # Load & validate config
│   │   └── defaults.ts          # Default configuration
│   ├── providers/
│   │   ├── types.ts             # Provider interface
│   │   ├── registry.ts          # Provider registry
│   │   ├── tavily.ts
│   │   ├── serper.ts
│   │   ├── serpapi.ts
│   │   ├── brave.ts
│   │   ├── exa.ts
│   │   └── bing.ts
│   ├── judge/
│   │   ├── evaluator.ts         # LLM judge orchestration
│   │   ├── prompts.ts           # Evaluation prompt templates
│   │   ├── criteria.ts          # Scoring criteria definitions
│   │   └── models.ts            # Vercel AI SDK model setup
│   ├── challenges/
│   │   ├── types.ts             # Challenge type definitions
│   │   ├── loader.ts            # Load challenge sets
│   │   └── sets/                # Built-in challenge datasets
│   │       ├── factual.json
│   │       ├── recent-events.json
│   │       ├── technical.json
│   │       ├── ai-tool-use.json
│   │       └── obscure.json
│   ├── runner/
│   │   ├── benchmark.ts         # Main benchmark orchestrator
│   │   ├── executor.ts          # Execute queries against providers
│   │   └── metrics.ts           # Latency, cost tracking
│   ├── ui/
│   │   ├── progress.ts          # Progress bar component
│   │   └── summary.ts           # ASCII summary screen
│   └── output/
│       ├── markdown.ts          # Generate MD report
│       ├── json.ts              # Generate JSON output
│       └── templates/           # Report templates
├── challenges/                  # User custom challenges (gitignored examples)
├── docs/
│   └── adding-providers.md      # Guide for contributing providers
├── .env.example                 # Example environment variables
├── config.yaml                  # Default config file
├── package.json
├── tsconfig.json
└── README.md
```

---

## Configuration

### config.yaml

```yaml
# search-bench configuration
version: "1.0"

# LLM Judge settings (uses Vercel AI SDK)
judge:
  provider: "openai"        # openai | anthropic | google | mistral
  model: "gpt-4-turbo"      # or claude-3-opus, gemini-pro, etc.
  temperature: 0.1

# Providers to benchmark (API keys in .env)
providers:
  tavily:
    enabled: true
    options:
      search_depth: "advanced"
      max_results: 10
  
  serper:
    enabled: true
    options:
      num: 10
  
  brave:
    enabled: true
    options:
      count: 10
  
  exa:
    enabled: true
    options:
      type: "auto"
      num_results: 10
  
  serpapi:
    enabled: false
    options:
      num: 10
  
  bing:
    enabled: false
    options:
      count: 10

# Benchmark settings
benchmark:
  provider_concurrency: 4     # How many providers to benchmark in parallel
  challenge_concurrency: 3    # How many challenges to run per provider at a time
  judge_concurrency: 5        # How many LLM judge calls in parallel
  timeout_ms: 30000
  retries: 1
  challenge_sets:
    - "factual"
    - "recent-events"
    - "technical"
    - "ai-tool-use"

# Output
output:
  directory: "./results"
  include_raw_responses: false
  flag_for_review_threshold: 70  # Flag scores below this for human review
```

### .env.example

```bash
# LLM Judge API Keys
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...

# Search Provider API Keys
TAVILY_API_KEY=tvly-...
SERPER_API_KEY=...
BRAVE_API_KEY=...
EXA_API_KEY=...
SERPAPI_API_KEY=...
BING_API_KEY=...
```

---

## Search Providers

### Provider Interface

Each provider implements:

```typescript
interface SearchProvider {
  name: string;
  search(query: string): Promise<SearchResult[]>;
}

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  raw?: any;  // Provider-specific data
}
```

### Supported Providers

| Provider | Auth Header | Base URL | Key Features |
|----------|-------------|----------|--------------|
| **Tavily** | `Authorization: Bearer` | `api.tavily.com` | AI-optimized, includes answers |
| **Serper** | `X-API-KEY` | `google.serper.dev` | Fastest, Google results |
| **Brave** | `X-Subscription-Token` | `api.search.brave.com` | Independent index, privacy |
| **Exa** | `x-api-key` | `api.exa.ai` | Neural/semantic search |
| **SerpAPI** | Query param | `serpapi.com` | Multi-engine support |
| **Bing** | `Ocp-Apim-Subscription-Key` | `api.bing.microsoft.com` | Enterprise, Azure |

---

## Evaluation Criteria

### Scoring Dimensions (0-3 scale each)

| Dimension | Weight | Description |
|-----------|--------|-------------|
| **Relevance** | 25% | Do results directly address the query? |
| **Accuracy** | 25% | Is information factually correct? |
| **Completeness** | 15% | Are all aspects covered? |
| **Source Quality** | 10% | Are sources authoritative? |
| **AI Usability** | 25% | How useful for an LLM to consume? |

### AI Usability Criteria

This is the key differentiator for AI tool use:

- Can an LLM extract a clear answer from these results?
- Is the content well-structured (not cluttered with ads/noise)?
- Are snippets self-contained or require clicking through?
- Would an AI agent be able to cite this source confidently?

### Performance Metrics (Non-LLM)

| Metric | Measurement |
|--------|-------------|
| **Latency** | Time to first byte, total response time |
| **Throughput** | Results returned per request |
| **Reliability** | Success rate, error handling |
| **Cost** | USD per query (from provider pricing) |

---

## LLM Judge Prompt

```
You are evaluating web search results for quality. Given a query 
and the search results from a provider, evaluate on these criteria.

QUERY: {query}
SEARCH RESULTS:
{formatted_results}

Rate each criterion 0-3:

RELEVANCE (25%): Do results address the user's query intent?
  0: Off-topic  1: Tangential  2: Partially relevant  3: Directly relevant

ACCURACY (25%): Is the information factually correct?
  0: Incorrect  1: Mixed  2: Mostly accurate  3: Fully accurate

COMPLETENESS (15%): Does it cover all aspects of the query?
  0: Missing critical info  1: Basic coverage  2: Good coverage  3: Comprehensive

SOURCE_QUALITY (10%): Are sources authoritative?
  0: Unreliable  1: Mixed quality  2: Generally reliable  3: Highly authoritative

AI_USABILITY (25%): Can an AI agent use this effectively?
  0: Unusable  1: Requires significant processing  2: Usable with some effort  3: Immediately actionable

Output as JSON:
{
  "reasoning": "your analysis",
  "scores": {
    "relevance": 0-3,
    "accuracy": 0-3,
    "completeness": 0-3,
    "source_quality": 0-3,
    "ai_usability": 0-3
  },
  "weighted_score": 0-100,
  "issues": ["any problems found"]
}
```

---

## Challenge Datasets

### Categories & Distribution

| Category | Easy | Medium | Hard | Total |
|----------|------|--------|------|-------|
| **Factual/Knowledge** | 6 | 6 | 6 | 18 |
| **Technical/Programming** | 5 | 7 | 8 | 20 |
| **Recent Events** | 5 | 7 | 6 | 18 |
| **AI Tool Use** | 6 | 7 | 7 | 20 |
| **Obscure/Long-tail** | 4 | 5 | 6 | 15 |
| **Total** | 26 | 32 | 33 | **91** |

### Difficulty Distribution

```
Easy:    ~30% - Baseline, all providers should do well
Medium:  ~35% - Differentiation begins  
Hard:    ~35% - True stress test, separates leaders
```

### Challenge Format

```json
{
  "id": "ait-easy-001",
  "query": "OpenAI GPT-4 API pricing per million tokens 2024",
  "category": "ai-tool-use",
  "difficulty": "easy",
  "intent": "Agent estimating cost for a user's project",
  "tags": ["pricing", "api", "llm"],
  "time_sensitive": true
}
```

### Sample Challenges by Category

#### Factual (Easy → Hard)

| Difficulty | Query | Why |
|------------|-------|-----|
| Easy | "What is the capital of Australia?" | Single unambiguous answer |
| Medium | "What is the population of Tokyo?" | Scope ambiguity (city vs metro) |
| Hard | "Who was US President when the Berlin Wall fell?" | Multi-hop reasoning |

#### Technical/Programming (Easy → Hard)

| Difficulty | Query | Why |
|------------|-------|-----|
| Easy | `git undo last commit` | Well-established answers |
| Medium | `react useEffect cleanup function memory leak` | Version-dependent |
| Hard | `RSC React Server Components hydration mismatch error` | Cutting-edge |

#### AI Tool Use (Easy → Hard)

| Difficulty | Query | Why |
|------------|-------|-----|
| Easy | "OpenAI GPT-4 API pricing per million tokens 2024" | Single source |
| Medium | "Google Calendar API OAuth scopes for creating events" | Multiple scopes |
| Hard | "cheapest LLM API for high-volume embeddings 2024" | Multi-provider synthesis |

#### Recent Events (Easy → Hard)

| Difficulty | Pattern | Why |
|------------|---------|-----|
| Easy | `[TICKER] stock price today` | Real-time structured data |
| Medium | `[Company] Q[N] [Year] earnings results` | Specific numbers needed |
| Hard | `[Company] [situation] latest update what we know` | Multi-source synthesis |

#### Obscure/Long-tail (Easy → Hard)

| Difficulty | Query | Why |
|------------|-------|-----|
| Easy | "Centralia Pennsylvania underground coal fire status" | Unique, documented |
| Medium | "Kowloon Walled City population density per square meter" | Historic, varying sources |
| Hard | "Plan 9 from Bell Labs rio window system mouse chords" | Extremely niche |

---

## CLI Interface

```bash
# Initialize config and .env.example
search-bench init

# Run benchmark with all enabled providers
search-bench run

# Run with specific providers only
search-bench run --providers tavily,serper,brave

# Run specific challenge categories
search-bench run --challenges factual,ai-tool-use

# Run a single custom query (quick test)
search-bench query "What is the capital of France?"

# List available providers
search-bench list providers

# List challenge categories  
search-bench list challenges

# Validate configuration
search-bench validate
```

---

## CLI Progress UI

```
search-bench run

⠋ Loading configuration...
✓ Configuration loaded (4 providers, 60 challenges)

Running benchmarks...

  Providers [4 parallel]:
  ├─ tavily   ████████████████████████████████████████ 60/60 ✓ done
  ├─ serper   █████████████████████████████░░░░░░░░░░░ 43/60   running
  ├─ brave    ████████████████████████░░░░░░░░░░░░░░░░ 36/60   running
  └─ exa      ██████████████████░░░░░░░░░░░░░░░░░░░░░░ 27/60   running

  Judge evaluations [5 parallel]:
  └─ Progress: ████████████████░░░░░░░░░░░░░░░░░░░░░░░ 98/240

  Time: 1m 42s | Est. remaining: 2m 18s
```

---

## ASCII Summary Screen

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│   ███████╗███████╗ █████╗ ██████╗  ██████╗██╗  ██╗                          │
│   ██╔════╝██╔════╝██╔══██╗██╔══██╗██╔════╝██║  ██║                          │
│   ███████╗█████╗  ███████║██████╔╝██║     ███████║                          │
│   ╚════██║██╔══╝  ██╔══██║██╔══██╗██║     ██╔══██║                          │
│   ███████║███████╗██║  ██║██║  ██║╚██████╗██║  ██║                          │
│   ╚══════╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝  BENCHMARK COMPLETE     │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   OVERALL RANKINGS                                                          │
│   ═══════════════                                                           │
│                                                                             │
│   #1  tavily   ████████████████████████████████████░░░░  86.4   🏆 BEST     │
│   #2  exa      █████████████████████████████████░░░░░░░  83.2              │
│   #3  serper   ████████████████████████████████░░░░░░░░  81.7   ⚡ FASTEST  │
│   #4  brave    ███████████████████████████████░░░░░░░░░  78.3              │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   CATEGORY WINNERS                                                          │
│   ════════════════                                                          │
│                                                                             │
│   AI Tool Use     tavily   92.1  ██████████████████████████████████████████ │
│   Factual         tavily   89.2  ████████████████████████████████████████   │
│   Technical       exa      87.4  ██████████████████████████████████████     │
│   Recent Events   serper   85.1  █████████████████████████████████████      │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   PERFORMANCE STATS                                                         │
│   ═════════════════                                                         │
│                                                                             │
│   Provider     Latency (avg)    Cost/Query    Success Rate                  │
│   ─────────────────────────────────────────────────────────                 │
│   serper       0.7s   ⚡        $0.001        100%                          │
│   brave        1.0s             $0.005        100%                          │
│   tavily       1.2s             $0.002        100%                          │
│   exa          1.9s             $0.005         98%                          │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ⚠️  FLAGGED FOR REVIEW: 3 results scored below threshold                  │
│                                                                             │
│   📄 Reports saved:                                                         │
│      → results/benchmark-2024-01-03-143200.md                               │
│      → results/benchmark-2024-01-03-143200.json                             │
│                                                                             │
│   Total time: 4m 12s | Challenges: 240 | Judge calls: 240                   │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Output Formats

### Markdown Report

```markdown
# search-bench Report
**Generated:** 2024-01-03 14:32 UTC  
**Judge Model:** gpt-4-turbo  
**Challenges:** 60 queries across 5 categories

---

## 🏆 Rankings

### Overall Performance
| Rank | Provider | Score | Latency | Cost/Query |
|------|----------|-------|---------|------------|
| 🥇 | Tavily | 86.4 | 1.2s | $0.002 |
| 🥈 | Exa | 83.2 | 1.9s | $0.005 |
| 🥉 | Serper | 81.7 | 0.7s | $0.001 |
| 4 | Brave | 78.3 | 1.0s | $0.005 |

...
```

### JSON Output

```json
{
  "meta": {
    "version": "1.0.0",
    "generated_at": "2024-01-03T14:32:00Z",
    "judge": { "provider": "openai", "model": "gpt-4-turbo" }
  },
  "summary": {
    "rankings": {
      "overall": [
        { "provider": "tavily", "score": 86.4, "avg_latency_ms": 1200 }
      ]
    }
  },
  "flagged_for_review": [...],
  "results": [...]
}
```

---

## Parallel Execution Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         BENCHMARK ORCHESTRATOR                              │
└─────────────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
                    ┌───────────────────────────────┐
                    │      Load Config & Challenges │
                    └───────────────────────────────┘
                                    │
        ┌───────────────────────────┼───────────────────────────┐
        ▼                           ▼                           ▼
┌───────────────┐           ┌───────────────┐           ┌───────────────┐
│  SUB-AGENT 1  │           │  SUB-AGENT 2  │           │  SUB-AGENT 3  │
│    Tavily     │           │    Serper     │           │    Brave      │
│               │           │               │           │               │
│ Run all       │           │ Run all       │           │ Run all       │
│ challenges    │           │ challenges    │           │ challenges    │
└───────┬───────┘           └───────┬───────┘           └───────┬───────┘
        │                           │                           │
        ▼                           ▼                           ▼
┌───────────────┐           ┌───────────────┐           ┌───────────────┐
│ JUDGE AGENT 1 │           │ JUDGE AGENT 2 │           │ JUDGE AGENT 3 │
│               │           │               │           │               │
│ Evaluate all  │           │ Evaluate all  │           │ Evaluate all  │
│ Tavily results│           │ Serper results│           │ Brave results │
└───────┬───────┘           └───────┬───────┘           └───────┬───────┘
        │                           │                           │
        └───────────────────────────┼───────────────────────────┘
                                    ▼
                    ┌───────────────────────────────┐
                    │     Aggregate Results         │
                    └───────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    ▼                               ▼
            ┌───────────────┐               ┌───────────────┐
            │ Write MD      │               │ Write JSON    │
            │ Report        │               │ Report        │
            └───────────────┘               └───────────────┘
                                    │
                                    ▼
                    ┌───────────────────────────────┐
                    │     Display ASCII Summary     │
                    └───────────────────────────────┘
```

### Concurrency Configuration

```yaml
benchmark:
  provider_concurrency: 4    # All providers at once
  challenge_concurrency: 3   # 3 queries per provider at a time  
  judge_concurrency: 5       # 5 LLM evaluations at a time
```

---

## Adding Custom Providers

Custom providers are added via code contribution (pull request), not configuration.

See `docs/adding-providers.md` for the full guide:

1. Create `src/providers/your-provider.ts` implementing `SearchProvider`
2. Register in `src/providers/registry.ts`
3. Add config schema in `src/config/schema.ts`
4. Add API key to `.env.example`
5. Submit PR with tests

---

## Dependencies

```json
{
  "dependencies": {
    "ai": "^3.0.0",
    "@ai-sdk/openai": "^0.0.36",
    "@ai-sdk/anthropic": "^0.0.30",
    "commander": "^12.0.0",
    "zod": "^3.22.0",
    "dotenv": "^16.0.0",
    "yaml": "^2.3.0",
    "cli-progress": "^3.12.0",
    "chalk": "^5.3.0",
    "boxen": "^7.1.0",
    "ora": "^8.0.0",
    "p-limit": "^5.0.0"
  }
}
```

---

## Implementation Phases

| Phase | Scope | Estimate |
|-------|-------|----------|
| **Phase 1** | Project setup, CLI scaffold, config loading | Day 1 |
| **Phase 2** | Provider implementations (Tavily, Serper, Brave, Exa) | Day 1-2 |
| **Phase 3** | Vercel AI SDK judge integration | Day 2 |
| **Phase 4** | Benchmark runner + progress bar UI | Day 2-3 |
| **Phase 5** | Output: Markdown, JSON + ASCII summary screen | Day 3 |
| **Phase 6** | Challenge datasets, docs, polish | Day 3-4 |

---

## Success Metrics

1. **Accuracy** - Judge scores correlate with human evaluation (>80% agreement)
2. **Coverage** - All 6 providers benchmarked successfully
3. **Performance** - Full benchmark completes in <10 minutes for 60 challenges
4. **Usability** - AI teams can run benchmark with single command after config
5. **Actionability** - Reports clearly identify best provider for each use case
