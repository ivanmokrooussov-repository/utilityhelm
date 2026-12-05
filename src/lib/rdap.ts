import { fetchPublic, readJson } from "./net";

type Bootstrap = {
  services: [string[], string[]][];
};

let bootstrapPromise: Promise<Bootstrap> | null = null;

export async function rdapBaseFor(domain: string): Promise<string> {
  if (!bootstrapPromise) {
    bootstrapPromise = fetchPublic("https://data.iana.org/rdap/dns.json", {
      headers: { accept: "application/json" },
    })
      .then((response) => readJson<Bootstrap>(response))
      .catch((error: unknown) => {
        bootstrapPromise = null;
        throw error;
      });
  }
  const bootstrap = await bootstrapPromise;
  const labels = domain.toLowerCase().split(".");
  let match = "";
  let base = "";
  for (const [tlds, urls] of bootstrap.services) {
    for (const tld of tlds) {
      const suffix = tld.toLowerCase();
      const tail = labels.slice(-suffix.split(".").length).join(".");
      if (tail === suffix && suffix.length > match.length && urls[0]) {
        match = suffix;
        base = urls[0];
      }
    }
  }
  if (!base) throw new Error("IANA's RDAP bootstrap has no server for that domain.");
  return base.endsWith("/") ? base : `${base}/`;
}

export async function fetchRdap(domain: string): Promise<{ url: string; data: Record<string, unknown> }> {
  const base = await rdapBaseFor(domain);
  const url = `${base}domain/${encodeURIComponent(domain)}`;
  const response = await fetchPublic(url, { headers: { accept: "application/rdap+json, application/json" } });
  if (response.status === 404) throw new Error("The registry RDAP server has no record for that domain (HTTP 404).");
  const data = await readJson<Record<string, unknown>>(response);
  return { url, data };
}

export type RdapView = {
  name: string;
  unicodeName: string;
  handle: string;
  statuses: string[];
  events: { action: string; date: string }[];
  nameservers: string[];
  entities: { roles: string; name: string }[];
};

export function viewRdap(data: Record<string, unknown>): RdapView {
  const events = Array.isArray(data.events) ? data.events : [];
  const nameservers = Array.isArray(data.nameservers) ? data.nameservers : [];
  const entities = Array.isArray(data.entities) ? data.entities : [];
  return {
    name: stringField(data.ldhName),
    unicodeName: stringField(data.unicodeName),
    handle: stringField(data.handle),
    statuses: Array.isArray(data.status) ? data.status.filter((item) => typeof item === "string") : [],
    events: events
      .map((event) => {
        if (!event || typeof event !== "object") return null;
        const row = event as Record<string, unknown>;
        const action = stringField(row.eventAction);
        const date = stringField(row.eventDate);
        return action || date ? { action, date } : null;
      })
      .filter((row): row is { action: string; date: string } => row != null),
    nameservers: nameservers
      .map((ns) => (ns && typeof ns === "object" ? stringField((ns as Record<string, unknown>).ldhName) : ""))
      .filter(Boolean),
    entities: entities
      .map((entity) => {
        if (!entity || typeof entity !== "object") return null;
        const row = entity as Record<string, unknown>;
        const roles = Array.isArray(row.roles) ? row.roles.filter((role) => typeof role === "string").join(", ") : "";
        const vcard = Array.isArray(row.vcardArray) ? row.vcardArray[1] : null;
        let name = "";
        if (Array.isArray(vcard)) {
          for (const item of vcard) {
            if (Array.isArray(item) && item[0] === "fn" && typeof item[3] === "string") name = item[3];
          }
        }
        if (!roles && !name) return null;
        return { roles: roles || "unspecified", name: name || "not published" };
      })
      .filter((row): row is { roles: string; name: string } => row != null),
  };
}

function stringField(value: unknown): string {
  return typeof value === "string" ? value : "";
}
