import FeedbackForm from '@/components/features/feedback/FeedbackForm';

export default function FeedbackPage() {
  // width:100% is load-bearing — this is a flex item of the layout's column wrapper, and
  // an auto cross-axis margin suppresses the default stretch, which left the page
  // shrink-wrapped to the form's width instead of the 1180px measure.
  return (
    <div style={{ padding: '32px 44px 96px', maxWidth: 1180, width: '100%', margin: '0 auto', minHeight: '50vh' }}>
      <FeedbackForm />
    </div>
  );
}
