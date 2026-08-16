import type { Metadata } from 'next';
import ContactForm from '@/components/features/contact/ContactForm';
import FollowRow from '@/components/features/contact/FollowRow';
import { FONT_FAMILY } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'Contact Us | Kinsco Cafe',
  description: 'Work with Kinsco Cafe, or just say hi. We love hearing from our Kins',
};

const headingStyle = { fontSize: 32, fontWeight: 700, letterSpacing: -1, margin: '0 0 32px' } as const;

export default function ContactPage() {
  // Only what's currently on offer: rating something that can't be ordered any more tells
  // the team nothing they can act on.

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
      <ContactForm aside={<FollowRow />} />

    </div>
  );
}
