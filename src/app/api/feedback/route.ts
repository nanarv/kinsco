import { NextRequest, NextResponse } from 'next/server';
import { sendEmail, KINSCO_EMAIL } from '@/lib/email';

const EMAIL_RE = /.+@.+\..+/;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';

  if (!message) return NextResponse.json({ error: 'Message is required' }, { status: 400 });
  if (email && !EMAIL_RE.test(email)) return NextResponse.json({ error: 'That email address looks invalid' }, { status: 400 });

  const sent = await sendEmail({
    to: KINSCO_EMAIL,
    subject: `Feedback from ${name || 'the website'}`,
    text: [message, '', email ? `Reply to: ${email}` : null].filter((l) => l !== null).join('\n'),
    replyTo: email || undefined,
  });

  if (!sent) return NextResponse.json({ error: 'Could not send feedback — please try again' }, { status: 502 });

  return NextResponse.json({ ok: true }, { status: 201 });
}
