import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getStripe } from '@/lib/stripe';
import { finalizeOrderFromSession } from '@/lib/checkout';
import { RED, CREAM, RED_40 } from '@/lib/theme';

export const dynamic = 'force-dynamic';

// Same one-liner the admin orders page and the order emails keep locally — money() in
// preorderElements lives behind a 'use client' boundary, so a server component can't
// call it.
function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function Shell({ children }: { children: React.ReactNode }) {
  // A centred panel narrower than the shared column, so it keeps its own max-width and
  // centres inside it — but no side padding of its own.
  return <div style={{ padding: '80px 0 120px', maxWidth: 760, margin: '0 auto' }}>{children}</div>;
}

function Problem({ heading, body }: { heading: string; body: string }) {
  return (
    <Shell>
      <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: -1, margin: '0 0 14px' }}>{heading}</h1>
      <p style={{ fontSize: 18, lineHeight: 1.5, margin: '0 0 26px' }}>{body}</p>
      <Link href="/pre-order" style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5 }}>
        ← BACK TO PRE-ORDER
      </Link>
    </Shell>
  );
}

/**
 * Where Stripe's hosted checkout returns on success, and — with the webhook — one of the two
 * places an order row is born. The session id in the URL is the only thing identifying the
 * payment, and nothing is shown until Stripe itself confirms the session was paid; the
 * order's contents come from that session, never from anything the caller supplies.
 *
 * The session is read twice on a first visit (once here to tell "no such checkout" apart from
 * "not paid", once inside finalizeOrderFromSession) and once on any later visit, since
 * finalization short-circuits on the existing row. Worth it for the specific error copy.
 */
export default async function PreorderConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: sessionId } = await searchParams;

  if (!sessionId) {
    return <Problem heading="Nothing to show here" body="This page is only reachable after a checkout." />;
  }

  const session = await getStripe()
    .checkout.sessions.retrieve(sessionId)
    .catch(() => null);

  if (!session) {
    return <Problem heading="We couldn't find that checkout" body="The link may have expired. Please try ordering again." />;
  }

  if (session.payment_status === 'unpaid') {
    return (
      <Problem
        heading="This order hasn't been paid"
        body="Nothing was charged. You can start the pre-order again whenever you're ready."
      />
    );
  }

  // This page is where the order comes into existence, unless the webhook got here first.
  // finalizeOrderFromSession is idempotent on the session id, so whichever arrives first
  // writes the row and the other reads it — the customer never waits on a webhook to see
  // their pickup code.
  const finalized = await finalizeOrderFromSession(sessionId);
  const order = finalized
    ? await prisma.order.findUnique({ where: { id: finalized.order.id }, include: { items: true, popUp: true } })
    : null;

  if (!order) {
    return (
      <Problem
        heading="Your payment went through"
        body="We're still writing down the details — refresh in a moment, or check the confirmation email on its way to you."
      />
    );
  }

  return (
    <Shell>
      <div style={{ border: `2px solid ${RED}`, background: CREAM }}>
        <div
          style={{
            background: RED,
            padding: '22px 34px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 20,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.6, color: CREAM }}>PICKUP CODE</span>
          <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: 1.5, color: CREAM }}>{order.pickupCode}</span>
        </div>
        <div style={{ padding: '30px 34px 34px' }}>
          <p style={{ fontSize: 20, lineHeight: 1.5, margin: '0 0 26px' }}>
            You&apos;re in! Thank you for placing an order :) Save the pickup code or screenshot this page and
            we&apos;ll see you at pickup!
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 16,
              borderBottom: `2px solid ${RED}`,
              paddingBottom: 12,
            }}
          >
            <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: 1.4 }}>PICKUP</span>
            <span style={{ fontSize: 16, fontWeight: 500, textAlign: 'right' }}>{order.popUp.name}</span>
          </div>
          {order.items.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 16,
                borderBottom: `1.5px solid ${RED_40}`,
                padding: '13px 0',
              }}
            >
              <span style={{ fontSize: 17 }}>
                {item.quantity} × {item.nameSnapshot}
              </span>
              <span style={{ fontSize: 17, fontWeight: 500 }}>{money(item.lineTotalCents)}</span>
            </div>
          ))}
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'baseline',
              borderTop: `2px solid ${RED}`,
              marginTop: 16,
              paddingTop: 16,
            }}
          >
            <span style={{ fontSize: 32, fontWeight: 500 }}>{money(order.totalCents)}</span>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
            <Link
              href="/events"
              style={{
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '14px 28px',
                borderRadius: 100,
                background: RED,
                color: CREAM,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: 1.4,
              }}
            >
              BACK TO EVENTS
            </Link>
          </div>
        </div>
      </div>
    </Shell>
  );
}
