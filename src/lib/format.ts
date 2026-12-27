export function usd(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  const abs = Math.abs(amount);
  const digits = abs === 0 ? 2 : abs < 0.01 ? 6 : abs < 1 ? 4 : 2;
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  });
}

export function usdRate(amount: number): string {
  return `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
}

export function integer(amount: number): string {
  return amount.toLocaleString("en-US");
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    return "&#39;";
  });
}

/** Turn [label](https://...) in a guide paragraph into a safe outbound link. */
export function renderInlineLinks(text: string): string {
  const escaped = escapeHtml(text);
  return escaped.replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, (_match, label: string, href: string) => {
    return `<a href="${href}" rel="noopener" target="_blank">${label}</a>`;
  });
}
