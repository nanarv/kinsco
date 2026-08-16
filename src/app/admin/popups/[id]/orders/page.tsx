import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { RED, CREAM } from '@/lib/theme';
import { EVENT_TIMEZONE } from '@/lib/orderConstants';
import CancelOrderButton from '@/components/features/admin/CancelOrderButton';
import ResendConfirmationButton from '@/components/features/admin/ResendConfirmationButton';

export const dynamic = 'force-dynamic';

const headerCellStyle = { fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 6 } as const;
const cellStyle = { fontSize: 14, padding: '6px 0' } as const;
const dividerStyle = { gridColumn: '1 / -1' } as const;

// A busy pop-up's order list is read on a phone at the pickup table, so the page has to
// stay responsive. Without a limit this loaded every order for the event at once.
const PAGE_SIZE = 50;

// An order only exists once it's been paid for, so PENDING_PAYMENT can only be a row from
// before that was true — an abandoned checkout that was never an order in any real sense.
// Excluded here rather than deleted: they're history, just not order history.
const PAID_OR_LATER = { status: { not: 'PENDING_PAYMENT' } } as const;

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

// Sent times are only ever read by staff in the shop, so show them in the event's own
// timezone rather than the server's UTC.
function sentAtLabel(d: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: EVENT_TIMEZONE,
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export default async function AdminOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id } = await params;
  const { page } = await searchParams;

  const parsedPage = Number.parseInt(page ?? '1', 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const popUp = await prisma.popUp.findUnique({ where: { id } });
  if (!popUp) notFound();

  // Count and page are separate queries so the header can show the true total while the
  // grid only ever renders one page's worth of rows.
  const [totalOrders, orders] = await Promise.all([
    prisma.order.count({ where: { popUpId: popUp.id, ...PAID_OR_LATER } }),
    prisma.order.findMany({
      where: { popUpId: popUp.id, ...PAID_OR_LATER },
      include: { items: true },
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalOrders / PAGE_SIZE));

  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16, marginBottom: 8 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>
          {popUp.name} Orders
          <span style={{ fontSize: 15, fontWeight: 500, opacity: 0.6, marginLeft: 10 }}>
            {totalOrders} total
          </span>
        </h1>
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
          gridTemplateColumns: '1.5fr 1fr 2fr 1fr max-content max-content auto',
          alignItems: 'start',
          gap: '0 12px',
        }}
      >
        {/* Seven headers for seven columns and seven cells per row. There used to be a
            SLOT header with no matching cell, left behind when pickup slots were removed,
            which shifted every column after PICKUP CODE one position left. */}
        <div style={headerCellStyle}>CUSTOMER</div>
        <div style={headerCellStyle}>PICKUP CODE</div>
        <div style={headerCellStyle}>ITEMS</div>
        <div style={headerCellStyle}>TOTAL</div>
        <div style={headerCellStyle}>STATUS</div>
        <div style={headerCellStyle}>CONFIRMATION</div>
        <div style={headerCellStyle} />
        <div style={{ ...dividerStyle, borderBottom: `2px solid ${RED}`, marginBottom: 8 }} />

        {orders.map((o) => (
          <div key={o.id} style={{ display: 'contents' }}>
            <div style={cellStyle}>
              <div style={{ fontWeight: 500 }}>{o.customerName}</div>
              <div style={{ fontSize: 12, opacity: 0.7 }}>{o.customerEmail}</div>
            </div>
            <div style={cellStyle}>{o.pickupCode}</div>
            <div style={{ ...cellStyle, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {o.items.map((i) => (
                <div key={i.id}>
                  {i.nameSnapshot} x{i.quantity}
                </div>
              ))}
            </div>
            <div style={cellStyle}>{money(o.totalCents)}</div>
            <div style={{ ...cellStyle, whiteSpace: 'nowrap' }}>{o.status}</div>
            <div style={{ ...cellStyle, whiteSpace: 'nowrap' }}>
              {o.confirmationEmailSentAt ? (
                <span style={{ fontSize: 13, opacity: 0.7 }}>Sent {sentAtLabel(o.confirmationEmailSentAt)}</span>
              ) : o.status === 'PAID' ? (
                // Paid but never told their pickup code — the only case needing action.
                <>
                  <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.6 }}>⚠ NOT SENT</div>
                  <ResendConfirmationButton orderId={o.id} />
                </>
              ) : (
                <span style={{ opacity: 0.4 }}>—</span>
              )}
            </div>
            <div style={cellStyle}>{o.status !== 'CANCELED' && <CancelOrderButton orderId={o.id} />}</div>
            <div style={{ ...dividerStyle, borderBottom: `1px solid ${RED}`, marginBottom: 8 }} />
          </div>
        ))}
        {orders.length === 0 && (
          <div style={{ gridColumn: '1 / -1', fontSize: 14, opacity: 0.6, padding: '20px 0' }}>No orders yet.</div>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 20, fontSize: 13 }}>
          {currentPage > 1 ? (
            <Link href={`?page=${currentPage - 1}`} style={{ color: RED }}>
              ← Previous
            </Link>
          ) : (
            <span style={{ opacity: 0.35 }}>← Previous</span>
          )}
          <span style={{ opacity: 0.7 }}>
            Page {currentPage} of {totalPages}
          </span>
          {currentPage < totalPages ? (
            <Link href={`?page=${currentPage + 1}`} style={{ color: RED }}>
              Next →
            </Link>
          ) : (
            <span style={{ opacity: 0.35 }}>Next →</span>
          )}
        </div>
      )}
    </div>
  );
}
