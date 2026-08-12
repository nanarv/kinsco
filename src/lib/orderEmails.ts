import { sendEmail } from '@/lib/email';

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

interface OrderEmailItem {
  nameSnapshot: string;
  quantity: number;
  lineTotalCents: number;
}

interface OrderEmailPopUp {
  name: string;
  eventDate: string;
  eventTime: string;
  location: string;
}

interface OrderEmailOrder {
  customerName: string;
  customerEmail: string;
  pickupCode: string;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  items: OrderEmailItem[];
  popUp: OrderEmailPopUp;
}

function orderSummaryLines(order: OrderEmailOrder): string[] {
  return [
    ...order.items.map((i) => `  ${i.quantity} × ${i.nameSnapshot} — ${money(i.lineTotalCents)}`),
    '',
    `Subtotal: ${money(order.subtotalCents)}`,
    `Tax: ${money(order.taxCents)}`,
    `Total: ${money(order.totalCents)}`,
    '',
    `Pickup code: ${order.pickupCode}`,
    '',
    `${order.popUp.name}`,
    `${order.popUp.eventDate}, ${order.popUp.eventTime}`,
    `${order.popUp.location}`,
  ];
}

export async function sendOrderConfirmationEmail(order: OrderEmailOrder): Promise<void> {
  const text = [`Hi ${order.customerName},`, '', `Thanks for your order from ${order.popUp.name}!`, '', ...orderSummaryLines(order)].join(
    '\n',
  );

  await sendEmail({
    to: order.customerEmail,
    subject: `Order confirmed — ${order.popUp.name}`,
    text,
  });
}

const STATUS_MESSAGE: Record<'PAID' | 'CANCELED' | 'REFUNDED', string> = {
  PAID: 'Your order is paid and confirmed.',
  CANCELED: 'Your order has been canceled.',
  REFUNDED: 'Your order has been refunded.',
};

export async function sendOrderStatusEmail(order: OrderEmailOrder, status: 'PAID' | 'CANCELED' | 'REFUNDED'): Promise<void> {
  const text = [`Hi ${order.customerName},`, '', STATUS_MESSAGE[status], '', ...orderSummaryLines(order)].join('\n');

  await sendEmail({
    to: order.customerEmail,
    subject: `Order update — ${order.popUp.name}`,
    text,
  });
}
