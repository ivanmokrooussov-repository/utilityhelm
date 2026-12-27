import { escapeHtml } from "../lib/format";

export function formOf(root: ParentNode): HTMLFormElement {
  const form = root.querySelector<HTMLFormElement>("[data-form]");
  if (!form) throw new Error("This tool is missing its form.");
  return form;
}

export function outOf(root: ParentNode): HTMLElement {
  const out = root.querySelector<HTMLElement>("[data-out]");
  if (!out) throw new Error("This tool is missing its result area.");
  return out;
}

export function field(form: HTMLFormElement, name: string): string {
  const value = new FormData(form).get(name);
  return typeof value === "string" ? value : "";
}

export function checked(form: HTMLFormElement, name: string): boolean {
  const item = form.elements.namedItem(name);
  return item instanceof HTMLInputElement && item.checked;
}

export function messageOf(error: unknown): string {
  if (error instanceof Error && error.name === "TimeoutError") return "The service took too long to answer.";
  if (error instanceof Error && /failed to fetch/i.test(error.message)) return "The browser could not reach the service.";
  if (error instanceof Error && error.message) return error.message;
  return "The request failed.";
}

export async function renderResult(out: HTMLElement, button: HTMLButtonElement | null, task: () => Promise<string> | string): Promise<void> {
  if (button) button.disabled = true;
  out.textContent = "Working…";
  try {
    out.innerHTML = await task();
  } catch (error) {
    out.innerHTML = `<p class="err">${escapeHtml(messageOf(error))}</p>`;
  } finally {
    if (button) button.disabled = false;
  }
}

export function bindCopyLink(): void {
  document.addEventListener("click", async (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("button[data-copy-link]");
    if (!button) return;
    const original = button.textContent ?? "Copy link to this tool";
    try {
      await navigator.clipboard.writeText(window.location.href);
      button.textContent = "Link copied";
    } catch {
      button.textContent = "Copy failed";
    }
    setTimeout(() => {
      button.textContent = original;
    }, 1200);
  });
}

export function bindCopy(root: HTMLElement): void {
  root.addEventListener("click", async (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLButtonElement>("button[data-copy]");
    if (!button || !root.contains(button)) return;
    const selector = button.getAttribute("data-copy");
    const node = selector ? root.querySelector(selector) : button.previousElementSibling;
    const text = node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement ? node.value : node?.textContent ?? "";
    const original = button.textContent ?? "Copy";
    try {
      await navigator.clipboard.writeText(text.trim());
      button.textContent = "Copied";
    } catch {
      button.textContent = "Copy failed";
    }
    setTimeout(() => {
      button.textContent = original;
    }, 1200);
  });
}

export function rows(pairs: [string, string][]): string {
  return `<table class="facts-table"><tbody>${pairs
    .map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${value}</td></tr>`)
    .join("")}</tbody></table>`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  if (!blob) throw new Error("This browser could not encode that image.");
  return blob;
}
