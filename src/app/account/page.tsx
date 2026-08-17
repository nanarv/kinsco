import type { Metadata } from 'next';
import Link from 'next/link';
import { RED, TEXT_MEASURE } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'Account | Kinsco Cafe',
  description: 'Accounts and order history are on the way.',
};

/**
 * A placeholder, on purpose. The nav needs an Account item and the feature isn't built, and
 * the two honest options are a link to a page that says so or no link at all — not a link
 * that 404s. Customers already exist in the database (they can sign up during checkout, see
 * PO-5), so this is the page that grows into their order history.
 */
export default function AccountPage() {
  return (
    <div style={{ maxWidth: TEXT_MEASURE, margin: '0 auto', padding: '38px 0 96px', color: RED }}>
      <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: -1, margin: '0 0 14px' }}>Account</h1>
      <p style={{ fontSize: 19, lineHeight: 1.35, margin: '0 0 26px' }}>
        Accounts and order history aren&apos;t built yet. You don&apos;t need one to order — pre-orders take
        your name and email at checkout, and your pickup code arrives by email.
      </p>
      <Link href="/events" style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1.5 }}>
        ← WHERE TO FIND US NEXT
      </Link>
    </div>
  );
}
