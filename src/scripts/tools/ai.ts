import { claudeCharsPerToken, claudeGlossarySource, claudeHeuristicSource, modelById } from "../../data/models";
import { escapeHtml, integer, usd, usdRate } from "../../lib/format";
import { quote } from "../../lib/pricing";
import { countText } from "../../lib/text";
import { field, formOf, outOf, renderResult, rows } from "../ui";

export function mount(root: HTMLElement): void {
  const slug = root.dataset.tool;
  if (slug === "model-prices") {
    bindSort(root);
    return;
  }
  if (slug === "token-counter") {
    const form = formOf(root);
    const out = outOf(root);
    const draw = () => {
      out.innerHTML = tokenReport(field(form, "text"));
    };
    form.addEventListener("input", draw);
    form.addEventListener("submit", (event) => event.preventDefault());
    draw();
    return;
  }
  const form = formOf(root);
  const out = outOf(root);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.submitter instanceof HTMLButtonElement ? event.submitter : form.querySelector("button");
    void renderResult(out, button, async () => {
      if (slug === "api-cost") return costReport(form);
      if (slug === "context-window") return windowReport(form);
      if (slug === "prompt-length") return promptReport(form);
      return "";
    });
  });
}

function selected(form: HTMLFormElement) {
  const model = modelById.get(field(form, "model"));
  if (!model) throw new Error("Pick a model from the list.");
  return model;
}

function whole(value: string, label: string): number {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) throw new Error(`${label} must be a whole number, zero or more.`);
  const number = Number(trimmed);
  if (!Number.isSafeInteger(number)) throw new Error(`${label} is too large.`);
  return number;
}

function costReport(form: HTMLFormElement): string {
  const model = selected(form);
  const result = quote(model, {
    input: whole(field(form, "input"), "Input tokens"),
    output: whole(field(form, "output"), "Output tokens"),
    cached: whole(field(form, "cached") || "0", "Cached input tokens"),
  });
  return `${rows([
    ["Model", `${escapeHtml(model.name)} <span class="src"><code>${escapeHtml(model.apiId)}</code>${model.deprecated ? " · deprecated" : ""}</span>`],
    ["Rate used", result.long ? "Long-context rate for the whole request" : "Base rate"],
    ["Uncached input", `${integer(result.uncachedTokens)} × ${usdRate(result.inputRate)} / 1M = ${usd(result.inputCost)}`],
    ["Cached input", result.cachedRate == null ? "No cached price applied" : `${integer(whole(field(form, "cached") || "0", "Cached"))} × ${usdRate(result.cachedRate)} / 1M = ${usd(result.cachedCost)}`],
    ["Output", `${integer(whole(field(form, "output"), "Output"))} × ${usdRate(result.outputRate)} / 1M = ${usd(result.outputCost)}`],
    ["Total", `<strong>${usd(result.total)}</strong>`],
  ])}<p>${escapeHtml(model.notes)}</p><p class="small">Checked ${escapeHtml(model.checkedOn)}. <a href="${escapeHtml(model.priceSourceUrl)}" rel="noopener" target="_blank">Price source</a>.</p>`;
}

function windowReport(form: HTMLFormElement): string {
  const model = selected(form);
  const input = whole(field(form, "input"), "Input tokens");
  const output = whole(field(form, "output"), "Output tokens");
  const lines: string[] = [];
  lines.push(compare("Input tokens and the context window", input, model.contextWindow));
  if (model.maxInput != null) lines.push(compare("Input tokens and the published maximum input", input, model.maxInput));
  if (model.maxOutput != null) lines.push(compare("Output tokens and the published maximum output", output, model.maxOutput));
  if (model.unifiedWindow) lines.push(compare("Input plus output and the unified window", input + output, model.contextWindow));
  return `${rows([
    ["Model", escapeHtml(model.name)],
    ["Context window", integer(model.contextWindow)],
    ["Maximum input", model.maxInput == null ? "Not published separately on the page we checked" : integer(model.maxInput)],
    ["Maximum output", model.maxOutput == null ? "Not published on the page we checked" : integer(model.maxOutput)],
  ])}<ul>${lines.map((line) => `<li>${line}</li>`).join("")}</ul><p>${escapeHtml(model.notes)}</p><p class="small"><a href="${escapeHtml(model.contextSourceUrl)}" rel="noopener" target="_blank">Context source</a> · checked ${escapeHtml(model.checkedOn)}.</p>`;
}

function compare(label: string, value: number, limit: number): string {
  const over = value > limit;
  return `${escapeHtml(label)}: ${integer(value)} ${over ? "is over" : "is within"} ${integer(limit)}.`;
}

function promptReport(form: HTMLFormElement): string {
  const model = selected(form);
  const counts = countText(field(form, "text"));
  const low = Math.min(counts.estimateCharsOver4, counts.estimateClaude);
  const high = Math.max(counts.estimateCharsOver4, counts.estimateClaude);
  let fit: string;
  if (counts.characters === 0) fit = "Paste a prompt to estimate it.";
  else if (high < model.contextWindow) fit = "Both estimates are under the published context window, so this text is likely to fit. Output you still want, and any system text you did not paste, also need room.";
  else if (low > model.contextWindow) fit = "Both estimates are over the published context window, so this text does not fit that window.";
  else fit = "The two estimates fall on different sides of the window. Check with the provider's tokenizer before you rely on either number.";
  return `${tokenReport(field(form, "text"))}${rows([
    ["Model window", `${escapeHtml(model.name)} · ${integer(model.contextWindow)} tokens`],
    ["Fit", escapeHtml(fit)],
  ])}<p class="small">The lower estimate in this pair is ${integer(low)} and the higher is ${integer(high)}.</p>`;
}

function tokenReport(text: string): string {
  const counts = countText(text);
  return `${rows([
    ["Characters", integer(counts.characters)],
    ["Characters without spaces", integer(counts.charactersNoSpaces)],
    ["UTF-8 bytes", integer(counts.utf8Bytes)],
    ["Words", integer(counts.words)],
    ["Estimate, characters / 4", `${integer(counts.estimateCharsOver4)} tokens`],
    ["Estimate, characters / 2.5", `${integer(counts.estimateClaude)} tokens`],
  ])}<p>Characters divided by 4 is a rough estimate used on this site. It is not a provider tokenizer.</p><p>Characters divided by ${claudeCharsPerToken} is a second labelled estimate used on this site. It is not a provider tokenizer, and Anthropic's models overview does not publish that ratio. Anthropic's token counting page says Claude 4.7 and later models use a newer tokenizer, and that the same text produces approximately 30 percent more tokens than on earlier models. The glossary says that on those earlier models a token represents approximately 3.5 English characters. For an exact Claude count, use token counting with the model you plan to use. <a href="${claudeHeuristicSource}" rel="noopener" target="_blank">Token counting</a> · <a href="${claudeGlossarySource}" rel="noopener" target="_blank">Glossary</a>.</p>`;
}

function bindSort(root: HTMLElement): void {
  const table = root.querySelector("table");
  if (!table) return;
  let current = "";
  let direction = 1;
  table.querySelectorAll<HTMLButtonElement>("[data-sort]").forEach((button) => {
    button.addEventListener("click", () => {
      const key = button.dataset.sort ?? "";
      direction = current === key ? -direction : 1;
      current = key;
      const body = table.querySelector("tbody");
      if (!body) return;
      const rows = [...body.querySelectorAll("tr")];
      rows.sort((a, b) => (Number(a.dataset[key] ?? 0) - Number(b.dataset[key] ?? 0)) * direction);
      for (const row of rows) body.append(row);
    });
  });
}
