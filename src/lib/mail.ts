const LOOKUP_MECHANISMS = new Set(["include", "a", "mx", "ptr", "exists", "redirect"]);

export type SpfView = {
  mechanisms: string[];
  lookups: number;
  all: string | null;
};

export function parseSpf(record: string): SpfView {
  const parts = record.trim().split(/\s+/).slice(1);
  const mechanisms: string[] = [];
  let lookups = 0;
  let all: string | null = null;
  for (const part of parts) {
    mechanisms.push(part);
    const body = part.replace(/^[+\-~?]/, "");
    const name = body.split(":")[0].split("/")[0].toLowerCase();
    if (LOOKUP_MECHANISMS.has(name)) lookups += 1;
    if (name === "all") all = part;
  }
  return { mechanisms, lookups, all };
}

export function parseDmarc(record: string): Record<string, string> {
  const tags: Record<string, string> = {};
  for (const part of record.split(";")) {
    const piece = part.trim();
    if (!piece) continue;
    const eq = piece.indexOf("=");
    if (eq === -1) continue;
    tags[piece.slice(0, eq).trim().toLowerCase()] = piece.slice(eq + 1).trim();
  }
  return tags;
}

export function isSpf(record: string): boolean {
  return record.trim().toLowerCase().startsWith("v=spf1");
}

export function isDmarc(record: string): boolean {
  return record.trim().toLowerCase().startsWith("v=dmarc1");
}
