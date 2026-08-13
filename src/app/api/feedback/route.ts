import { NextRequest, NextResponse } from 'next/server';
import { sendEmail, KINSCO_EMAIL } from '@/lib/email';
import { prisma } from '@/lib/prisma';

const EMAIL_RE = /.+@.+\..+/;

/**
 * Both forms on /townhall/contact post here — they produce the same artifact, an email to
 * the team, and differ only in what they insist on. `kind: 'contact'` needs a message and a
 * way to answer it; `kind: 'feedback'` needs a pastry and a score, and treats the note and
 * the contact details as extras.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const kind = body?.kind === 'feedback' ? 'feedback' : 'contact';
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim() : '';

  if (email && !EMAIL_RE.test(email)) {
    return NextResponse.json({ error: 'That email address looks invalid' }, { status: 400 });
  }

  if (kind === 'contact') {
    if (!message) return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

    const sent = await sendEmail({
      to: KINSCO_EMAIL,
      subject: `Contact from ${name}`,
      text: [message, '', `Reply to: ${email}`].join('\n'),
      replyTo: email,
    });

    if (!sent) return NextResponse.json({ error: 'Could not send your message — please try again' }, { status: 502 });
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const rating = typeof body?.rating === 'number' ? body.rating : NaN;
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    return NextResponse.json({ error: 'Pick a rating from 1 to 10' }, { status: 400 });
  }

  // The name is looked up rather than taken from the request: the email has to say which
  // pastry was rated, and a client-supplied label could say anything.
  const menuItemId = typeof body?.menuItemId === 'string' ? body.menuItemId : '';
  const menuItem = menuItemId ? await prisma.menuItem.findUnique({ where: { id: menuItemId }, select: { name: true } }) : null;
  if (!menuItem) return NextResponse.json({ error: 'Pick which pastry this is about' }, { status: 400 });

  const sent = await sendEmail({
    to: KINSCO_EMAIL,
    subject: `${menuItem.name} — ${rating}/10 from ${name || 'the website'}`,
    text: [
      `${menuItem.name}: ${rating}/10`,
      '',
      message || '(no note left)',
      '',
      name ? `From: ${name}` : null,
      email ? `Reply to: ${email}` : null,
    ]
      .filter((line) => line !== null)
      .join('\n'),
    replyTo: email || undefined,
  });

  if (!sent) return NextResponse.json({ error: 'Could not send feedback — please try again' }, { status: 502 });

  return NextResponse.json({ ok: true }, { status: 201 });
}
