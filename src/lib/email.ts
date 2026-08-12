import nodemailer from 'nodemailer';

const KINSCO_EMAIL = 'kinsco.connect@gmail.com';

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: KINSCO_EMAIL, pass: process.env.GMAIL_APP_PASSWORD },
    });
  }
  return transporter;
}

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

// Never throws — a broken mail send must never fail the order or status update that
// triggered it. Returns whether the send succeeded so callers where the email IS the
// point (e.g. feedback) can still surface the failure to the user.
export async function sendEmail({ to, subject, text, replyTo }: SendEmailInput): Promise<boolean> {
  try {
    await getTransporter().sendMail({ from: `Kinsco <${KINSCO_EMAIL}>`, to, subject, text, replyTo });
    return true;
  } catch (err) {
    console.error('Failed to send email', { to, subject, err });
    return false;
  }
}

export { KINSCO_EMAIL };
