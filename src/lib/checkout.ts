import type Stripe from 'stripe';
import { prisma } from '@/lib/prisma';
import { getStripe } from '@/lib/stripe';
import { generatePickupCode } from '@/lib/pickupCode';
import { sendOrderConfirmationEmail } from '@/lib/orderEmails';
import { AUDIT_ACTIONS, recordAudit } from '@/lib/audit';

/**
 * Orders are paid-only: nothing about an unfinished checkout is written to this database.
 *
 * The cart lives in the Stripe Checkout Session between "Pay" and payment — each line item
 * carries its `menuItemId` in the ad-hoc product's metadata, and the buyer's details ride in
 * the session's own metadata. Stripe is already the authority on what was charged, so making
 * it the authority on what was ordered removes the pending-order state entirely: no
 * PENDING_PAYMENT rows to sweep, no abandoned carts in the admin's order views, and no
 * confirmation email for something nobody paid for.
 *
 * The tax line is a line item like any other, marked with `kind: 'tax'` so it can be told
 * apart from a pastry when the order is rebuilt.
 */

const TAX_LINE_NAME = 'Sales tax';
const TAX_LINE_KIND = 'tax';

export interface CheckoutCartLine {
  menuItemId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
}

export interface CreateCheckoutSessionInput {
  origin: string;
  popUp: { id: string; slug: string };
  customer: { name: string; email: string; phone: string | null; id: string | null };
  lines: CheckoutCartLine[];
  taxCents: number;
}

export async function createCheckoutSession(input: CreateCheckoutSessionInput): Promise<Stripe.Checkout.Session> {
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = input.lines.map((line) => ({
    price_data: {
      currency: 'usd',
      // The menu item id is what lets the paid session be turned back into order lines.
      // Verified against the live API: ad-hoc `product_data.metadata` is preserved on the
      // product Stripe creates, and comes back via expand on retrieval.
      product_data: { name: line.name, metadata: { menuItemId: line.menuItemId } },
      unit_amount: line.unitPriceCents,
    },
    quantity: line.quantity,
  }));

  if (input.taxCents > 0) {
    lineItems.push({
      price_data: {
        currency: 'usd',
        product_data: { name: TAX_LINE_NAME, metadata: { kind: TAX_LINE_KIND } },
        unit_amount: input.taxCents,
      },
      quantity: 1,
    });
  }

  return getStripe().checkout.sessions.create({
    // Stripe's own checkout page rather than an embedded form. 'hosted_page' (renamed from
    // 'hosted', as 'embedded' became 'embedded_page') — the SDK's UiMode union accepts
    // arbitrary strings, so the old name typechecks and fails only at runtime.
    ui_mode: 'hosted_page',
    mode: 'payment',
    // {CHECKOUT_SESSION_ID} is substituted by Stripe on redirect. The confirmation page
    // finalizes the order from that session, so the pickup code appears without waiting on
    // the webhook.
    success_url: `${input.origin}/pre-order/confirmation?session_id={CHECKOUT_SESSION_ID}`,
    // Nothing to clean up on the way back: no row was ever written.
    cancel_url: `${input.origin}/pre-order?event=${encodeURIComponent(input.popUp.slug)}`,
    line_items: lineItems,
    customer_email: input.customer.email,
    metadata: {
      popUpId: input.popUp.id,
      customerName: input.customer.name,
      customerEmail: input.customer.email,
      customerPhone: input.customer.phone ?? '',
      customerId: input.customer.id ?? '',
    },
  });
}

interface RebuiltOrder {
  items: { menuItemId: string; nameSnapshot: string; unitPriceCentsSnapshot: number; quantity: number; lineTotalCents: number }[];
  subtotalCents: number;
  taxCents: number;
}

/**
 * Turns a paid session's line items back into order lines.
 *
 * Amounts come from the session, not from a fresh MenuItem read: these are what the customer
 * was actually charged, and a price edited between checkout and finalization must not change
 * what their receipt says. The same reasoning as OrderItem's snapshot columns.
 */
function rebuildFromLineItems(lineItems: Stripe.LineItem[]): RebuiltOrder | null {
  const items: RebuiltOrder['items'] = [];
  let subtotalCents = 0;
  let taxCents = 0;

  for (const line of lineItems) {
    const product = line.price?.product;
    const metadata = typeof product === 'object' && product !== null && !('deleted' in product) ? product.metadata : null;

    if (metadata?.kind === TAX_LINE_KIND) {
      taxCents += line.amount_total;
      continue;
    }

    const menuItemId = metadata?.menuItemId;
    const quantity = line.quantity ?? 0;
    const unitPriceCents = line.price?.unit_amount ?? 0;
    // A line we can't attribute to a menu item would silently shrink someone's order, so
    // the whole finalization fails loudly instead.
    if (!menuItemId || quantity <= 0) return null;

    items.push({
      menuItemId,
      nameSnapshot: line.description ?? '',
      unitPriceCentsSnapshot: unitPriceCents,
      quantity,
      lineTotalCents: line.amount_total,
    });
    subtotalCents += line.amount_total;
  }

  if (items.length === 0) return null;
  return { items, subtotalCents, taxCents };
}

