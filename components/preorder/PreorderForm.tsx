'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RED, CREAM, RED_40 } from '@/lib/theme';
import { TAX_RATE, MIN_ITEMS } from '@/lib/orderConstants';

interface MenuItemData {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  imagePath: string;
}

interface CustomerData {
  id: string;
  name: string;
  email: string;
}

interface PreorderFormProps {
  popUp: { slug: string; name: string; eventDate: string; eventTime: string; location: string };
  slots: { id: string; label: string }[];
  items: MenuItemData[];
  initialCustomer?: CustomerData | null;
}

const EMAIL_RE = /.+@.+\..+/;

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

const fieldInputStyle = {
  width: '100%',
  border: 'none',
  outline: 'none',
  background: 'transparent',
  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
  fontSize: 18,
  fontWeight: 500,
  color: RED,
  padding: '0 0 4px',
} as const;

const fieldLabelStyle = { display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.4, marginBottom: 5 } as const;

const linkButtonStyle = {
  background: 'none',
  border: 'none',
  padding: 0,
  color: RED,
  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
  fontSize: 15,
  fontWeight: 700,
  textDecoration: 'underline',
  cursor: 'pointer',
} as const;

// 'closed' = showing the guest/create-account/log-in choice; 'signup'/'login' = the
// password-only mini-form is open (name + email are already in the details grid above).
type AccountFormMode = 'closed' | 'signup' | 'login';

