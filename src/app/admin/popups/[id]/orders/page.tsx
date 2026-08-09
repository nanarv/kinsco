import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { RED, CREAM } from '@/lib/theme';
import CancelOrderButton from '@/components/features/admin/CancelOrderButton';

export const dynamic = 'force-dynamic';

const headerCellStyle = { fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 6 } as const;
const cellStyle = { fontSize: 14, padding: '6px 0' } as const;
const dividerStyle = { gridColumn: '1 / -1' } as const;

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
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, marginBottom: 8 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>{popUp.name} Orders</h1>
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
          their cells join this single grid directly. Borders live on their own
          full-width divider row rather than per-cell — a per-cell border shifts
          position whenever alignItems centers cells of differing natural height
          (e.g. an empty action-column cell next to text-bearing siblings). */}
      <div
        style={{
          marginTop: 20,
          display: 'grid',
          gridTemplateColumns: '1.5fr 1fr 1fr 2fr 1fr max-content auto',
          alignItems: 'start',
          gap: '0 12px',
        }}
      >
        <div style={headerCellStyle}>CUSTOMER</div>
        <div style={headerCellStyle}>PICKUP CODE</div>
        <div style={headerCellStyle}>SLOT</div>
        <div style={headerCellStyle}>ITEMS</div>
        <div style={headerCellStyle}>TOTAL</div>
        <div style={headerCellStyle}>STATUS</div>
        <div style={headerCellStyle} />
        <div style={{ ...dividerStyle, borderBottom: `2px solid ${RED}`, marginBottom: 8 }} />

        {popUp.orders.map((o) => (
          <div key={o.id} style={{ display: 'contents' }}>
            <div style={cellStyle}>
              <div style={{ fontWeight: 500 }}>{o.customerName}</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>{o.customerEmail}</div>
            </div>
            <div style={cellStyle}>{o.pickupCode}</div>
            <div style={cellStyle}>{o.pickupSlot.label}</div>
            <div style={{ ...cellStyle, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {o.items.map((i) => (
                <div key={i.id}>
                  {i.nameSnapshot} x{i.quantity}
                </div>
              ))}
            </div>
            <div style={cellStyle}>{money(o.totalCents)}</div>
            <div style={{ ...cellStyle, whiteSpace: 'nowrap' }}>{o.status}</div>
            <div style={cellStyle}>{o.status !== 'CANCELED' && <CancelOrderButton orderId={o.id} />}</div>
            <div style={{ ...dividerStyle, borderBottom: `1px solid ${RED}`, marginBottom: 8 }} />
          </div>
        ))}
        {popUp.orders.length === 0 && (
          <div style={{ gridColumn: '1 / -1', fontSize: 14, opacity: 0.6, padding: '20px 0' }}>No orders yet.</div>
        )}
      </div>
    </div>
  );
}
