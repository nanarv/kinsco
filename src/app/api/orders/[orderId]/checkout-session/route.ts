import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getStripe } from '@/lib/stripe';

export async function POST(req: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, popUp: { select: { slug: true } } },
  });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  if (order.status !== 'PENDING_PAYMENT') {
    return NextResponse.json({ error: 'This order is no longer awaiting payment' }, { status: 409 });
  }

  // Every amount comes from the order row, which /api/orders computed from MenuItem
  // prices — nothing here is read from the request. Itemising (rather than sending one
  // lump total) also makes the Stripe receipt readable, and because tax is its own line
  // the lines necessarily sum to order.totalCents.
  const lineItems = [
    ...order.items.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: { name: item.nameSnapshot },
        unit_amount: item.unitPriceCentsSnapshot,
      },
      quantity: item.quantity,
    })),
    ...(order.taxCents > 0
      ? [
          {
            price_data: {
              currency: 'usd',
              product_data: { name: 'Sales tax' },
              unit_amount: order.taxCents,
            },
            quantity: 1,
          },
        ]
      : []),
  ];

  // Stripe hosts the card form on its own domain, so the customer leaves the site and
  // comes back through these URLs. Derived from the incoming request rather than an env
  // var so preview deployments return to themselves instead of production.
  const origin = req.nextUrl.origin;

  const session = await getStripe().checkout.sessions.create(
    {
      // Stripe's own checkout page rather than an embedded form. 'hosted_page' (renamed
      // from 'hosted', as 'embedded' became 'embedded_page') — the SDK's UiMode union
      // accepts arbitrary strings, so the old name typechecks and fails only at runtime
      // with "invalid ui_mode".
      ui_mode: 'hosted_page',
      mode: 'payment',
      // {CHECKOUT_SESSION_ID} is substituted by Stripe on redirect. The confirmation
      // page re-reads the session from Stripe, so it can show the pickup code from
      // Stripe's own "paid" answer without waiting on the webhook.
      success_url: `${origin}/pre-order/confirmation?session_id={CHECKOUT_SESSION_ID}`,
      // Back to the same event with the form intact-ish; the unpaid order is cleaned up
      // by checkout.session.expired (or the cron sweep if that webhook is missed).
      cancel_url: `${origin}/pre-order?event=${encodeURIComponent(order.popUp.slug)}`,
      line_items: lineItems,
      customer_email: order.customerEmail,
      client_reference_id: order.id,
      // How the webhook finds its way back to this order.
      metadata: { orderId: order.id },
    },
    // A double-click or a client retry returns the same session instead of opening a
    // second PaymentIntent against one order.
    { idempotencyKey: `checkout-${order.id}` },
  );

  await prisma.order.update({
    where: { id: order.id },
    data: { stripeSessionId: session.id },
  });

  return NextResponse.json({ url: session.url });
}
