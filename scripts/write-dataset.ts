import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { priceDatasetCsv, priceDatasetJson } from "../src/lib/dataset.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const folder = join(root, "public", "data");
mkdirSync(folder, { recursive: true });
writeFileSync(join(folder, "ai-api-prices.json"), priceDatasetJson());
writeFileSync(join(folder, "ai-api-prices.csv"), priceDatasetCsv());
