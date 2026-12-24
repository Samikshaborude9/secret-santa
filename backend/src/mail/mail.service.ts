import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Christmas-themed email shell (cream background, red button). */
export function emailHtml(opts: { title: string; body: string; cta?: { label: string; url: string } }) {
  const btn = opts.cta
    ? `<p style="margin:28px 0"><a href="${esc(opts.cta.url)}" style="background:#B82032;color:#fff;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px;display:inline-block">${esc(opts.cta.label)}</a></p>`
    : '';
  return `<div style="background:#F7F3E9;padding:32px 16px;font-family:Nunito,Arial,sans-serif;color:#182B40">
  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:24px;padding:32px;border:2px solid #E4DAC3">
    <div style="font-size:28px;font-weight:700;color:#B82032">🎅 Secret Santa</div>
    <h1 style="font-size:24px;margin:18px 0 8px">${esc(opts.title)}</h1>
    <div style="font-size:16px;line-height:1.6;color:#566678">${opts.body}</div>${btn}
    <p style="font-size:12px;color:#8a97a5;margin-top:24px">Ho ho ho! Memories made, magic saved.</p>
  </div></div>`;
}
export const escapeHtml = esc;

@Injectable()
export class MailService {
  private log = new Logger('Mail');
  private client = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

  /** Never throws: a failed email must not roll back business actions. */
  async send(to: string | string[], subject: string, html: string): Promise<boolean> {
    if (!this.client) {
      this.log.log(`[dev mail → ${Array.isArray(to) ? to.join(', ') : to}] ${subject}`);
      return true;
    }
    try {
      const { error } = await this.client.emails.send({ from: process.env.MAIL_FROM ?? 'Secret Santa <onboarding@resend.dev>', to, subject, html });
      if (error) throw new Error(error.message);
      return true;
    } catch (e) {
      this.log.warn(`Email failed (${subject}): ${(e as Error).message}`);
      return false;
    }
  }
}
