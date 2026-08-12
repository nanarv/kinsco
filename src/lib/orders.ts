import { prisma } from '@/lib/prisma';

export { TAX_RATE } from '@/lib/orderConstants';

interface CompleteOrderPaymentOpts {
  provider: string;
  stripeSessionId?: string | null;
  stripePaymentIntentId?: string | null;
}

/**
 * Marks an order paid, returning whether *this* call is the one that made the
 * transition. Stripe delivers webhooks at least once and retries on any non-2xx, so
 * callers use the return value to decide whether to send the confirmation email —
 * a replayed event finds the row already PAID, updates nothing, and gets `false`.
 *
 * Scoping the update to PENDING_PAYMENT rows (rather than reading then writing) keeps
 * that check and the write in one atomic statement, so two concurrent deliveries can't
 * both believe they won. It also means a late webhook can't resurrect an order an admin
 * has since canceled or refunded.
 */
export async function completeOrderPayment(
  orderId: string,
  opts: CompleteOrderPaymentOpts,
): Promise<boolean> {
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, status: 'PENDING_PAYMENT' },
    data: {
      status: 'PAID',
      paymentProvider: opts.provider,
      paidAt: new Date(),
      stripeSessionId: opts.stripeSessionId ?? undefined,
      stripePaymentIntentId: opts.stripePaymentIntentId ?? undefined,
    },
  });
  return count === 1;
}

/**
 * Releases an order whose checkout was never completed. Same conditional-update
 * reasoning as completeOrderPayment: only ever moves a still-unpaid order, so it can't
 * undo a payment that landed in between.
 */
export async function cancelAbandonedOrder(orderId: string): Promise<boolean> {
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, status: 'PENDING_PAYMENT' },
    data: { status: 'CANCELED' },
  });
  return count === 1;
}
