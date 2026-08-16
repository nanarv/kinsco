import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { getStripe } from '@/lib/stripe';
import { finalizeOrderFromSession } from '@/lib/checkout';

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error('STRIPE_WEBHOOK_SECRET is not set — refusing to trust webhook payloads');
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
  }

  const signature = req.headers.get('stripe-signature');
  if (!signature) return NextResponse.json({ error: 'Missing signature' }, { status: 400 });

  // Must be the untouched request body: parsing and re-serialising would change the
  // bytes the signature was computed over and every verification would fail.
  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, secret);
  } catch (err) {
    // The only thing standing between a public URL and "create a paid order".
    console.error('Stripe webhook signature verification failed', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // checkout.session.completed is the only event worth handling. There is no expiry case to
  // deal with any more: an abandoned checkout never created a row, so there is nothing to
  // cancel or sweep.
  if (event.type === 'checkout.session.completed') {
    // Idempotent, and shared with the confirmation page — either can arrive first, and
    // Order.stripeSessionId's unique constraint settles it. Only the call that inserted the
    // row sends the confirmation email, so Stripe's retries can't send a second one.
    const result = await finalizeOrderFromSession(event.data.object.id);
    if (!result) {
      console.error(`checkout.session.completed for ${event.data.object.id} produced no order`);
    }
  }

  // Anything already handled — including a replayed event — is a success as far as Stripe is
  // concerned. A non-2xx would only trigger pointless retries.
  return NextResponse.json({ received: true });
}
