import { NextRequest, NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { getStripe } from '@/lib/stripe';
import { cancelAbandonedOrder, completeOrderPayment } from '@/lib/orders';
import { sendOrderConfirmationEmail } from '@/lib/orderEmails';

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
    // The only thing standing between a public URL and "mark this order paid".
    console.error('Stripe webhook signature verification failed', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const orderId = session.metadata?.orderId;
      if (!orderId) {
        console.error('checkout.session.completed had no metadata.orderId', session.id);
        break;
      }

      const paymentIntentId =
        typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent?.id ?? null);

      const justPaid = await completeOrderPayment(orderId, {
        provider: 'stripe',
        stripeSessionId: session.id,
        stripePaymentIntentId: paymentIntentId,
      });

      // Only the delivery that actually moved the order emails the customer, so Stripe's
      // retries and replays can't send a second confirmation.
      if (justPaid) {
        const order = await prisma.order.findUnique({
          where: { id: orderId },
          include: { items: true, popUp: true },
        });
        // Safe to await without guarding: sendEmail is documented never to throw, which
        // matters here because a throw would 500 this request, and Stripe's retry could
        // not re-send the email anyway — the guard above is already spent. A failure is
        // recorded by leaving confirmationEmailSentAt null, which surfaces in the admin
        // orders table as something to resend.
        if (order) {
          const sent = await sendOrderConfirmationEmail(order);
          if (sent) {
            await prisma.order.update({
              where: { id: orderId },
              data: { confirmationEmailSentAt: new Date() },
            });
          } else {
            console.error(`Order ${orderId} is PAID but its confirmation email failed to send`);
          }
        }
      }
      break;
    }

    case 'checkout.session.expired': {
      const orderId = event.data.object.metadata?.orderId;
      // No email: the customer was never told this order was confirmed, so there's
      // nothing to retract.
      if (orderId) await cancelAbandonedOrder(orderId);
      break;
    }
  }

  // Anything already handled — including a replayed event — is a success as far as
  // Stripe is concerned. A non-2xx would only trigger pointless retries.
  return NextResponse.json({ received: true });
}
