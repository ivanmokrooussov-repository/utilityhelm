/**
 * API list prices checked on 2026-12-27 against each provider's own page.
 * Standard / paid text rates only. Do not fill a gap from memory.
 * Dollars are per 1,000,000 tokens.
 */
export const checkedOn = "2026-12-27";

export type Provider = "OpenAI" | "Anthropic" | "Google";

export type ModelRate = {
  id: string;
  provider: Provider;
  name: string;
  apiId: string;
  inputPerMillion: number;
  outputPerMillion: number;
  cachedInputPerMillion: number | null;
  /** When input tokens are above this, the long* rates apply to the whole request. */
  longContextAfter: number | null;
  longInputPerMillion: number | null;
  longOutputPerMillion: number | null;
  longCachedInputPerMillion: number | null;
  contextWindow: number;
  maxInput: number | null;
  maxOutput: number | null;
  /** Provider says one window covers input and output together. */
  unifiedWindow: boolean;
  deprecated: boolean;
  notes: string;
  priceSourceUrl: string;
  contextSourceUrl: string;
  checkedOn: string;
};

const openaiPrice = "https://developers.openai.com/api/docs/pricing";
const anthropicPrice = "https://platform.claude.com/docs/en/about-claude/pricing";
const anthropicContext = "https://platform.claude.com/docs/en/models/overview";

