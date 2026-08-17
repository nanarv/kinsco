import type { Metadata } from 'next';
import FeedbackForm from '@/components/features/contact/FeedbackForm';
import { FONT_FAMILY } from '@/lib/theme';

export const metadata: Metadata = {
  title: 'Feedback | Kinsco Cafe',
  description: 'Tell us what you thought of a pastry.',
};

const headingStyle = { fontSize: 32, fontWeight: 700, letterSpacing: -1, margin: '0 0 32px' } as const;

export default function FeedbackPage() {
  return (
    <div
      style={{
        padding: '32px 0 96px',
        width: '100%',
        minHeight: '50vh',
        fontFamily: FONT_FAMILY,
      }}
    >
      <h1 style={headingStyle}>Feedback</h1>
      <FeedbackForm />
    </div>
  );
}
