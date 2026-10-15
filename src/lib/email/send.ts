import sgMail from "@sendgrid/mail";

export interface OutgoingEmail {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  category?: string;
}

export interface SendResult {
  sent: boolean;
  dryRun: boolean;
  to: string[];
  subject: string;
  error?: string;
}

const API_KEY = process.env.SENDGRID_API_KEY;
const FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL ?? "no-reply@adsmove.be";
const FROM_NAME = process.env.SENDGRID_FROM_NAME ?? "Ads Auto";

if (API_KEY) sgMail.setApiKey(API_KEY);

export const emailEnabled = Boolean(API_KEY);

/**
 * Envoie un e-mail via SendGrid.
 * Sans SENDGRID_API_KEY, rien n'est envoyé : l'e-mail est seulement journalisé (mode test).
 */
export async function sendEmail(mail: OutgoingEmail): Promise<SendResult> {
  const to = Array.isArray(mail.to) ? mail.to : [mail.to];
  if (!API_KEY) {
    console.info(`[email:dry-run] ${mail.subject} → ${to.join(", ")}`);
    return { sent: false, dryRun: true, to, subject: mail.subject };
  }
  try {
    await sgMail.send({
      to,
      from: { email: FROM_EMAIL, name: FROM_NAME },
      replyTo: mail.replyTo,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      categories: mail.category ? [mail.category] : undefined,
    });
    return { sent: true, dryRun: false, to, subject: mail.subject };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[email:error] ${mail.subject} → ${to.join(", ")}: ${message}`);
    return { sent: false, dryRun: false, to, subject: mail.subject, error: message };
  }
}
