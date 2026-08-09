import PopUpForm from '@/components/features/admin/PopUpForm';

export default function NewPopUpPage() {
  return (
    <div style={{ padding: '28px', maxWidth: 1180, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 20px', letterSpacing: -0.5 }}>New event</h1>
      <PopUpForm />
    </div>
  );
}
