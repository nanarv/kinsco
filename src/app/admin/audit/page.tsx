import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { RED, RED_40 } from '@/lib/theme';
import { EVENT_TIMEZONE } from '@/lib/orderConstants';
import { AUDIT_ACTIONS, AUDIT_RETENTION_DAYS } from '@/lib/audit';

export const dynamic = 'force-dynamic';

// Same page size as the orders table, and read in the same circumstances — often on a phone.
const PAGE_SIZE = 50;

const headerCellStyle = { fontSize: 10, fontWeight: 700, letterSpacing: 1.2, paddingBottom: 6 } as const;
const cellStyle = { fontSize: 14, padding: '8px 0' } as const;

// Read by staff, so the event's timezone rather than the server's UTC — matching the orders
// table. Seconds are included: two entries a moment apart are the normal case when tracing
// what one click did.
function whenLabel(d: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: EVENT_TIMEZONE,
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
  }).format(d);
}

const ACTION_FILTERS = Object.values(AUDIT_ACTIONS);

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; action?: string }>;
}) {
  const { page, action } = await searchParams;

  const parsedPage = Number.parseInt(page ?? '1', 10);
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  // Only a known action can filter, so a hand-written query string can't turn this into an
  // arbitrary column probe.
  const activeAction = ACTION_FILTERS.find((a) => a === action);
  const where = activeAction ? { action: activeAction } : {};

  const [total, entries] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const pageHref = (n: number) => (activeAction ? `?action=${activeAction}&page=${n}` : `?page=${n}`);

  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, margin: 0, letterSpacing: -0.5 }}>Activity</h1>
        <span style={{ fontSize: 13, opacity: 0.7 }}>
          {total} entr{total === 1 ? 'y' : 'ies'} · kept {AUDIT_RETENTION_DAYS} days
        </span>
      </div>
      <p style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.7, margin: '8px 0 0', maxWidth: '70ch' }}>
        Every state-changing action in this console, plus checkouts and account sign-ins on the
        public site. The console has one shared password, so an admin entry is attributed by
        address rather than by name.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '18px 0 4px', fontSize: 12 }}>
        <FilterChip label="All" href="?" active={!activeAction} />
        {ACTION_FILTERS.map((a) => (
          <FilterChip key={a} label={a} href={`?action=${a}`} active={a === activeAction} />
        ))}
      </div>

      {/* Same single-grid construction as the orders table: rows use display:contents so their
          cells join this grid directly, and dividers are their own full-width row. */}
      <div
        style={{
          marginTop: 16,
          display: 'grid',
          gridTemplateColumns: 'max-content max-content 1fr max-content',
          alignItems: 'start',
          gap: '0 14px',
        }}
      >
        <div style={headerCellStyle}>WHEN</div>
        <div style={headerCellStyle}>ACTION</div>
        <div style={headerCellStyle}>WHAT</div>
        <div style={headerCellStyle}>WHO</div>
        <div style={{ gridColumn: '1 / -1', borderBottom: `2px solid ${RED}`, marginBottom: 6 }} />

        {entries.map((entry) => (
          <div key={entry.id} style={{ display: 'contents' }}>
            <div style={{ ...cellStyle, whiteSpace: 'nowrap' }}>{whenLabel(entry.createdAt)}</div>
            <div style={{ ...cellStyle, fontSize: 12, whiteSpace: 'nowrap' }}>{entry.action}</div>
            <div style={cellStyle}>
              {entry.summary || <span style={{ opacity: 0.5 }}>—</span>}
              {entry.targetId && (
                <div style={{ fontSize: 11, opacity: 0.55 }}>
                  {entry.targetType} {entry.targetId}
                </div>
              )}
            </div>
            <div style={{ ...cellStyle, fontSize: 12, whiteSpace: 'nowrap' }}>
              <div style={{ fontWeight: 500 }}>{entry.actorLabel || entry.actorType}</div>
              <div style={{ opacity: 0.6 }}>{entry.ip || 'no address'}</div>
            </div>
            <div style={{ gridColumn: '1 / -1', borderBottom: `1px solid ${RED_40}`, marginBottom: 6 }} />
          </div>
        ))}
        {entries.length === 0 && (
          <div style={{ gridColumn: '1 / -1', fontSize: 14, opacity: 0.6, padding: '20px 0' }}>
            Nothing recorded{activeAction ? ' for that action' : ''} yet.
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 20, fontSize: 13 }}>
          {currentPage > 1 ? <Link href={pageHref(currentPage - 1)}>← Previous</Link> : <span style={{ opacity: 0.4 }}>← Previous</span>}
          <span style={{ opacity: 0.7 }}>
            Page {currentPage} of {totalPages}
          </span>
          {currentPage < totalPages ? (
            <Link href={pageHref(currentPage + 1)}>Next →</Link>
          ) : (
            <span style={{ opacity: 0.4 }}>Next →</span>
          )}
        </div>
      )}
    </div>
  );
}

function FilterChip({ label, href, active }: { label: string; href: string; active: boolean }) {
  return (
    <Link
      href={href}
      style={{
        padding: '5px 11px',
        borderRadius: 100,
        border: `1.5px solid ${active ? RED : RED_40}`,
        fontWeight: active ? 700 : 400,
        textDecoration: 'none',
      }}
    >
      {label}
    </Link>
  );
}
