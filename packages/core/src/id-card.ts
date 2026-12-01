import { PIKA } from "./icons";
import { qrPath } from "./qr";

export type IdCardSchool = { name: string; logoUrl: string | null; brandColor: string };
export type IdCardData = { name: string; section: string | null; rollNo: number | string | null; admissionNo: string; bloodGroup: string | null; phone: string | null; photoUrl: string | null };

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function rgb(hex: string) {
  const h = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "349dff";
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
const rgba = (hex: string, a: number) => `rgba(${rgb(hex).join(",")},${a})`;
const lift = (hex: string, t: number) => `rgb(${rgb(hex).map((v) => Math.round(v + (255 - v) * t)).join(",")})`;

const INK = "#18181b";
const LINE = "rgba(24,24,27,.12)";

export const ID_CARD_LIGHT_CSS = `.idl{position:relative;width:85.6mm;height:54mm;overflow:hidden;border-radius:3.5mm;background:#fff;color:${INK};border:.25mm solid ${LINE};font-family:var(--font-sans,"Matter",system-ui,sans-serif);-webkit-print-color-adjust:exact;print-color-adjust:exact;break-inside:avoid;display:grid;grid-template-columns:24mm 1fr 19mm;grid-template-rows:7mm 1fr;column-gap:4mm;row-gap:4mm;padding:4.5mm 4.5mm 5.5mm}
.idl *{box-sizing:border-box;margin:0}
.idl .edge{position:absolute;left:0;right:0;bottom:0;height:1.2mm}
.idl .top{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:3mm}
.idl .lock{display:flex;align-items:center;gap:2mm;min-width:0}
.idl .lock img,.idl .lock i{width:7mm;height:7mm;border-radius:1.75mm;object-fit:contain;flex:none}
.idl .lock i{display:grid;place-items:center;font:600 7pt var(--font-sans);font-style:normal;color:#fff}
.idl .lock b{font-size:6.2pt;font-weight:600;letter-spacing:-.005em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.idl .pill{flex:none;border-radius:99mm;background:#fffdb4;color:#5c5200;font-size:5pt;font-weight:600;letter-spacing:.1em;text-transform:uppercase;padding:1mm 2.4mm}
.idl .photo{align-self:end;width:24mm;height:30mm;border-radius:2.5mm;overflow:hidden;background:#f4f4f5;border:.25mm solid ${LINE}}
.idl .photo img{width:100%;height:100%;object-fit:cover}
.idl .info{align-self:end;min-width:0;height:30mm;display:flex;flex-direction:column}
.idl .name{font-family:var(--font-serif,"Season Mix",Georgia,serif);font-weight:500;font-size:14pt;line-height:1.08;letter-spacing:-.015em;overflow-wrap:anywhere}
.idl .cls{margin-top:1.4mm;font-size:6.2pt;font-weight:500;color:#52525b}
.idl dl{margin-top:auto;border-top:.25mm solid ${LINE};padding-top:2mm;display:grid;gap:1.2mm}
.idl dl div{display:flex;align-items:center;gap:1.6mm;font-size:5.6pt;line-height:1}
.idl dl svg{width:2.6mm;height:2.6mm;flex:none;color:#6b6b73}
.idl dt{width:11mm;flex:none;color:#6b6b73;font-weight:400}
.idl dd{font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.idl .qr{align-self:end;display:flex;flex-direction:column;align-items:center;gap:1.6mm}
.idl .qr span{display:block;padding:1.2mm;border:.25mm solid ${LINE};border-radius:2.5mm;background:#fff}
.idl .qr svg{width:16.6mm;height:16.6mm;display:block}
.idl .qr small{font-size:5pt;font-weight:500;color:#52525b;font-variant-numeric:tabular-nums}`;

const glyph = (name: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIKA[name] ?? ""}</svg>`;

export function idCardLightHtml(school: IdCardSchool, c: IdCardData) {
  const { size, d } = qrPath(c.admissionNo);
  const b = esc(school.brandColor);
  const fact = (icon: string, k: string, v: unknown) => `<div>${glyph(icon)}<dt>${k}</dt><dd>${esc(v || "-")}</dd></div>`;
  return `<article class="idl" aria-label="${esc(c.name)} student ID">
<i class="edge" style="background:${b}"></i>
<div class="top"><div class="lock">${school.logoUrl ? `<img src="${esc(school.logoUrl)}" alt="">` : `<i style="background:${b}">${esc(school.name.slice(0, 1))}</i>`}<b>${esc(school.name)}</b></div><span class="pill">Student ID</span></div>
<div class="photo">${c.photoUrl ? `<img src="${esc(c.photoUrl)}" alt="">` : ""}</div>
<div class="info"><p class="name">${esc(c.name)}</p><p class="cls">${esc(c.section ?? "No section")} · Roll ${esc(c.rollNo ?? "-")}</p><dl>${fact("idcard", "Admission", c.admissionNo)}${fact("heart", "Blood", c.bloodGroup)}${fact("phone", "Guardian", c.phone)}</dl></div>
<div class="qr"><span><svg viewBox="-2 -2 ${size + 4} ${size + 4}" shape-rendering="crispEdges" role="img" aria-label="QR code for admission no. ${esc(c.admissionNo)}"><rect x="-2" y="-2" width="${size + 4}" height="${size + 4}" fill="#fff"/><path d="${d}" fill="#000"/></svg></span><small>${esc(c.admissionNo)}</small></div>
</article>`;
}
