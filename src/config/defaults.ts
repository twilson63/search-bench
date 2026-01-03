import type { Config } from "./schema.js";

export const defaultConfig: Config = {
  version: "1.0",
  judge: {
    provider: "openai",
    model: "gpt-4-turbo",
    temperature: 0.1,
  },
  providers: {
    tavily: {
      enabled: true,
      rate_limit: 5,
      options: {
        search_depth: "advanced",
        max_results: 10,
      },
    },
    serper: {
      enabled: true,
      rate_limit: 5,
      options: {
        num: 10,
      },
    },
    brave: {
      enabled: true,
      rate_limit: 1,
      options: {
        count: 10,
      },
    },
    exa: {
      enabled: true,
      rate_limit: 5,
      options: {
        type: "auto",
        num_results: 10,
      },
    },
    serpapi: {
      enabled: false,
      rate_limit: 3,
      options: {
        num: 10,
      },
    },
    bing: {
      enabled: false,
      rate_limit: 5,
      options: {
        count: 10,
      },
    },
  },
  benchmark: {
    provider_concurrency: 4,
    challenge_concurrency: 3,
    judge_concurrency: 5,
    timeout_ms: 30000,
    retries: 1,
    challenge_sets: ["factual", "recent-events", "technical", "ai-tool-use"],
  },
  output: {
    directory: "./results",
    include_raw_responses: false,
    flag_for_review_threshold: 70,
  },
};

export const defaultConfigYaml = `# search-bench configuration
version: "1.0"

# LLM Judge settings (uses Vercel AI SDK)
judge:
  provider: "openai"        # openai | anthropic | google
  model: "gpt-4-turbo"      # or claude-3-opus, gemini-pro, etc.
  temperature: 0.1

# Providers to benchmark (API keys in .env)
providers:
  tavily:
    enabled: true
    rate_limit: 5             # max concurrent requests for this provider
    options:
      search_depth: "advanced"
      max_results: 10
  
  serper:
    enabled: true
    rate_limit: 5
    options:
      num: 10
  
  brave:
    enabled: true
    rate_limit: 1             # free tier: 1 req/sec
    options:
      count: 10
  
  exa:
    enabled: true
    rate_limit: 5
    options:
      type: "auto"
      num_results: 10
  
  serpapi:
    enabled: false
    rate_limit: 3
    options:
      num: 10
  
  bing:
    enabled: false
    rate_limit: 5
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
`;

export const defaultEnvExample = `# LLM Judge API Keys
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
`;
