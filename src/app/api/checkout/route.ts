import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { TAX_RATE } from '@/lib/orderConstants';
import { CUSTOMER_SESSION_COOKIE, getCurrentCustomer } from '@/lib/customerAuth';
import { createCheckoutSession, type CheckoutCartLine } from '@/lib/checkout';
import { AUDIT_ACTIONS, publicActor, recordAudit } from '@/lib/audit';

const EMAIL_RE = /.+@.+\..+/; // matches the design handoff's own validation exactly

interface OrderItemInput {
  menuItemId: string;
  quantity: number;
}

/**
 * Prices a cart and hands it to Stripe. Writes nothing to the database — the order row is
 * created only once the payment is confirmed (see lib/checkout.ts), so an abandoned checkout
 * leaves no trace here at all.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const popUpSlug = typeof body.popUpSlug === 'string' ? body.popUpSlug : '';
  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
  const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim() : '';
  const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : null;
  const itemsInput: OrderItemInput[] = Array.isArray(body.items)
    ? body.items
        .filter((i: unknown): i is OrderItemInput => {
          const item = i as Partial<OrderItemInput>;
          return typeof item?.menuItemId === 'string' && Number.isInteger(item?.quantity) && item.quantity! > 0;
        })
        .map((i: OrderItemInput) => ({ menuItemId: i.menuItemId, quantity: i.quantity }))
    : [];

  // Derived from the verified session cookie only — a client-supplied customerId in the body
  // is never trusted, same posture as pricing below.
  const customer = await getCurrentCustomer(req.cookies.get(CUSTOMER_SESSION_COOKIE)?.value);

  if (!customerName) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  if (!EMAIL_RE.test(customerEmail)) return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
  if (itemsInput.length === 0) return NextResponse.json({ error: 'Choose at least one item' }, { status: 400 });

  const popUp = await prisma.popUp.findUnique({ where: { slug: popUpSlug } });
  if (!popUp || popUp.status !== 'open') {
    return NextResponse.json({ error: 'This event is not accepting pre-orders' }, { status: 400 });
  }

  const menuItemIds = itemsInput.map((i) => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({ where: { id: { in: menuItemIds }, isActive: true } });
  const menuItemById = new Map(menuItems.map((m) => [m.id, m]));

  if (menuItemById.size !== new Set(menuItemIds).size) {
    return NextResponse.json({ error: 'One or more items are no longer available' }, { status: 400 });
  }

  // Server is the only source of truth for pricing — never trust client-submitted totals.
  // These amounts are what Stripe charges and, once paid, what the order records.
  const lines: CheckoutCartLine[] = itemsInput.map((i) => {
    const menuItem = menuItemById.get(i.menuItemId)!;
    return {
      menuItemId: menuItem.id,
      name: menuItem.name,
      unitPriceCents: menuItem.priceCents,
      quantity: i.quantity,
    };
  });
  const subtotalCents = lines.reduce((n, l) => n + l.unitPriceCents * l.quantity, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);

  let url: string | null;
  let sessionId: string;
  try {
    const session = await createCheckoutSession({
      origin: req.nextUrl.origin,
      popUp: { id: popUp.id, slug: popUp.slug },
      customer: { name: customerName, email: customerEmail, phone: customerPhone, id: customer?.id ?? null },
      lines,
      taxCents,
    });
    url = session.url;
    sessionId = session.id;
  } catch (err) {
    console.error('Could not create a Stripe checkout session', err);
    return NextResponse.json({ error: "We couldn't start the payment — please try again" }, { status: 502 });
  }

  if (!url) {
    return NextResponse.json({ error: "We couldn't start the payment — please try again" }, { status: 502 });
  }

  // Logged before the customer leaves for Stripe, so an intent to pay is on the record even
  // if the payment never completes — the one trace an abandoned checkout does leave, and the
  // only place a "they say they tried to order" question can be answered from.
  await recordAudit({
    action: AUDIT_ACTIONS.preorderCheckoutStarted,
    actor: publicActor(req, customer, customerEmail),
    targetType: 'PopUp',
    targetId: popUp.id,
    summary: `Started checkout for ${popUp.name} — $${((subtotalCents + taxCents) / 100).toFixed(2)}`,
    details: { stripeSessionId: sessionId, itemCount: lines.length, subtotalCents, taxCents },
  });

  return NextResponse.json({ url }, { status: 201 });
}
