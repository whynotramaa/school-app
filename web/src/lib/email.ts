import { Resend } from "resend";

export type Email = { to: string; subject: string; html: string };

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const from = process.env.EMAIL_FROM ?? "Campus <onboarding@resend.dev>";

export async function sendEmail(email: Email) {
  if (!resend) {
    if (process.env.NODE_ENV === "production") throw new Error("RESEND_API_KEY is not set");
    console.info(`[email] to=${email.to} subject="${email.subject}"\n${email.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}`);
    return;
  }
  const { error } = await resend.emails.send({ from, ...email });
  if (error) throw new Error(`Resend failed: ${error.message}`);
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function emailLayout(title: string, body: string, cta?: { label: string; href: string }) {
  const button = cta
    ? `<a href="${cta.href}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;font-weight:500;padding:12px 20px;border-radius:999px">${escape(cta.label)}</a>`
    : "";
  return `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;color:#131316">
<div style="width:32px;height:32px;border-radius:10px;background:#fffdb4;color:#18181b;font:600 20px/32px Georgia,serif;text-align:center">C</div>
<h1 style="font-size:22px;line-height:28px;margin:24px 0 8px">${escape(title)}</h1>
<div style="font-size:15px;line-height:22px;color:#545459">${body}</div>
<div style="margin-top:24px">${button}</div>
</div>`;
}

export { escape as escapeHtml };
