import { Logger } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { JoinNotifier } from '../../application/ports/join-notifier.port';
import { CallbackRequest } from '../../domain/entities/callback-request.entity';
import { Env } from '../config/env';

const LANGUAGE: Record<string, string> = { ar: 'Arabic', en: 'English', fr: 'French' };
/** The API runs as a short-lived function: give up on the email rather than keep the family waiting. */
const SEND_TIMEOUT_MS = 9000;

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** The email itself: plain text plus a simple table, every value escaped. */
export function joinEmail(r: CallbackRequest, dashboardUrl: string) {
  const rows: [string, string][] = [
    ["Patient's name", r.patientName],
    ...(r.condition ? ([['Condition', r.condition]] as [string, string][]) : []),
    ['Phone', r.phone],
    ['Filled in by', r.contactName || '—'],
    ['Language', LANGUAGE[r.locale] ?? r.locale],
    ['Sent', r.createdAt.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'],
  ];
  return {
    subject: `New LADEE join request: ${r.patientName}`,
    text: `A family sent the Join form on the LADEE website.\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nAll requests: ${dashboardUrl}\n`,
    html:
      `<p>A family sent the Join form on the LADEE website.</p><table cellpadding="6" style="border-collapse:collapse">` +
      rows.map(([k, v]) => `<tr><td style="color:#5d716c">${escape(k)}</td><td dir="auto"><strong>${escape(v)}</strong></td></tr>`).join('') +
      `</table><p><a href="${escape(dashboardUrl)}">Open Join requests in the dashboard</a></p>`,
  };
}

/** Sends each new Join request by email through any SMTP account (Zoho, Gmail…). Does nothing when not set up. */
export class SmtpJoinNotifier implements JoinNotifier {
  private readonly log = new Logger('JoinEmail');
  private readonly transport;
  private readonly dashboardUrl: string;

  constructor(private readonly env: Env) {
    const ready = env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.JOIN_NOTIFY_TO.length;
    this.transport = ready
      ? nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_PORT === 465,
          auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
          connectionTimeout: SEND_TIMEOUT_MS,
          greetingTimeout: SEND_TIMEOUT_MS,
          socketTimeout: SEND_TIMEOUT_MS,
        })
      : null;
    this.dashboardUrl = `${env.WEB_ORIGIN[0]}/admin/registry`;
  }

  async newRequest(r: CallbackRequest): Promise<void> {
    if (!this.transport) return;
    try {
      await this.transport.sendMail({ from: this.env.SMTP_FROM || this.env.SMTP_USER, to: this.env.JOIN_NOTIFY_TO, ...joinEmail(r, this.dashboardUrl) });
    } catch (e) {
      // The request is saved and shows in the dashboard; only the email is missing.
      this.log.error(`Join request email not sent: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
