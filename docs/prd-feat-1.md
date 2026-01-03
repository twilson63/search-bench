# Implementation Plan: Per-Provider Rate Limiting

## Summary
Add per-provider `rate_limit` configuration to control concurrent requests per provider, allowing Brave (rate-limited) to run at 1 req/sec while Exa/SerpAPI run faster.

## Goal
Implement per-provider concurrency/rate limiting so each search provider can have its own request rate, allowing faster providers to run at full speed while respecting rate-limited providers like Brave.

## Current State
- Single global `challenge_concurrency` setting applies to all providers
- Brave's free tier: 1 request/second rate limit
- Other providers (Exa, SerpAPI) can handle higher concurrency

## Proposed Solution

### Configuration Changes

Add per-provider `rate_limit` option in `config.yaml`:

```yaml
providers:
  brave:
    enabled: true
    rate_limit: 1          # requests per second (new field)
    options:
      count: 10
  
  exa:
    enabled: true
    rate_limit: 5          # higher concurrency
    options:
      type: "auto"
      num_results: 10
  
  serpapi:
    enabled: true
    rate_limit: 3
    options:
      num: 10
```

### Rate Limiting Strategy

**Option A: Simple Concurrency Limit** (Selected)
- Use `p-limit` per provider with the `rate_limit` as max concurrent requests
- Simpler but not strictly "per second" - just limits parallel requests

### Default Values
- `brave`: 1 (free tier limit)
- `exa`: 5
- `serpapi`: 3
- `tavily`, `serper`, `bing`: 5

### Fallback
Keep the global `challenge_concurrency` as a fallback/default when no per-provider limit is set.

---

## Changes

### 1. `src/config/schema.ts`
- Add `rate_limit` field to `ProviderConfigSchema` with type `z.number().min(1).max(10).optional()`

### 2. `src/config/defaults.ts`
- Update default provider configs with rate limits:
  - `brave`: 1
  - `exa`: 5
  - `serpapi`: 3
  - `tavily`, `serper`, `bing`: 5

### 3. `src/runner/benchmark.ts`
- In `BenchmarkRunner.run()`: Create a `Map<ProviderName, pLimit>` with per-provider limiters
- In `runProvider()`: Use the provider-specific limiter instead of the shared `challengeLimit`
- Fallback to global `challenge_concurrency` if no `rate_limit` is set for a provider

### 4. `config.yaml`
- Add `rate_limit` to each provider config

---

## Example Config After Change

```yaml
providers:
  brave:
    enabled: true
    rate_limit: 1
    options:
      count: 10
  
  exa:
    enabled: true
    rate_limit: 5
    options:
      type: "auto"
      num_results: 10
  
  serpapi:
    enabled: true
    rate_limit: 3
    options:
      num: 10
```

---

## Estimated Changes
- ~10 lines in `schema.ts`
- ~15 lines in `defaults.ts`
- ~20 lines in `benchmark.ts`
- ~6 lines in `config.yaml`
