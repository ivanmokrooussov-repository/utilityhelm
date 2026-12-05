import { escapeHtml } from "../../lib/format";
import { canvasBlob, field, formOf, outOf, renderResult } from "../ui";

const FAVICON_SIZES = [16, 32, 48, 180, 192, 512];

export function mount(root: HTMLElement): void {
  const slug = root.dataset.tool;
  const form = formOf(root);
  const out = outOf(root);
  if (slug === "social-image") drawSocial(form);
  form.addEventListener("input", () => {
    if (slug === "social-image") drawSocial(form);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.submitter instanceof HTMLButtonElement ? event.submitter : form.querySelector("button");
    void renderResult(out, button, async () => {
      if (slug === "qr-code") return drawQr(form);
      if (slug === "image-compressor") return compress(form);
      if (slug === "favicon-generator") return favicons(form);
      if (slug === "social-image") return exportSocial(form);
      return "";
    });
  });
}

async function drawQr(form: HTMLFormElement): Promise<string> {
  const text = field(form, "text");
  if (!text.trim()) throw new Error("Enter the text the code should contain.");
  const canvas = form.querySelector<HTMLCanvasElement>("[data-canvas]");
  if (!canvas) throw new Error("The canvas is missing.");
  const mod = await import("qrcode");
  const qr = (mod.default ?? mod) as {
    toCanvas: (canvas: HTMLCanvasElement, text: string, options: Record<string, unknown>) => Promise<void>;
  };
  await qr.toCanvas(canvas, text, {
    errorCorrectionLevel: field(form, "ecc") || "M",
    margin: 2,
    width: 320,
    color: { dark: "#0b1f33", light: "#ffffff" },
  });
  canvas.hidden = false;
  const blob = await canvasBlob(canvas, "image/png");
  const url = URL.createObjectURL(blob);
  return `<p>The code encodes the text in the box. Error correction ${escapeHtml(field(form, "ecc") || "M")}.</p><p><a class="btn" href="${url}" download="qrcode.png">Download PNG</a></p>`;
}

async function compress(form: HTMLFormElement): Promise<string> {
  const file = form.querySelector<HTMLInputElement>('input[name="file"]')?.files?.[0];
  if (!file) throw new Error("Choose an image.");
  const edge = Number(field(form, "edge"));
  if (!Number.isFinite(edge) || edge < 16 || edge > 4096) throw new Error("Use a longest side from 16 to 4096.");
  const quality = Number(field(form, "quality"));
  const format = field(form, "format") || "image/webp";
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This browser could not read that image.");
  }
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = form.querySelector<HTMLCanvasElement>("[data-canvas]");
  if (!canvas) throw new Error("The canvas is missing.");
  canvas.width = width;
  canvas.height = height;
  canvas.hidden = false;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser could not draw the image.");
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await canvasBlob(canvas, format, format === "image/png" ? undefined : quality);
  const url = URL.createObjectURL(blob);
  const delta = file.size - blob.size;
  const change = delta >= 0
    ? `${delta.toLocaleString("en-US")} bytes smaller`
    : `${Math.abs(delta).toLocaleString("en-US")} bytes larger`;
  return `<p>Original ${file.size.toLocaleString("en-US")} bytes, ${escapeHtml(file.type || "unknown type")}. Result ${blob.size.toLocaleString("en-US")} bytes, ${change}, ${width}×${height}.</p>
    <p>${format === "image/png" ? "PNG is lossless, so the quality number was not used." : `Quality ${quality} was used.`}</p>
    <p><a class="btn" href="${url}" download="resized.${format.split("/")[1] || "img"}">Download</a></p>`;
}

