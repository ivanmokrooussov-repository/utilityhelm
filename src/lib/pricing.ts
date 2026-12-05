import type { ModelRate } from "../data/models";

export type QuoteInput = {
  input: number;
  output: number;
  cached: number;
};

export type Quote = {
  long: boolean;
  inputRate: number;
  outputRate: number;
  cachedRate: number | null;
  uncachedTokens: number;
  inputCost: number;
  cachedCost: number;
  outputCost: number;
  total: number;
};

export function quote(model: ModelRate, request: QuoteInput): Quote {
  const { input, output, cached } = request;
  if (!Number.isInteger(input) || input < 0) throw new Error("Input tokens must be a whole number, zero or more.");
  if (!Number.isInteger(output) || output < 0) throw new Error("Output tokens must be a whole number, zero or more.");
  if (!Number.isInteger(cached) || cached < 0) throw new Error("Cached tokens must be a whole number, zero or more.");
  if (cached > input) throw new Error("Cached tokens cannot be more than input tokens.");
  const long = model.longContextAfter != null && input > model.longContextAfter;
  const inputRate = long ? requireRate(model.longInputPerMillion, model.name) : model.inputPerMillion;
  const outputRate = long ? requireRate(model.longOutputPerMillion, model.name) : model.outputPerMillion;
  const cachedRate = long ? model.longCachedInputPerMillion : model.cachedInputPerMillion;
  if (cached > 0 && cachedRate == null) {
    throw new Error(`${model.name} has no cached-input price in the page we checked.`);
  }
  const uncachedTokens = input - cached;
  const inputCost = (uncachedTokens * inputRate) / 1_000_000;
  const cachedCost = (cached * (cachedRate ?? 0)) / 1_000_000;
  const outputCost = (output * outputRate) / 1_000_000;
  return {
    long,
    inputRate,
    outputRate,
    cachedRate,
    uncachedTokens,
    inputCost,
    cachedCost,
    outputCost,
    total: inputCost + cachedCost + outputCost,
  };
}

function requireRate(rate: number | null, name: string): number {
  if (rate == null) throw new Error(`${name} has no long-context rate in the page we checked.`);
  return rate;
}
