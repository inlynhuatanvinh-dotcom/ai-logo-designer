import type { LogoElement } from "./schema";

const esc = (v: string) => v.replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&apos;" }[c]!));
const safeColor = (v: string | null, fallback: string) => v && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback;
export function renderElement(o: LogoElement, interactive = false) {
  const id = interactive ? ` data-element-id="${esc(o.id)}"` : "";
  const fill = safeColor(o.fill, "none"), stroke = safeColor(o.stroke, "#202020");
  if (o.type === "text") return `<text${id} x="${o.x}" y="${o.y}" fill="${fill}" font-family="${esc(o.fontFamily || "Arial")}" font-size="${o.fontSize || 32}" font-weight="${esc(o.fontWeight || "600")}" letter-spacing="${o.letterSpacing || 0}" text-anchor="${o.anchor || "middle"}">${esc(o.text || "")}</text>`;
  if (o.type === "path") return `<path${id} d="${esc(o.d || "")}" fill="${fill}" stroke="${stroke}" stroke-width="${o.strokeWidth || 0}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (o.type === "circle") return `<circle${id} cx="${o.x}" cy="${o.y}" r="${o.radius || 20}" fill="${fill}" stroke="${stroke}" stroke-width="${o.strokeWidth || 0}"/>`;
  if (o.type === "rect") return `<rect${id} x="${o.x}" y="${o.y}" width="${o.width || 40}" height="${o.height || 40}" rx="${o.radius || 0}" fill="${fill}" stroke="${stroke}" stroke-width="${o.strokeWidth || 0}"/>`;
  return `<line${id} x1="${o.x}" y1="${o.y}" x2="${o.x2 || o.x + 20}" y2="${o.y2 || o.y}" stroke="${stroke}" stroke-width="${o.strokeWidth || 2}"/>`;
}
export function makeSvg(elements: LogoElement[], background?: string) {
  const bg = background ? `<rect width="600" height="600" fill="${safeColor(background, "#ffffff")}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">${bg}${elements.map(e=>renderElement(e)).join("")}</svg>`;
}
