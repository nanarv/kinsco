import PopUpForm from '@/components/admin/PopUpForm';

export default function NewPopUpPage() {
  return (
    <div style={{ padding: '44px', maxWidth: 1180, margin: '0 auto' }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 32px', letterSpacing: -0.5 }}>New pop-up</h1>
      <PopUpForm />
    </div>
  );
}