export default function PreorderForm({ popUp, slots, items, initialCustomer = null }: PreorderFormProps) {
  const [slotId, setSlotId] = useState<string | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [name, setName] = useState(initialCustomer?.name ?? '');
  const [email, setEmail] = useState(initialCustomer?.email ?? '');
  const [phone, setPhone] = useState('');
  const [card, setCard] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');

  const [customer, setCustomer] = useState<CustomerData | null>(initialCustomer);
  const [guestConfirmed, setGuestConfirmed] = useState(false);
  const [accountFormMode, setAccountFormMode] = useState<AccountFormMode>('closed');
  const [authPassword, setAuthPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    pickupCode: string;
    subtotalCents: number;
    taxCents: number;
    totalCents: number;
  } | null>(null);

  function bump(id: string, delta: number) {
    setQty((prev) => {
      const next = Math.max(0, Math.min(24, (prev[id] || 0) + delta));
      return { ...prev, [id]: next };
    });
  }

  function setQtyFromInput(id: string, raw: string) {
    const digits = raw.replace(/[^0-9]/g, '');
    const next = digits === '' ? 0 : Math.max(0, Math.min(24, parseInt(digits, 10)));
    setQty((prev) => ({ ...prev, [id]: next }));
  }

  async function handleAuthSubmit() {
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const endpoint = accountFormMode === 'signup' ? '/api/customer/signup' : '/api/customer/login';
      const body =
        accountFormMode === 'signup'
          ? { name: name.trim(), email: email.trim(), password: authPassword }
          : { email: email.trim(), password: authPassword };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setAuthError(data?.error ?? 'Something went wrong — please try again.');
        return;
      }
      setCustomer(data.customer);
      setName(data.customer.name);
      setEmail(data.customer.email);
      setAccountFormMode('closed');
      setAuthPassword('');
    } catch {
      setAuthError('Something went wrong — please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLogout() {
    setCustomer(null);
    setGuestConfirmed(false);
    await fetch('/api/customer/logout', { method: 'POST' }).catch(() => {});
  }

  const chosen = items.filter((it) => (qty[it.id] || 0) > 0);
  const totalQuantity = chosen.reduce((n, it) => n + (qty[it.id] || 0), 0);
  const subtotalCents = chosen.reduce((n, it) => n + (qty[it.id] || 0) * it.priceCents, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + taxCents;

  const cardOk = card.length >= 12 && expiry.length >= 4 && cvc.length >= 3;
  const detailsOk = name.trim().length > 0 && EMAIL_RE.test(email);
  const accountDecided = !!customer || guestConfirmed;
  const ready = totalQuantity >= MIN_ITEMS && !!slotId && detailsOk && accountDecided && cardOk;

  const missingRequirement =
    totalQuantity < MIN_ITEMS
      ? `Add at least ${MIN_ITEMS} pastries.`
      : !slotId
        ? 'Choose a pickup window.'
        : !detailsOk
          ? 'Enter your name and a valid email.'
          : !accountDecided
            ? 'Choose "Continue as guest" or create an account above.'
            : !cardOk
              ? 'Fill in your card details.'
              : '';

  const lines = chosen.length
    ? chosen.map((it) => ({ label: `${qty[it.id]} × ${it.name}`, amount: money((qty[it.id] || 0) * it.priceCents) }))
    : [{ label: 'Nothing selected yet', amount: '—' }];

  async function handleSubmit() {
    if (!ready || !slotId) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          popUpSlug: popUp.slug,
          pickupSlotId: slotId,
          customerName: name.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim() || null,
          items: chosen.map((it) => ({ menuItemId: it.id, quantity: qty[it.id] })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSubmitError(data?.error ?? 'Something went wrong — please try again.');
        return;
      }

      const payRes = await fetch(`/api/orders/${data.orderId}/pay`, { method: 'POST' });
      if (!payRes.ok) {
        setSubmitError('Payment failed — please try again.');
        return;
      }

      setConfirmation({
        pickupCode: data.pickupCode,
        subtotalCents: data.subtotalCents,
        taxCents: data.taxCents,
        totalCents: data.totalCents,
      });
    } catch {
      setSubmitError('Something went wrong — please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmation) {
    const firstName = name.trim().split(' ')[0];
    return (
      <div style={{ padding: '80px 44px 120px', maxWidth: 760, margin: '0 auto' }}>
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
            <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: 1.5, color: CREAM }}>{confirmation.pickupCode}</span>
          </div>
          <div style={{ padding: '30px 34px 34px' }}>
            <p style={{ fontSize: 20, lineHeight: 1.5, margin: '0 0 26px' }}>
              Thanks{firstName ? `, ${firstName}` : ''}. Your box is on the list for {popUp.name} on {popUp.eventDate}.
              Save this page or screenshot your pickup code — bring it with you at pickup.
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
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.4 }}>PICKUP</span>
              <span style={{ fontSize: 16, fontWeight: 500, textAlign: 'right' }}>
                {popUp.name} · {slots.find((s) => s.id === slotId)?.label}
              </span>
            </div>
            {lines.map((l, i) => (
              <div
                key={i}
                style={{ display: 'flex', justifyContent: 'space-between', gap: 16, borderBottom: `1.5px solid ${RED_40}`, padding: '13px 0' }}
              >
                <span style={{ fontSize: 17 }}>{l.label}</span>
                <span style={{ fontSize: 17, fontWeight: 500 }}>{l.amount}</span>
              </div>
            ))}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                borderTop: `2px solid ${RED}`,
                marginTop: 16,
                paddingTop: 16,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4 }}>PAID</span>
              <span style={{ fontSize: 32, fontWeight: 500 }}>{money(confirmation.totalCents)}</span>
            </div>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 30 }}>
              <Link
                href="/events"
                style={{
                  textDecoration: 'none',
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
              <button
                onClick={() => setConfirmation(null)}
                style={{
                  padding: '14px 28px',
                  borderRadius: 100,
                  border: `3px solid ${RED}`,
                  background: 'transparent',
                  color: RED,
                  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: 1.4,
                  cursor: 'pointer',
                }}
              >
                CHANGE THIS ORDER
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <header
        style={{
          padding: '56px 44px 52px',
          maxWidth: 1180,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 24,
        }}
      >
        <Link href="/events" style={{ textDecoration: 'none', fontSize: 13, fontWeight: 700, letterSpacing: 1.5 }}>
          ← ALL EVENTS
        </Link>

        <h1 style={{ fontSize: 52, fontWeight: 700, letterSpacing: -1.6, lineHeight: 1.05, margin: 0, maxWidth: '30ch' }}>
          {popUp.name}
        </h1>

        <p style={{ fontSize: 18, lineHeight: 1.15, margin: 0, maxWidth: '68ch' }}>
          Kinsco is a Chicago-based bakery built by students, reimagining everyday pastries through unique flavors.
          Our pastries are designed to be shared, bringing people together through food, culture, and experience.
        </p>

        <p style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.15, margin: 0 }}>Pre-order now to secure your favorites.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.15 }}>Kinsco&apos;s Pre-order Policies</div>
          <ul style={{ margin: 0, paddingLeft: 20, fontSize: 18, lineHeight: 1.15, maxWidth: '68ch', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <li>Please arrive before the final pick-up time. Orders not picked up within the window may be forfeited.</li>
            <li>All sales are final. No refunds or cancellations.</li>
            <li>Enjoy your pastries. We hope you love every bite, and thank you for supporting Kinsco.</li>
          </ul>
        </div>
      </header>

      <section style={{ padding: '0 44px 46px', maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ marginBottom: 18 }}>
          <h2 style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.5, margin: 0 }}>Pickup window</h2>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {slots.map((s) => {
            const active = slotId === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSlotId(s.id)}
                style={{
                  padding: '13px 22px',
                  borderRadius: 100,
                  border: `3px solid ${RED}`,
                  background: active ? RED : 'transparent',
                  color: active ? CREAM : RED,
                  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                  fontSize: 15,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'background 0.2s ease, color 0.2s ease',
                }}
              >
                {s.label}
              </button>
            );
          })}
          {slots.length === 0 && <div style={{ fontSize: 15, opacity: 0.7 }}>No pickup windows have been set for this event yet.</div>}
        </div>

        <div style={{ fontSize: 18, lineHeight: 1.15, maxWidth: '68ch', marginTop: 24 }}>
          <div>
            <span style={{ fontWeight: 700 }}>Date:</span> {popUp.eventDate}
          </div>
          <div>
            <span style={{ fontWeight: 700 }}>Pick-Up Time:</span> {popUp.eventTime}
          </div>
          <div>
            <span style={{ fontWeight: 700 }}>Location:</span> {popUp.location}
          </div>
          <div>Pre-orders are held for the full pickup window. In-store orders available until close or sold out.</div>
        </div>
      </section>

      <section style={{ padding: '0 44px 46px', maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ marginBottom: 18 }}>
          <h2 style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.5, margin: 0 }}>Choose pastries</h2>
        </div>

        <div style={{ border: `2px solid ${RED}` }}>
          {items.map((it, i) => {
            const q = qty[it.id] || 0;
            return (
              <div
                key={it.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '130px 1fr 210px',
                  borderTop: i === 0 ? 'none' : `2px solid ${RED}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '18px 14px', borderRight: `2px solid ${RED}` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.imagePath} alt="" style={{ width: 82, height: 82, objectFit: 'contain', display: 'block' }} />
                </div>
                <div style={{ padding: '18px 26px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 5, borderRight: `2px solid ${RED}`, minWidth: 0 }}>
                  <div style={{ fontSize: 21, fontWeight: 500, letterSpacing: -0.3 }}>{it.name}</div>
                  <div style={{ fontSize: 14, lineHeight: 1.4, maxWidth: '54ch' }}>{it.description}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 0.5, marginTop: 3 }}>{money(it.priceCents)} each</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '18px 20px' }}>
                  <button
                    onClick={() => bump(it.id, -1)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      border: `3px solid ${RED}`,
                      background: 'transparent',
                      color: RED,
                      fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                      fontSize: 22,
                      fontWeight: 500,
                      lineHeight: 1,
                      cursor: 'pointer',
                      flex: 'none',
                      opacity: q === 0 ? 0.35 : 1,
                    }}
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={q === 0 ? '' : q}
                    onChange={(e) => setQtyFromInput(it.id, e.target.value)}
                    placeholder="0"
                    aria-label={`Quantity for ${it.name}`}
                    style={{
                      width: 44,
                      minWidth: 44,
                      textAlign: 'center',
                      fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                      fontSize: 34,
                      fontWeight: 500,
                      lineHeight: 1,
                      color: RED,
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      padding: 0,
                    }}
                  />
                  <button
                    onClick={() => bump(it.id, 1)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: '50%',
                      border: `3px solid ${RED}`,
                      background: 'transparent',
                      color: RED,
                      fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                      fontSize: 22,
                      fontWeight: 500,
                      lineHeight: 1,
                      cursor: 'pointer',
                      flex: 'none',
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, marginTop: 20, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 14 }}>Minimum {MIN_ITEMS} pastries. Boxes of six get a Kinsco sticker.</div>
        </div>
      </section>

      <section style={{ padding: '0 44px 46px', maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.5, margin: 0 }}>Your details</h2>
        </div>
        <div style={{ border: `2px solid ${RED}`, padding: '6px 26px 22px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0 32px' }}>
            <div style={{ borderBottom: `2px solid ${RED}`, padding: '18px 0 8px' }}>
              <label style={fieldLabelStyle}>NAME</label>
              <input style={fieldInputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="First and last" />
            </div>
            <div style={{ borderBottom: `2px solid ${RED}`, padding: '18px 0 8px' }}>
              <label style={fieldLabelStyle}>EMAIL</label>
              <input
                style={fieldInputStyle}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
              />
            </div>
            <div style={{ borderBottom: `2px solid ${RED}`, padding: '18px 0 8px' }}>
              <label style={fieldLabelStyle}>PHONE — FOR PICKUP TEXTS</label>
              <input
                style={fieldInputStyle}
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(312) 000-0000"
              />
            </div>
          </div>

          {customer ? (
            <div style={{ padding: '18px 0 4px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 15 }}>
                Logged in as <strong>{customer.name}</strong>
              </span>
              <button onClick={handleLogout} style={linkButtonStyle}>
                Log out
              </button>
            </div>
          ) : guestConfirmed ? (
            <div style={{ padding: '18px 0 4px', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 15, opacity: 0.75 }}>Continuing as guest.</span>
              <button onClick={() => setGuestConfirmed(false)} style={linkButtonStyle}>
                Change
              </button>
            </div>
          ) : accountFormMode === 'closed' ? (
            <div style={{ padding: '20px 0 4px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <button
                  onClick={() => setGuestConfirmed(true)}
                  disabled={!detailsOk}
                  style={{
                    padding: '13px 24px',
                    borderRadius: 100,
                    border: `3px solid ${RED}`,
                    background: 'transparent',
                    color: RED,
                    fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: 1.2,
                    cursor: detailsOk ? 'pointer' : 'not-allowed',
                    opacity: detailsOk ? 1 : 0.4,
                  }}
                >
                  CONTINUE AS GUEST
                </button>
                <button
                  onClick={() => setAccountFormMode('signup')}
                  disabled={!detailsOk}
                  style={{
                    padding: '13px 24px',
                    borderRadius: 100,
                    border: `3px solid ${RED}`,
                    background: detailsOk ? RED : 'transparent',
                    color: detailsOk ? CREAM : RED,
                    fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: 1.2,
                    cursor: detailsOk ? 'pointer' : 'not-allowed',
                    opacity: detailsOk ? 1 : 0.4,
                  }}
                >
                  CREATE ACCOUNT
                </button>
              </div>
              <button onClick={() => setAccountFormMode('login')} style={{ ...linkButtonStyle, fontSize: 14 }}>
                Already have an account? Log in
              </button>
            </div>
          ) : (
            <div style={{ padding: '20px 0 4px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0 }}>
              <div style={{ width: '100%', maxWidth: 320 }}>
                <label style={fieldLabelStyle}>PASSWORD</label>
                <input
                  style={{ ...fieldInputStyle, borderBottom: `2px solid ${RED}`, padding: '0 0 8px' }}
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder={accountFormMode === 'signup' ? 'At least 8 characters' : 'Your password'}
                  autoFocus
                />
              </div>
              {authError && <div style={{ fontSize: 13, color: RED, marginTop: 10 }}>{authError}</div>}
              <div style={{ display: 'flex', gap: 18, marginTop: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={handleAuthSubmit}
                  disabled={authSubmitting || !detailsOk}
                  style={{
                    padding: '11px 24px',
                    borderRadius: 100,
                    border: `3px solid ${RED}`,
                    background: RED,
                    color: CREAM,
                    fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: 1.2,
                    cursor: authSubmitting ? 'not-allowed' : 'pointer',
                    opacity: authSubmitting ? 0.6 : 1,
                  }}
                >
                  {authSubmitting ? '...' : accountFormMode === 'signup' ? 'CREATE ACCOUNT' : 'LOG IN'}
                </button>
                <button
                  onClick={() => {
                    setAccountFormMode('closed');
                    setAuthError(null);
                    setAuthPassword('');
                  }}
                  style={linkButtonStyle}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section
        style={{
          padding: '0 44px 40px',
          maxWidth: 1180,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: '1.05fr 1fr',
          gap: 44,
          alignItems: 'start',
        }}
      >
        <div>
          <div style={{ marginBottom: 22 }}>
            <h2 style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.5, margin: 0 }}>Payment</h2>
          </div>
          <div style={{ border: `2px solid ${RED}`, padding: '6px 26px 22px' }}>
            <div style={{ borderBottom: `2px solid ${RED}`, padding: '18px 0 8px' }}>
              <label style={fieldLabelStyle}>CARD NUMBER</label>
              <input style={fieldInputStyle} value={card} onChange={(e) => setCard(e.target.value)} placeholder="0000 0000 0000 0000" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              <div style={{ padding: '18px 0 0' }}>
                <label style={fieldLabelStyle}>EXPIRY</label>
                <input style={fieldInputStyle} value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="MM / YY" />
              </div>
              <div style={{ padding: '18px 0 0' }}>
                <label style={fieldLabelStyle}>CVC</label>
                <input style={fieldInputStyle} value={cvc} onChange={(e) => setCvc(e.target.value)} placeholder="000" />
              </div>
            </div>
          </div>
          <button
            onClick={handleSubmit}
            disabled={!ready || submitting}
            style={{
              marginTop: 52,
              padding: '19px 42px',
              borderRadius: 100,
              border: `3px solid ${RED}`,
              background: ready ? RED : 'transparent',
              color: ready ? CREAM : RED,
              opacity: ready ? 1 : 0.5,
              fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: 1.6,
              cursor: ready && !submitting ? 'pointer' : 'not-allowed',
              transition: 'background 0.2s ease, color 0.2s ease, opacity 0.2s ease',
            }}
          >
            {submitting ? 'PLACING ORDER...' : 'PLACE PRE-ORDER'}
          </button>
          {!ready && !submitting && (
            <div style={{ fontSize: 13, opacity: 0.6, marginTop: 12 }}>{missingRequirement}</div>
          )}
          {submitError && <div style={{ fontSize: 14, color: RED, marginTop: 12 }}>{submitError}</div>}
        </div>

        <div>
          <div style={{ marginBottom: 22 }}>
            <h2 style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.5, margin: 0 }}>Your order</h2>
          </div>
          <div style={{ background: CREAM, border: `2px solid ${RED}`, padding: '8px 26px 22px' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {lines.map((l, i) => (
                <div
                  key={i}
                  style={{ display: 'flex', justifyContent: 'space-between', gap: 16, borderBottom: `1.5px solid ${RED_40}`, padding: '12px 0' }}
                >
                  <span style={{ fontSize: 16 }}>{l.label}</span>
                  <span style={{ fontSize: 16, fontWeight: 500 }}>{l.amount}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0 0', fontSize: 15 }}>
              <span>Subtotal</span>
              <span>{money(subtotalCents)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0 0', fontSize: 15 }}>
              <span>Tax</span>
              <span>{money(taxCents)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                borderTop: `2px solid ${RED}`,
                marginTop: 14,
                paddingTop: 14,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1.4 }}>TOTAL</span>
              <span style={{ fontSize: 30, fontWeight: 500 }}>{money(totalCents)}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
