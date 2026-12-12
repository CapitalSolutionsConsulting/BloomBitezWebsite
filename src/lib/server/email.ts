import { Resend } from 'resend';

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

export interface EmailRow {
  label: string;
  value: string | undefined;
}

/** Renders a simple, readable notification email (HTML + plain text). */
export function renderNotification(title: string, rows: EmailRow[]) {
  const filled = rows.filter((r): r is { label: string; value: string } =>
    Boolean(r.value?.trim()),
  );
  const text = [title, '', ...filled.map((r) => `${r.label}: ${r.value}`)].join('\n');
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#1f1418;background:#fbf7f1;padding:24px">
  <h1 style="font-family:Georgia,serif;font-weight:400;font-size:22px;margin:0 0 16px">${escapeHtml(title)}</h1>
  <table cellpadding="8" style="border-collapse:collapse;background:#fff;border:1px solid #e8d6dc;max-width:640px;width:100%">
  ${filled
    .map(
      (r) =>
        `<tr><th align="left" valign="top" style="border-bottom:1px solid #f5e0e7;width:160px;font-size:13px;color:#6b5a60">${escapeHtml(r.label)}</th><td style="border-bottom:1px solid #f5e0e7;white-space:pre-wrap">${escapeHtml(r.value)}</td></tr>`,
    )
    .join('')}
  </table>
  <p style="font-size:12px;color:#6b5a60;margin-top:16px">Sent from the Bloom Bitez website. Reply to this email to answer the customer directly.</p>
  </body></html>`;
  return { html, text };
}

export async function sendNotification(opts: {
  apiKey: string;
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}) {
  const resend = new Resend(opts.apiKey);
  const { error } = await resend.emails.send({
    from: opts.from,
    to: [opts.to],
    replyTo: opts.replyTo,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
  });
  if (error) throw new Error(`Resend: ${error.name} ${error.message}`);
}
