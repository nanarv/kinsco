import { prisma } from '@/lib/prisma';

export { TAX_RATE, MIN_ITEMS } from '@/lib/orderConstants';

/**
 * The payment extension point. Phase 1 marks the order paid immediately (mock —
 * no real processor). Swapping in a real processor later only changes this
 * function's body (and adds a webhook handler that calls it) — nothing else in
 * the order flow needs to change.
 */
export async function completeOrderPayment(orderId: string, opts: { provider: string }) {
  return prisma.order.update({
    where: { id: orderId },
    data: { status: 'PAID', paymentProvider: opts.provider, paidAt: new Date() },
  });
}
