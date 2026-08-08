import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { RED, CREAM } from '@/lib/theme';
import CancelOrderButton from '@/components/admin/CancelOrderButton';

export const dynamic = 'force-dynamic';

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export default async function AdminOrdersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const popUp = await prisma.popUp.findUnique({
    where: { id },
    include: {
      orders: {
        include: { pickupSlot: true, items: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!popUp) notFound();

  return (
    <div style={{ padding: '44px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, marginBottom: 8 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>{popUp.name} — Orders</h1>
        <a
          href={`/api/admin/popups/${popUp.id}/orders/export`}
          download
          style={{
            padding: '10px 22px',
            borderRadius: 100,
            border: `2px solid ${RED}`,
            background: RED,
            color: CREAM,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: 1.2,
            textDecoration: 'none',
          }}
        >
          EXPORT CSV
        </a>
      </div>
      <Link href={`/admin/popups/${popUp.id}`} style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.2 }}>
        ← BACK TO POP-UP
      </Link>

      <div style={{ marginTop: 32, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.5fr 1fr 1fr 2fr 1fr 1fr auto',
            gap: 12,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: 1.2,
            padding: '0 0 10px',
            borderBottom: `2px solid ${RED}`,
          }}
        >
          <div>CUSTOMER</div>
          <div>PICKUP CODE</div>
          <div>SLOT</div>
          <div>ITEMS</div>
          <div>TOTAL</div>
          <div>STATUS</div>
          <div />
        </div>
        {popUp.orders.map((o) => (
          <div
            key={o.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '1.5fr 1fr 1fr 2fr 1fr 1fr auto',
              gap: 12,
              alignItems: 'center',
              padding: '14px 0',
              borderBottom: `1px solid ${RED}`,
              fontSize: 14,
            }}
          >
            <div>
              <div style={{ fontWeight: 500 }}>{o.customerName}</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>{o.customerEmail}</div>
            </div>
            <div>{o.pickupCode}</div>
            <div>{o.pickupSlot.label}</div>
            <div style={{ fontSize: 13 }}>{o.items.map((i) => `${i.nameSnapshot} x${i.quantity}`).join(', ')}</div>
            <div>{money(o.totalCents)}</div>
            <div>{o.status}</div>
            <div>{o.status !== 'CANCELED' && <CancelOrderButton orderId={o.id} />}</div>
          </div>
        ))}
        {popUp.orders.length === 0 && <div style={{ fontSize: 14, opacity: 0.6, padding: '20px 0' }}>No orders yet.</div>}
      </div>
    </div>
  );
}