export const models: ModelRate[] = [
  {
    id: "gpt-6.3-astra",
    provider: "OpenAI",
    name: "GPT-6.3 Astra",
    apiId: "gpt-6.3-astra",
    inputPerMillion: 8,
    outputPerMillion: 40,
    cachedInputPerMillion: 0.4,
    longContextAfter: 272_000,
    longInputPerMillion: 16,
    longOutputPerMillion: 60,
    longCachedInputPerMillion: 0.8,
    contextWindow: 1_050_000,
    maxInput: 922_000,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Standard short-context rates. Above 272,000 input tokens, OpenAI charges the long-context rates on the whole request. Batch is half of Standard. Fast is twice Standard. Ultrafast is not supported on this model. Cache-write prices are on the pricing page and are not included.",
    priceSourceUrl: openaiPrice,
    contextSourceUrl: "https://developers.openai.com/api/docs/models/gpt-6.3-astra",
    checkedOn,
  },
  {
    id: "gpt-6.2-astra",
    provider: "OpenAI",
    name: "GPT-6.2 Astra",
    apiId: "gpt-6.2-astra",
    inputPerMillion: 8,
    outputPerMillion: 40,
    cachedInputPerMillion: 0.4,
    longContextAfter: 272_000,
    longInputPerMillion: 16,
    longOutputPerMillion: 60,
    longCachedInputPerMillion: 0.8,
    contextWindow: 1_050_000,
    maxInput: 922_000,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Standard short-context rates. Above 272,000 input tokens, OpenAI charges the long-context rates on the whole request. Batch, Fast, and Ultrafast are different prices and are not applied here. Cache-write prices are on the pricing page and are not included.",
    priceSourceUrl: openaiPrice,
    contextSourceUrl: "https://developers.openai.com/api/docs/models/gpt-6.2-astra",
    checkedOn,
  },
  {
    id: "gpt-6.2-sol",
    provider: "OpenAI",
    name: "GPT-6.2 Sol",
    apiId: "gpt-6.2-sol",
    inputPerMillion: 2,
    outputPerMillion: 10,
    cachedInputPerMillion: 0.1,
    longContextAfter: 272_000,
    longInputPerMillion: 4,
    longOutputPerMillion: 15,
    longCachedInputPerMillion: 0.2,
    contextWindow: 1_050_000,
    maxInput: 922_000,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Standard short-context rates. Above 272,000 input tokens, input and cached-input rates double and output is 1.5 times the short-context rate, for the whole request. Batch is half of Standard. Fast is twice Standard. Those modes are not applied here.",
    priceSourceUrl: openaiPrice,
    contextSourceUrl: "https://developers.openai.com/api/docs/models/gpt-6.2-sol",
    checkedOn,
  },
  {
    id: "gpt-6-luna",
    provider: "OpenAI",
    name: "GPT-6 Luna",
    apiId: "gpt-6-luna",
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    cachedInputPerMillion: 0.01,
    longContextAfter: 272_000,
    longInputPerMillion: 0.2,
    longOutputPerMillion: 0.75,
    longCachedInputPerMillion: 0.02,
    contextWindow: 1_050_000,
    maxInput: null,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Standard short-context rates. Prompts with more than 272,000 input tokens use 2× input and cache rates and 1.5× output for the full request. Batch and Flex are half of Standard. A regional processing uplift is not applied here. The model page lists a 1,050,000 context window and 128,000 max output, and does not list a separate maximum input.",
    priceSourceUrl: openaiPrice,
    contextSourceUrl: "https://developers.openai.com/api/docs/models/gpt-6-luna",
    checkedOn,
  },
  {
    id: "gpt-6.1-terra",
    provider: "OpenAI",
    name: "GPT-6.1 Terra",
    apiId: "gpt-6.1-terra",
    inputPerMillion: 1,
    outputPerMillion: 5,
    cachedInputPerMillion: 0.05,
    longContextAfter: 272_000,
    longInputPerMillion: 2,
    longOutputPerMillion: 7.5,
    longCachedInputPerMillion: 0.1,
    contextWindow: 1_050_000,
    maxInput: null,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Standard short-context rates. Prompts with more than 272,000 input tokens use 2× input and cache rates and 1.5× output for the full request. Batch and Flex are half of Standard. Fast is twice Standard. A regional processing uplift is not applied here. The model page lists a 1,050,000 context window and 128,000 max output, and does not list a separate maximum input.",
    priceSourceUrl: openaiPrice,
    contextSourceUrl: "https://developers.openai.com/api/docs/models/gpt-6.1-terra",
    checkedOn,
  },
  {
    id: "gpt-4.1",
    provider: "OpenAI",
    name: "GPT-4.1",
    apiId: "gpt-4.1",
    inputPerMillion: 2,
    outputPerMillion: 8,
    cachedInputPerMillion: 0.5,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_047_576,
    maxInput: null,
    maxOutput: 32_768,
    unifiedWindow: false,
    deprecated: true,
    notes:
      "OpenAI's model page marks GPT-4.1 deprecated. The pricing page still lists these Standard rates. No separate long-context token rate was listed for this model.",
    priceSourceUrl: openaiPrice,
    contextSourceUrl: "https://developers.openai.com/api/docs/models/gpt-4.1",
    checkedOn,
  },
  {
    id: "claude-fable-5-2",
    provider: "Anthropic",
    name: "Claude Fable 5.2",
    apiId: "claude-fable-5-2",
    inputPerMillion: 8,
    outputPerMillion: 40,
    cachedInputPerMillion: 0.2,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_000_000,
    maxInput: null,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Base Claude API rates. Cache hits are $0.20 per million (0.025× input). Five-minute cache writes are $10 and one-hour cache writes are $16; this calculator does not add cache writes. Batch is half price. Fast mode and US-only inference are extra and not applied. The 1M window is billed at the standard rate.",
    priceSourceUrl: anthropicPrice,
    contextSourceUrl: anthropicContext,
    checkedOn,
  },
  {
    id: "claude-opus-5-6",
    provider: "Anthropic",
    name: "Claude Opus 5.6",
    apiId: "claude-opus-5-6",
    inputPerMillion: 4,
    outputPerMillion: 20,
    cachedInputPerMillion: 0.2,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_000_000,
    maxInput: null,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Base Claude API rates. Cache hits are $0.20 per million (0.05× input). Five-minute cache writes are $5 and one-hour cache writes are $8; this calculator does not add cache writes. Batch is half price. Fast mode is extra and not applied. The 1M window is billed at the standard rate.",
    priceSourceUrl: anthropicPrice,
    contextSourceUrl: anthropicContext,
    checkedOn,
  },
  {
    id: "claude-opus-5-5",
    provider: "Anthropic",
    name: "Claude Opus 5.5",
    apiId: "claude-opus-5-5",
    inputPerMillion: 4,
    outputPerMillion: 20,
    cachedInputPerMillion: 0.2,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_000_000,
    maxInput: null,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Base Claude API rates. Cache hits are $0.20 per million (0.05× input). Five-minute cache writes are $5 and one-hour cache writes are $8; this calculator does not add cache writes. Batch is half price. The 1M window is billed at the standard rate.",
    priceSourceUrl: anthropicPrice,
    contextSourceUrl: anthropicContext,
    checkedOn,
  },
  {
    id: "claude-sonnet-5-6",
    provider: "Anthropic",
    name: "Claude Sonnet 5.6",
    apiId: "claude-sonnet-5-6",
    inputPerMillion: 2,
    outputPerMillion: 10,
    cachedInputPerMillion: 0.1,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_000_000,
    maxInput: null,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Base Claude API rates. Cache hits are $0.10 per million (0.05× input). Five-minute cache writes are $2.50 and one-hour cache writes are $4; this calculator does not add cache writes. Batch is half price. The 1M window is billed at the standard rate.",
    priceSourceUrl: anthropicPrice,
    contextSourceUrl: anthropicContext,
    checkedOn,
  },
  {
    id: "claude-sonnet-5-5",
    provider: "Anthropic",
    name: "Claude Sonnet 5.5",
    apiId: "claude-sonnet-5-5",
    inputPerMillion: 2,
    outputPerMillion: 10,
    cachedInputPerMillion: 0.1,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_000_000,
    maxInput: null,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Base Claude API rates. Cache hits are $0.10 per million (0.05× input). Five-minute cache writes are $2.50 and one-hour cache writes are $4; this calculator does not add cache writes. Batch is half price. The 1M window is billed at the standard rate.",
    priceSourceUrl: anthropicPrice,
    contextSourceUrl: anthropicContext,
    checkedOn,
  },
  {
    id: "claude-haiku-5-5",
    provider: "Anthropic",
    name: "Claude Haiku 5.5",
    apiId: "claude-haiku-5-5",
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    cachedInputPerMillion: 0.01,
    longContextAfter: 100_000,
    longInputPerMillion: 0.5,
    longOutputPerMillion: 2.5,
    longCachedInputPerMillion: 0.05,
    contextWindow: 1_000_000,
    maxInput: null,
    maxOutput: 128_000,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Standard global rates. A prompt over 100,000 tokens (input, including cache reads and writes) uses the higher rates for that whole request. Batch is half of the matching tier. US-only inference is 1.1× and is not applied. Cache-write prices are on the pricing page and are not included.",
    priceSourceUrl: anthropicPrice,
    contextSourceUrl: anthropicContext,
    checkedOn,
  },
  {
    id: "gemini-4-carbon",
    provider: "Google",
    name: "Gemini 4 Carbon",
    apiId: "gemini-4-carbon",
    inputPerMillion: 4,
    outputPerMillion: 20,
    cachedInputPerMillion: 0.2,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_048_576,
    maxInput: null,
    maxOutput: 65_536,
    unifiedWindow: true,
    deprecated: false,
    notes:
      "Paid-tier Standard rates from the Gemini 4 Carbon model page. Output price includes thinking tokens. There is no free tier for this model. Context caching is implicit only, at $0.20 per million. Grounding fees are not included. The context window is a unified input and output limit. Default synchronous output caps at 65,536; long decode can use the rest of the window.",
    priceSourceUrl: "https://aistudio.google.com/docs/models/gemini-4-carbon",
    contextSourceUrl: "https://aistudio.google.com/docs/models/gemini-4-carbon",
    checkedOn,
  },
  {
    id: "gemini-4-neon",
    provider: "Google",
    name: "Gemini 4 Neon",
    apiId: "gemini-4-neon",
    inputPerMillion: 3,
    outputPerMillion: 15,
    cachedInputPerMillion: 0.15,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_048_576,
    maxInput: null,
    maxOutput: 65_536,
    unifiedWindow: true,
    deprecated: false,
    notes:
      "Paid-tier Standard rates from the Gemini 4 Neon model page. Output price includes thinking tokens. There is no free tier for this model. Context caching is implicit only, at $0.15 per million. Grounding fees are not included. The context window is a unified input and output limit. Default synchronous output caps at 65,536; long decode can use the rest of the window.",
    priceSourceUrl: "https://aistudio.google.com/docs/models/gemini-4-neon",
    contextSourceUrl: "https://aistudio.google.com/docs/models/gemini-4-neon",
    checkedOn,
  },
  {
    id: "gemini-3.8-flash",
    provider: "Google",
    name: "Gemini 3.8 Flash",
    apiId: "gemini-3.8-flash",
    inputPerMillion: 0.75,
    outputPerMillion: 3.75,
    cachedInputPerMillion: 0.075,
    longContextAfter: null,
    longInputPerMillion: null,
    longOutputPerMillion: null,
    longCachedInputPerMillion: null,
    contextWindow: 1_048_576,
    maxInput: 1_048_576,
    maxOutput: 65_536,
    unifiedWindow: false,
    deprecated: false,
    notes:
      "Paid-tier Standard rates in force through 31 December 2026. Google lists $1.50 input, $7.50 output, and $0.15 cached input starting 1 January 2027. This calculator uses the current rate, not the January rate. Output includes thinking tokens. A cache storage fee ($0.50 per million tokens per hour through 31 December 2026) is not included. Input and output limits are separate.",
    priceSourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    contextSourceUrl: "https://aistudio.google.com/docs/models/gemini-3.8-flash",
    checkedOn,
  },
];

export const modelById = new Map(models.map((model) => [model.id, model]));

/**
 * Second labelled estimate used on this site. Anthropic does not publish this
 * ratio on the models overview. The token-counting and glossary pages describe
 * the current tokenizer instead.
 */
export const claudeCharsPerToken = 2.5;
export const claudeHeuristicSource = "https://platform.claude.com/docs/en/build-with-claude/token-counting";
export const claudeGlossarySource = "https://platform.claude.com/docs/en/about-claude/glossary";
