import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generatePickupCode } from '@/lib/pickupCode';
import { TAX_RATE, MIN_ITEMS } from '@/lib/orderConstants';
import { CUSTOMER_SESSION_COOKIE, getCurrentCustomer } from '@/lib/customerAuth';

const EMAIL_RE = /.+@.+\..+/; // matches the design handoff's own validation exactly

interface OrderItemInput {
  menuItemId: string;
  quantity: number;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const popUpSlug = typeof body.popUpSlug === 'string' ? body.popUpSlug : '';
  const pickupSlotId = typeof body.pickupSlotId === 'string' ? body.pickupSlotId : '';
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

  // Derived from the verified session cookie only — a client-supplied customerId in the
  // body is never trusted, same posture as pricing below.
  const customer = await getCurrentCustomer(req.cookies.get(CUSTOMER_SESSION_COOKIE)?.value);

  if (!customerName) return NextResponse.json({ error: 'Name is required' }, { status: 400 });
  if (!EMAIL_RE.test(customerEmail)) return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
  if (!pickupSlotId) return NextResponse.json({ error: 'A pickup window is required' }, { status: 400 });

  const totalQuantity = itemsInput.reduce((n, i) => n + i.quantity, 0);
  if (totalQuantity < MIN_ITEMS) {
    return NextResponse.json({ error: `Minimum ${MIN_ITEMS} pastries per pre-order` }, { status: 400 });
  }

  const popUp = await prisma.popUp.findUnique({ where: { slug: popUpSlug } });
  if (!popUp || (popUp.status !== 'open' && popUp.status !== 'few')) {
    return NextResponse.json({ error: 'This event is not accepting pre-orders' }, { status: 400 });
  }

  const pickupSlot = await prisma.pickupSlot.findUnique({ where: { id: pickupSlotId } });
  if (!pickupSlot || pickupSlot.popUpId !== popUp.id) {
    return NextResponse.json({ error: 'Invalid pickup window' }, { status: 400 });
  }

  const menuItemIds = itemsInput.map((i) => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({ where: { id: { in: menuItemIds }, isActive: true } });
  const menuItemById = new Map(menuItems.map((m) => [m.id, m]));

  if (menuItemById.size !== new Set(menuItemIds).size) {
    return NextResponse.json({ error: 'One or more items are no longer available' }, { status: 400 });
  }

  // Server is the only source of truth for pricing — never trust client-submitted totals.
  const orderItemsData = itemsInput.map((i) => {
    const menuItem = menuItemById.get(i.menuItemId)!;
    const lineTotalCents = menuItem.priceCents * i.quantity;
    return {
      menuItemId: menuItem.id,
      nameSnapshot: menuItem.name,
      unitPriceCentsSnapshot: menuItem.priceCents,
      quantity: i.quantity,
      lineTotalCents,
    };
  });
  const subtotalCents = orderItemsData.reduce((n, i) => n + i.lineTotalCents, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + taxCents;

  // Pickup codes are unique; retry on the rare collision rather than failing the order.
  for (let attempt = 0; attempt < 5; attempt++) {
    const pickupCode = generatePickupCode();
    try {
      const order = await prisma.order.create({
        data: {
          popUpId: popUp.id,
          pickupSlotId,
          customerId: customer?.id ?? null,
          customerName,
          customerEmail,
          customerPhone,
          pickupCode,
          subtotalCents,
          taxCents,
          totalCents,
          items: { create: orderItemsData },
        },
      });
      return NextResponse.json(
        { orderId: order.id, pickupCode: order.pickupCode, subtotalCents, taxCents, totalCents },
        { status: 201 },
      );
    } catch (err: unknown) {
      const isUniqueConflict = typeof err === 'object' && err !== null && (err as { code?: string }).code === 'P2002';
      if (!isUniqueConflict) throw err;
      // loop and retry with a freshly generated code
    }
  }

  return NextResponse.json({ error: 'Could not generate a unique pickup code — please try again' }, { status: 500 });
}
