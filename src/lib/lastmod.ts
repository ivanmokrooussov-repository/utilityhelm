import { guides, guideLastmod } from "../data/guides.ts";
import { tools } from "./tools.ts";

const updated = "2026-12-27";
const earlier = "2026-12-19";

const changedTools = new Set([
  "json-formatter",
  "token-counter",
  "context-window",
  "model-prices",
  "api-cost",
  "prompt-length",
]);

export function lastmodForPath(pathname: string): string {
  const path = pathname.endsWith("/") || pathname === "/" ? pathname : `${pathname}/`;
  if (path === "/" || path === "/about/" || path === "/privacy/" || path === "/guides/" || path === "/data/ai-api-prices/") {
    return updated;
  }
  if (path.startsWith("/guides/")) {
    const slug = path.slice("/guides/".length, -1);
    const guide = guides.find((item) => item.slug === slug);
    return guide ? guideLastmod(guide) : earlier;
  }
  if (path.startsWith("/tools/")) {
    const slug = path.slice("/tools/".length, -1);
    if (!slug) return earlier;
    if (!tools.some((tool) => tool.slug === slug)) return earlier;
    return changedTools.has(slug) ? updated : earlier;
  }
  return earlier;
}
