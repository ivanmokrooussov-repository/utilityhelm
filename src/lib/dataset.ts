import { checkedOn, models, type ModelRate } from "../data/models.ts";
import { siteName, siteUrl } from "../config.ts";

export type PriceDataset = {
  name: string;
  license: string;
  homepage: string;
  checkedOn: string;
  unit: string;
  notes: string;
  models: ModelRate[];
};

export function priceDataset(): PriceDataset {
  return {
    name: `${siteName} AI API list prices`,
    license: "MIT",
    homepage: `${siteUrl}/data/ai-api-prices/`,
    checkedOn,
    unit: "USD per 1,000,000 tokens",
    notes:
      "Standard or paid-tier text rates copied from each provider's own pages. Batch, Fast, Flex, regional uplifts, cache writes, and tool fees are not included. Recheck the source URL on each row before using a figure in a budget.",
    models,
  };
}

function csvCell(value: string | number | boolean | null): string {
  if (value == null) return "";
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

export function priceDatasetCsv(): string {
  const headers = [
    "id",
    "provider",
    "name",
    "apiId",
    "inputPerMillion",
    "outputPerMillion",
    "cachedInputPerMillion",
    "longContextAfter",
    "longInputPerMillion",
    "longOutputPerMillion",
    "longCachedInputPerMillion",
    "contextWindow",
    "maxInput",
    "maxOutput",
    "unifiedWindow",
    "deprecated",
    "checkedOn",
    "priceSourceUrl",
    "contextSourceUrl",
    "notes",
  ];
  const lines = [headers.join(",")];
  for (const model of models) {
    lines.push(
      [
        model.id,
        model.provider,
        model.name,
        model.apiId,
        model.inputPerMillion,
        model.outputPerMillion,
        model.cachedInputPerMillion,
        model.longContextAfter,
        model.longInputPerMillion,
        model.longOutputPerMillion,
        model.longCachedInputPerMillion,
        model.contextWindow,
        model.maxInput,
        model.maxOutput,
        model.unifiedWindow,
        model.deprecated,
        model.checkedOn,
        model.priceSourceUrl,
        model.contextSourceUrl,
        model.notes,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

export function priceDatasetJson(): string {
  return `${JSON.stringify(priceDataset(), null, 2)}\n`;
}
