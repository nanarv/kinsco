import type { Metadata } from 'next';
import ContactForm from '@/components/features/contact/ContactForm';
import FeedbackForm from '@/components/features/contact/FeedbackForm';
import FollowRow from '@/components/features/contact/FollowRow';
import { prisma } from '@/lib/prisma';
import { FONT_FAMILY } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'Contact Us | Kinsco Cafe',
  description: 'Work with Kinsco, or tell us what you thought of a pastry.',
};

// The rating form's dropdown is built from the live menu, so a pastry added on the admin
// Menu page can be rated the same day.
export const dynamic = 'force-dynamic';

const headingStyle = { fontSize: 32, fontWeight: 700, letterSpacing: -1, margin: '0 0 32px' } as const;

export default async function ContactPage() {
  // Only what's currently on offer: rating something that can't be ordered any more tells
  // the team nothing they can act on.
  const menuItems = await prisma.menuItem.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
    select: { id: true, name: true },
  });

/* Same ask for name and email, just optional. */
  return (
    <div
      style={{
        padding: '32px 44px 96px',
        maxWidth: 1180,
        width: '100%',
        margin: '0 auto',
        minHeight: '50vh',
        // Stated rather than inherited from body: everything on this page is Helvetica, and
        // the forms set the same stack on their own fields because inputs don't inherit it.
        fontFamily: FONT_FAMILY,
      }}
    >
      <h1 style={headingStyle}>Contact Us</h1>
      {/* The follow links stand in for the site footer, which this page hides (see Footer),
          and ride in the contact form's submit row so they line up with its Send button. */}
      <ContactForm aside={<FollowRow />} />

      <h2 style={{ ...headingStyle, marginTop: 64 }}>Feedback</h2>
      <FeedbackForm menuItems={menuItems} />
    </div>
  );
}
