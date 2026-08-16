import type { Metadata } from 'next';
import FeedbackForm from '@/components/features/contact/FeedbackForm';
import { prisma } from '@/lib/prisma';
import { FONT_FAMILY } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'Feedback | Kinsco Cafe',
  description: 'Tell us what you thought of a pastry.',
};

// The rating form's dropdown is built from the live menu, so a pastry added on the admin
// Menu page can be rated the same day.
export const dynamic = 'force-dynamic';

const headingStyle = { fontSize: 32, fontWeight: 700, letterSpacing: -1, margin: '0 0 32px' } as const;

export default async function FeedbackPage() {
  // Only what's currently on offer: rating something that can't be ordered any more tells
  // the team nothing they can act on.
  const menuItems = await prisma.menuItem.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: { id: true, name: true },
  });

  return (
    <div
      style={{
        padding: '32px 44px 96px',
        maxWidth: 1180,
        width: '100%',
        margin: '0 auto',
        minHeight: '50vh',
        fontFamily: FONT_FAMILY,
      }}
    >
      <h1 style={headingStyle}>Feedback</h1>
      <FeedbackForm menuItems={menuItems} />
    </div>
  );
}