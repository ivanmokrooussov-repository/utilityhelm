import { fetchPublic, readJson } from "./net";

export type DohAnswer = {
  name: string;
  type: number;
  TTL: number;
  data: string;
};

export type DohResponse = {
  Status: number;
  AD?: boolean;
  Comment?: string;
  Answer?: DohAnswer[];
  Authority?: DohAnswer[];
};

export const DNS_STATUS: Record<number, string> = {
  0: "NOERROR",
  1: "FORMERR",
  2: "SERVFAIL",
  3: "NXDOMAIN",
  4: "NOTIMP",
  5: "REFUSED",
};

export type ResolverId = "cloudflare" | "google";

export async function dohQuery(resolver: ResolverId, name: string, type: string): Promise<DohResponse> {
  const query = `name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`;
  const url =
    resolver === "cloudflare"
      ? `https://cloudflare-dns.com/dns-query?${query}`
      : `https://dns.google/resolve?${query}`;
  const response = await fetchPublic(url, { headers: { accept: "application/dns-json" } });
  return readJson<DohResponse>(response);
}

export function txtValue(data: string): string {
  const quoted = [...data.matchAll(/"((?:\\.|[^"\\])*)"/g)].map((match) => match[1].replace(/\\(.)/g, "$1"));
  if (quoted.length > 0) return quoted.join("");
  return data.replace(/^"|"$/g, "");
}

export function answersOf(response: DohResponse, typeName?: string): string[] {
  return (response.Answer ?? []).map((answer) => txtValue(answer.data));
}

export function resolverLabel(resolver: ResolverId): string {
  return resolver === "cloudflare" ? "Cloudflare (1.1.1.1)" : "Google (8.8.8.8)";
}
