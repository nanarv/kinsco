import FeedbackForm from '@/components/feedback/FeedbackForm';
import { RED } from '@/lib/theme';

export default function FeedbackPage() {
  return (
    <div style={{ padding: '56px 44px 96px', maxWidth: 1180, margin: '0 auto', minHeight: '50vh' }}>
      <h1 style={{ fontSize: 52, fontWeight: 700, margin: '0 0 32px', letterSpacing: -1, color: RED }}>Tell us more</h1>
      <FeedbackForm />
    </div>
  );
}