export interface FinalizeResult {
  order: { id: string; pickupCode: string; subtotalCents: number; taxCents: number; totalCents: number };
  /** True only for the call that actually inserted the row — the one that owns sending the
   * confirmation email. */
  created: boolean;
}

/**
 * Creates the order for a paid Stripe session, exactly once.
 *
 * Both the webhook and the confirmation page call this, because either can arrive first: the
 * customer's browser is redirected the moment payment succeeds, while the webhook is a
 * separate delivery that can lag or be retried. `Order.stripeSessionId` is unique, so the
 * race is settled by the database — the loser catches the conflict and reads the winner's row.
 *
 * Returns null if the session isn't paid or can't be turned into an order.
 */
export async function finalizeOrderFromSession(sessionId: string): Promise<FinalizeResult | null> {
  const existing = await findOrderBySession(sessionId);
  if (existing) return { order: existing, created: false };

  const session = await getStripe()
    .checkout.sessions.retrieve(sessionId, { expand: ['line_items.data.price.product'] })
    .catch(() => null);
  if (!session || session.payment_status !== 'paid') return null;

  const rebuilt = session.line_items ? rebuildFromLineItems(session.line_items.data) : null;
  if (!rebuilt) {
    console.error(`Paid session ${sessionId} could not be turned into an order`);
    return null;
  }

  const popUpId = session.metadata?.popUpId ?? '';
  const popUp = popUpId ? await prisma.popUp.findUnique({ where: { id: popUpId } }) : null;
  if (!popUp) {
    console.error(`Paid session ${sessionId} references missing pop-up ${popUpId}`);
    return null;
  }

  // amount_total is the authority on the total; the rebuilt parts are only used when Stripe
  // has nothing to say (it always does for a paid session, but the fallback keeps the
  // arithmetic self-consistent rather than storing a zero).
  const subtotalCents = session.amount_subtotal !== null ? session.amount_subtotal - rebuilt.taxCents : rebuilt.subtotalCents;
  const totalCents = session.amount_total ?? subtotalCents + rebuilt.taxCents;

  const customerId = session.metadata?.customerId || null;
  const paymentIntentId =
    typeof session.payment_intent === 'string' ? session.payment_intent : (session.payment_intent?.id ?? null);

  // Pickup codes are unique and randomly generated; retry the rare collision rather than
  // failing an order that has already been paid for.
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await prisma.order.create({
        data: {
          popUpId: popUp.id,
          customerId,
          customerName: session.metadata?.customerName ?? '',
          customerEmail: session.customer_details?.email ?? session.metadata?.customerEmail ?? '',
          customerPhone: session.metadata?.customerPhone || null,
          pickupCode: generatePickupCode(),
          status: 'PAID',
          paymentProvider: 'stripe',
          paidAt: new Date(),
          stripeSessionId: session.id,
          stripePaymentIntentId: paymentIntentId,
          subtotalCents,
          taxCents: rebuilt.taxCents,
          totalCents,
          items: { create: rebuilt.items },
        },
        include: { items: true, popUp: true },
      });

      await recordAudit({
        action: AUDIT_ACTIONS.orderPaid,
        actor: {
          type: customerId ? 'customer' : 'guest',
          label: order.customerEmail,
          id: customerId,
        },
        targetType: 'Order',
        targetId: order.id,
        summary: `Paid order ${order.pickupCode} — $${(order.totalCents / 100).toFixed(2)} for ${order.popUp.name}`,
        details: { stripeSessionId: session.id, itemCount: order.items.length, totalCents: order.totalCents },
      });

      // The confirmation is the only thing the customer gets after paying, so a failure is
      // recorded (as a null timestamp) for the admin to resend rather than swallowed.
      const sent = await sendOrderConfirmationEmail(order);
      if (sent) {
        await prisma.order.update({ where: { id: order.id }, data: { confirmationEmailSentAt: new Date() } });
      } else {
        console.error(`Order ${order.id} is PAID but its confirmation email failed to send`);
      }

      return { order, created: true };
    } catch (err: unknown) {
      const code = typeof err === 'object' && err !== null ? (err as { code?: string }).code : undefined;
      if (code !== 'P2002') throw err;

      // Which unique constraint tripped decides what happened: the session means someone
      // else finalized this same payment (fine — read their row), a pickup code means an
      // unlucky collision (retry with a new one).
      const conflict = await findOrderBySession(sessionId);
      if (conflict) return { order: conflict, created: false };
    }
  }

  console.error(`Could not generate a unique pickup code for paid session ${sessionId}`);
  return null;
}

async function findOrderBySession(sessionId: string) {
  return prisma.order.findUnique({
    where: { stripeSessionId: sessionId },
    select: { id: true, pickupCode: true, subtotalCents: true, taxCents: true, totalCents: true },
  });
}