async function favicons(form: HTMLFormElement): Promise<string> {
  const letters = field(form, "letters").trim().slice(0, 2);
  const file = form.querySelector<HTMLInputElement>('input[name="file"]')?.files?.[0];
  const bg = field(form, "bg") || "#0b1f33";
  const fg = field(form, "fg") || "#5eead4";
  if (!letters && !file) throw new Error("Type one or two letters, or choose an image.");
  let bitmap: ImageBitmap | null = null;
  if (file) {
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      throw new Error("This browser could not read that image.");
    }
  }
  const host = form.querySelector<HTMLElement>("[data-icons]");
  if (!host) throw new Error("The preview area is missing.");
  host.replaceChildren();
  for (const size of FAVICON_SIZES) {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not draw the icon.");
    if (bitmap) {
      context.drawImage(bitmap, 0, 0, size, size);
    } else {
      drawLetter(context, size, letters, bg, fg);
    }
    const blob = await canvasBlob(canvas, "image/png");
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `favicon-${size}.png`;
    link.className = "btn secondary";
    link.textContent = `${size}px`;
    link.style.margin = "0.3rem";
    const image = document.createElement("img");
    image.src = url;
    image.alt = `${size} pixel icon`;
    image.width = Math.min(size, 64);
    image.height = Math.min(size, 64);
    host.append(image, link);
  }
  bitmap?.close();
  if (!file && letters) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="${bg}"/><text x="16" y="21" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="${fg}">${escapeXml(letters)}</text></svg>`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    link.download = "favicon.svg";
    link.className = "btn";
    link.textContent = "SVG";
    link.style.margin = "0.3rem";
    host.append(link);
  }
  return `<p>Icons are ready above. Letter marks are drawn at each size. An uploaded image is scaled into each size. Nothing was uploaded.</p>`;
}

function drawLetter(context: CanvasRenderingContext2D, size: number, letters: string, bg: string, fg: string): void {
  context.clearRect(0, 0, size, size);
  context.fillStyle = bg;
  roundRect(context, 0, 0, size, size, size * 0.22);
  context.fill();
  context.fillStyle = fg;
  context.font = `700 ${Math.round(size * 0.46)}px sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(letters, size / 2, size / 2 + size * 0.02);
}

function drawSocial(form: HTMLFormElement): void {
  const canvas = form.querySelector<HTMLCanvasElement>("[data-canvas]");
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return;
  const bg = field(form, "bg") || "#000000";
  const accent = field(form, "accent") || "#ff962e";
  const title = field(form, "title").trim();
  const subtitle = field(form, "subtitle").trim();
  const mark = form.querySelector<HTMLInputElement>('input[name="mark"]')?.checked ?? false;
  context.fillStyle = bg;
  context.fillRect(0, 0, 1200, 630);
  context.fillStyle = accent;
  context.fillRect(0, 610, 1200, 20);
  context.fillStyle = "#ffffff";
  context.font = "700 72px sans-serif";
  if (title) wrapText(context, title, 80, 220, 1040, 84);
  context.fillStyle = accent;
  context.font = "600 32px sans-serif";
  if (subtitle) wrapText(context, subtitle, 80, 430, 1040, 42);
  if (mark) {
    context.fillStyle = "#ffffff";
    context.font = "700 28px sans-serif";
    context.fillText("UtilityHelm", 80, 560);
  }
}

async function exportSocial(form: HTMLFormElement): Promise<string> {
  drawSocial(form);
  const canvas = form.querySelector<HTMLCanvasElement>("[data-canvas]");
  if (!canvas) throw new Error("The canvas is missing.");
  if (!field(form, "title").trim()) throw new Error("Enter a title.");
  const blob = await canvasBlob(canvas, "image/png");
  const url = URL.createObjectURL(blob);
  return `<p>1200×630 PNG, drawn in this browser.</p><p><a class="btn" href="${url}" download="social-preview.png">Download PNG</a></p>`;
}

function wrapText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): void {
  const words = text.split(/\s+/);
  let line = "";
  let cursor = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > maxWidth && line) {
      context.fillText(line, x, cursor);
      line = word;
      cursor += lineHeight;
    } else {
      line = next;
    }
  }
  if (line) context.fillText(line, x, cursor);
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
