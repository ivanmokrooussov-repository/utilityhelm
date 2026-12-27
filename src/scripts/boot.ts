import { bindCopy, bindCopyLink, messageOf } from "./ui";

const loaders: Record<string, () => Promise<{ mount: (root: HTMLElement) => void }>> = {
  "dns-lookup": () => import("./tools/domain"),
  "rdap-lookup": () => import("./tools/domain"),
  "email-auth": () => import("./tools/domain"),
  "tls-certificate": () => import("./tools/domain"),
  "http-headers": () => import("./tools/domain"),
  "dnssec-caa": () => import("./tools/domain"),
  "link-preview": () => import("./tools/seo"),
  "meta-tags": () => import("./tools/seo"),
  "snippet-preview": () => import("./tools/seo"),
  "robots-sitemap": () => import("./tools/seo"),
  "json-ld": () => import("./tools/seo"),
  "word-counter": () => import("./tools/seo"),
  "api-cost": () => import("./tools/ai"),
  "model-prices": () => import("./tools/ai"),
  "token-counter": () => import("./tools/ai"),
  "context-window": () => import("./tools/ai"),
  "prompt-length": () => import("./tools/ai"),
  "my-ip": () => import("./tools/privacy"),
  "password-generator": () => import("./tools/privacy"),
  "password-check": () => import("./tools/privacy"),
  "browser-privacy": () => import("./tools/privacy"),
  "json-formatter": () => import("./tools/dev"),
  "base64": () => import("./tools/dev"),
  "url-codec": () => import("./tools/dev"),
  "unix-time": () => import("./tools/dev"),
  "regex-tester": () => import("./tools/dev"),
  "uuid-generator": () => import("./tools/dev"),
  "cron-explainer": () => import("./tools/dev"),
  "qr-code": () => import("./tools/images"),
  "image-compressor": () => import("./tools/images"),
  "favicon-generator": () => import("./tools/images"),
  "social-image": () => import("./tools/images"),
};

export function boot(): void {
  const root = document.querySelector<HTMLElement>("#tool-app");
  if (!root?.dataset.tool) return;
  bindCopy(root);
  bindCopyLink();
  const load = loaders[root.dataset.tool];
  const out = root.querySelector<HTMLElement>("[data-out]");
  if (!load) {
    if (out) out.innerHTML = `<p class="err">This tool has no script.</p>`;
    return;
  }
  load()
    .then((mod) => mod.mount(root))
    .catch((error: unknown) => {
      if (out) out.innerHTML = `<p class="err">${messageOf(error)}</p>`;
    });
}
