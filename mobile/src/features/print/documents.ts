import { ID_CARD_LIGHT_CSS, idCardLightHtml } from "@campus/core/id-card";
import * as Print from "expo-print";
import { formatAd, formatBs } from "@campus/core/bs";
import { certificateParagraphs, KINDS } from "@campus/core/certificates";
import { CAS_RATINGS, REPORT_TITLES } from "@campus/core/exams";
import { formatMark } from "@campus/core/grading";
import { amountInWords, METHOD_LABEL, MONTH_OPTIONS } from "@campus/core/fees";
import { formatPaisa } from "@campus/core/money";
import { qrPath } from "@campus/core/qr";
import type { Output } from "~/lib/rpc";
import { toast } from "~/ui";

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const qr = (value: string, size: string) => {
  const { size: n, d } = qrPath(value);
  return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" style="width:${size};height:${size}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
};

const page = (css: string, body: string) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}body{font-family:-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif;color:#000}.serif{font-family:Georgia,"Times New Roman",serif}.num{font-variant-numeric:tabular-nums}${css}</style></head><body>${body}</body></html>`;

export async function printHtml(html: string) {
  try {
    await Print.printAsync({ html });
  } catch {
    toast.error("Couldn't open the printer. Try again.");
  }
}

export function receiptHtml({ school, payment, invoice, student, lines, balance, receivedBy }: Output<"fees.receipt">) {
  const fact = (label: string, value: string) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
  const row = (label: string, value: string, cls = "") => `<tr class="${cls}"><td>${label}</td><td class="r num">${esc(value)}</td></tr>`;
  return page(
    `@page{size:A5;margin:12mm}header{display:flex;gap:16px;align-items:flex-start;border-bottom:1px solid #ddd;padding-bottom:16px}header img{width:56px;height:56px;object-fit:contain}h1{font-size:20px}.muted{color:#555;font-size:12px;margin-top:4px}.tag{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#777}.no{font-size:22px;margin-top:4px}dl{display:grid;grid-template-columns:1fr 1fr;gap:12px 24px;padding:16px 0;border-bottom:1px solid #ddd}dt{font-size:11px;color:#777}dd{font-size:13px;margin-top:2px}table{width:100%;border-collapse:collapse;margin-top:12px;font-size:13px}th{font-size:11px;color:#777;text-align:left;font-weight:500;padding:8px 0}td{padding:7px 0;border-top:1px solid #eee}.r{text-align:right}.strong td{font-weight:600}.void{border:1px solid #c00;color:#c00;padding:8px 12px;border-radius:8px;margin-bottom:16px}footer{display:flex;justify-content:space-between;align-items:flex-end;margin-top:48px;font-size:12px;color:#555}.sign{border-top:1px solid #999;padding-top:6px}`,
    `${payment.voided ? `<p class="void">Void. ${esc(payment.voidReason)}</p>` : ""}
    <header>${school.logoUrl ? `<img src="${esc(school.logoUrl)}">` : ""}<div style="flex:1"><h1 class="serif">${esc(school.name)}</h1>${school.address ? `<p class="muted">${esc(school.address)}</p>` : ""}<p class="muted">${esc([school.phone, school.email, school.panNo && `PAN ${school.panNo}`].filter(Boolean).join(" · "))}</p></div>
    <div style="text-align:right"><p class="tag">Fee receipt</p><p class="no num serif">No. ${esc(payment.receiptNo)}</p><p class="muted">${esc(formatBs(payment.receivedOn))}</p><p class="muted">${esc(formatAd(payment.receivedOn))} AD</p></div></header>
    <dl>${fact("Received from", student.name)}${fact("Admission no.", student.admissionNo)}${fact("Class", student.className ?? "-")}${fact("Invoice", `${invoice.number}, ${MONTH_OPTIONS[invoice.bsMonth - 1].label} ${invoice.bsYear}`)}${fact("Method", `${METHOD_LABEL[payment.method]}${payment.reference ? `, ${payment.reference}` : ""}`)}</dl>
    <table><thead><tr><th>Particulars</th><th class="r">Amount</th></tr></thead><tbody>
    ${lines.map((l) => row(`${esc(l.label)}${l.discount ? ` <span style="color:#777">(discount ${esc(formatPaisa(l.discount))})</span>` : ""}`, formatPaisa(l.amount - l.discount))).join("")}
    ${row("Invoice total", formatPaisa(invoice.total))}${row("Amount received", formatPaisa(payment.amount), "strong")}${row("Balance after this receipt", formatPaisa(balance))}
    </tbody></table>
    <p style="margin-top:16px;font-size:13px">${esc(amountInWords(payment.amount))}</p>
    <footer><span>Received by ${esc(receivedBy ?? "the accounts office")}</span><span class="sign">Authorised signature</span></footer>`,
  );
}

export function certificateHtml(c: Output<"certificates.detail">) {
  const kind = KINDS[c.kind];
  const b = c.body;
  const paragraphs = certificateParagraphs(c.kind, b);
  const cell = "border:1px solid #777;padding:5px 8px";
  const marks =
    c.kind === "marksheet"
      ? `<dl class="facts">${[["Name", b.studentName], ["Class", b.grade], ["Admission no.", b.admissionNo], ["Exam", b.examName], ...(b.dobBs ? [["Date of birth", `${b.dobBs} BS`]] : [])].map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <table style="width:100%;border-collapse:collapse;margin-top:20px;font-size:13px"><thead><tr style="background:#f2f2f2">${["Subject", "Theory", "Practical", "Total", "Full", "Grade", "GPA"].map((h, i) => `<th style="${cell};text-align:${i ? "right" : "left"}">${h}</th>`).join("")}</tr></thead><tbody>
      ${c.subjects.map((s) => `<tr><td style="${cell}">${esc(s.name)}</td>${[s.theory, s.practical, s.total, s.full, s.letter, s.gpa].map((v) => `<td style="${cell};text-align:right">${esc(v)}</td>`).join("")}</tr>`).join("")}
      </tbody></table><p style="margin-top:16px;font-size:13px">${esc(paragraphs[0])}</p>`
      : paragraphs.map((p) => `<p>${esc(p)}</p>`).join("");
  return page(
    `@page{size:A4;margin:18mm}body{font-size:15px;line-height:1.75}.sheet{position:relative;min-height:257mm;display:flex;flex-direction:column}header{display:flex;align-items:center;gap:20px;border-bottom:2px solid #000;padding-bottom:16px}header img,.pad{width:80px;height:80px;object-fit:contain}h1{font-size:28px;font-weight:600}.meta{display:flex;justify-content:space-between;font-size:13px;margin-top:24px}h2{text-align:center;font-size:22px;font-weight:600;text-transform:uppercase;letter-spacing:.2em;text-decoration:underline;text-underline-offset:8px;margin-top:32px}.body{flex:1;margin-top:40px;text-align:justify}.body p+p{margin-top:16px}.facts{display:grid;grid-template-columns:1fr 1fr;gap:4px 32px;font-size:13px}.facts div{display:flex;gap:8px}.facts dt{width:120px;font-weight:600}footer{display:flex;justify-content:space-between;align-items:flex-end;margin-top:48px}.link{font-size:10px;line-height:1.4;max-width:170px;word-break:break-all}.sig{width:220px;text-align:center}.sig img{height:64px;object-fit:contain}.sig div{border-top:1px solid #000;padding-top:4px;font-size:13px}.revoked{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:96px;font-weight:700;letter-spacing:.1em;color:rgba(220,38,38,.2);transform:rotate(-30deg)}`,
    `<div class="sheet">${c.revoked ? `<div class="revoked">REVOKED</div>` : ""}
    <header>${c.school.logoUrl ? `<img src="${esc(c.school.logoUrl)}">` : `<div class="pad"></div>`}<div style="flex:1;text-align:center"><h1 class="serif">${esc(c.school.name)}</h1><p style="font-size:13px">${esc(c.school.address)}</p><p style="font-size:11px">${esc(c.school.contact)}</p></div><div class="pad"></div></header>
    <div class="meta"><span>No. <strong>${esc(c.serial)}</strong></span><span>Date: <strong>${esc(formatBs(c.issued))} BS</strong> (${esc(formatAd(c.issued))})</span></div>
    <h2 class="serif">${esc(kind.title)}</h2>
    <div class="body">${marks}</div>
    <footer><div style="display:flex;align-items:flex-end;gap:12px">${qr(c.link, "112px")}<p class="link">Verify at<br>${esc(c.link)}</p></div><div class="sig">${c.school.signatureUrl ? `<img src="${esc(c.school.signatureUrl)}">` : ""}<div>Principal</div></div></footer></div>`,
  );
}

export function idCardsHtml({ school, cards }: Output<"certificates.idCards">) {
  return page(
    `@page{size:A4;margin:8mm}.grid{display:grid;grid-template-columns:repeat(2,85.6mm);grid-auto-rows:54mm;gap:3mm;justify-content:center}${ID_CARD_LIGHT_CSS}`,
    `<div class="grid">${cards.map((c) => idCardLightHtml(school, c)).join("")}</div>`,
  );
}

export function reportCardsHtml(cards: Output<"exams.reportCards">["cards"]) {
  const td = (v: unknown, align = "left", bold = false) => `<td style="text-align:${align}${bold ? ";font-weight:600" : ""}">${esc(v)}</td>`;
  const th = (v: string, align = "left") => `<th style="text-align:${align}">${v}</th>`;
  const card = (d: (typeof cards)[number]) => {
    const { school, student, subjects, overall, kind } = d;
    const plusTwo = kind === "plus_two";
    const graded = plusTwo || kind === "secondary";
    const head = graded
      ? `${plusTwo ? th("Code") : ""}${th("Subject")}${th("CH", "right")}${th("Theory", "right")}${th(plusTwo ? "Internal" : "Practical", "right")}${th("Total", "right")}${th("Grade", "center")}${th("GPA", "right")}`
      : `${th("Subject")}${th("Full marks", "right")}${th("Obtained", "right")}${th("Grade", "center")}${th("Remark")}`;
    const rows = subjects
      .map(({ name, code, creditHours, result: r }) => {
        const abs = r.absent ? "ABS" : null;
        return graded
          ? `<tr>${plusTwo ? td(code ?? "") : ""}${td(name)}${td(creditHours ?? "", "right")}${td(abs ?? (r.theoryFull ? `${formatMark(r.theory)}/${r.theoryFull}` : ""), "right")}${td(abs ?? (r.practicalFull ? `${formatMark(r.practical)}/${r.practicalFull}` : ""), "right")}${td(r.complete && !r.absent ? formatMark(r.total) : "", "right")}${td(r.letter, "center", true)}${td(r.gpa?.toFixed(2) ?? "", "right")}</tr>`
          : `<tr>${td(name)}${td(r.full, "right")}${td(abs ?? (r.complete ? formatMark(r.total) : ""), "right")}${td(r.letter, "center", true)}${td(r.remark)}</tr>`;
      })
      .join("");
    const fact = (k: string, v: unknown) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;
    return `<article>
      <header>${school.logoUrl ? `<img src="${esc(school.logoUrl)}">` : ""}<div style="flex:1;text-align:center"><h1 class="serif">${esc(school.name)}</h1><p style="font-size:11px">${esc([school.address, school.phone, school.email].filter(Boolean).join(" · "))}</p></div>${school.logoUrl ? `<div class="pad"></div>` : ""}</header>
      <div style="text-align:center;margin-top:20px"><h2>${esc(REPORT_TITLES[kind])}</h2><p>${esc(d.examName)}${d.termName ? ` · ${esc(d.termName)}` : ""} · BS ${d.yearBs}</p></div>
      <dl>${fact("Name", student.name)}${fact("Class", d.sectionLabel)}${fact(plusTwo ? "Symbol no." : "Admission no.", student.admissionNo)}${fact("Roll no.", student.rollNo ?? "")}${student.dob ? fact("Date of birth", formatBs(student.dob)) : ""}</dl>
      <table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>
      <div class="sum"><p><b>GPA</b> ${esc(overall.gpa?.toFixed(2) ?? "Pending")}</p><p><b>Grade</b> ${esc(overall.letter || "Pending")}</p><p><b>Percent</b> ${overall.complete ? `${overall.percent}%` : "Pending"}</p><p><b>Rank</b> ${esc(d.rank ?? "Not ranked")}</p></div>
      ${overall.ng ? `<p style="margin-top:8px">Not graded in ${esc(subjects.filter((s) => s.result.ng).map((s) => s.name).join(", "))}. Each theory and practical component needs at least 35 percent.</p>` : ""}
      ${d.attendance ? `<p style="margin-top:8px"><b>Attendance</b> ${d.attendance.present} of ${d.attendance.total} days</p>` : ""}
      ${d.cas.length ? `<h3>Continuous assessment</h3><table><thead><tr>${th("Subject")}${th("Indicator")}${th("Level")}</tr></thead><tbody>${d.cas.map((c) => `<tr>${td(c.subject)}${td(c.indicator)}${td(CAS_RATINGS[c.rating])}</tr>`).join("")}</tbody></table>` : ""}
      <div style="margin-top:20px"><p><b>Remarks</b></p><p>${esc(overall.remark)}</p><div style="margin-top:24px;height:1px;background:#999"></div></div>
      <footer><div class="line">Class teacher</div><div style="width:190px;text-align:center">${school.signatureUrl ? `<img src="${esc(school.signatureUrl)}" style="height:48px;object-fit:contain">` : ""}<div class="line" style="width:auto">Principal</div></div></footer>
    </article>`;
  };
  return page(
    `@page{size:A4;margin:14mm}body{font-size:13px;line-height:1.6}article{break-after:page}article:last-child{break-after:auto}header{display:flex;align-items:center;gap:20px;border-bottom:2px solid #000;padding-bottom:16px}header img,.pad{width:64px;height:64px;object-fit:contain}h1{font-size:24px;font-weight:600}h2{font-size:17px;font-weight:600;text-transform:uppercase;letter-spacing:.04em}h3{font-size:13px;margin:20px 0 8px}dl{display:grid;grid-template-columns:1fr 1fr;gap:4px 32px;margin-top:20px}dl div{display:flex;gap:8px}dt{width:110px;font-weight:600}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #aaa;padding:5px 8px}th{background:#f2f2f2;font-weight:600}.sum{display:grid;grid-template-columns:repeat(4,1fr);gap:4px 32px;margin-top:16px}footer{display:flex;justify-content:space-between;align-items:flex-end;margin-top:56px}.line{width:190px;border-top:1px solid #000;padding-top:4px;text-align:center}`,
    cards.map(card).join(""),
  );
}
