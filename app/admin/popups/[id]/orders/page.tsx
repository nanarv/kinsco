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
      {/* One shared grid for the header + every row, not a separate grid per row —
          otherwise each row's fr columns resolve to different pixel widths depending
          on that row's own content (e.g. long wrapped item text), and columns drift
          out of alignment with the header. Row "wrappers" use display:contents so
          their cells join this single grid directly. */}
      <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 2fr 1fr 1fr auto', gap: 12 }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 10, borderBottom: `2px solid ${RED}` }}>
          CUSTOMER
        </div>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 10, borderBottom: `2px solid ${RED}` }}>
          PICKUP CODE
        </div>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 10, borderBottom: `2px solid ${RED}` }}>SLOT</div>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 10, borderBottom: `2px solid ${RED}` }}>
          ITEMS
        </div>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 10, borderBottom: `2px solid ${RED}` }}>
          TOTAL
        </div>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 10, borderBottom: `2px solid ${RED}` }}>
          STATUS
        </div>
        <div style={{ paddingBottom: 10, borderBottom: `2px solid ${RED}` }} />

        {popUp.orders.map((o) => (
          <div key={o.id} style={{ display: 'contents' }}>
            <div style={{ fontSize: 14, padding: '14px 0', borderBottom: `1px solid ${RED}` }}>
              <div style={{ fontWeight: 500 }}>{o.customerName}</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>{o.customerEmail}</div>
            </div>
            <div style={{ fontSize: 14, padding: '14px 0', borderBottom: `1px solid ${RED}` }}>{o.pickupCode}</div>
            <div style={{ fontSize: 14, padding: '14px 0', borderBottom: `1px solid ${RED}` }}>{o.pickupSlot.label}</div>
            <div style={{ fontSize: 13, padding: '14px 0', borderBottom: `1px solid ${RED}` }}>
              {o.items.map((i) => `${i.nameSnapshot} x${i.quantity}`).join(', ')}
            </div>
            <div style={{ fontSize: 14, padding: '14px 0', borderBottom: `1px solid ${RED}` }}>{money(o.totalCents)}</div>
            <div style={{ fontSize: 14, padding: '14px 0', borderBottom: `1px solid ${RED}` }}>{o.status}</div>
            <div style={{ fontSize: 14, padding: '14px 0', borderBottom: `1px solid ${RED}` }}>
              {o.status !== 'CANCELED' && <CancelOrderButton orderId={o.id} />}
            </div>
          </div>
        ))}
        {popUp.orders.length === 0 && (
          <div style={{ gridColumn: '1 / -1', fontSize: 14, opacity: 0.6, padding: '20px 0' }}>No orders yet.</div>
        )}
      </div>
    </div>
  );
}
