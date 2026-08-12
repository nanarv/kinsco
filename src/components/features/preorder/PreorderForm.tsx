'use client';

import { useState } from 'react';
import Link from 'next/link';
import { RED, CREAM, RED_40 } from '@/lib/theme';
import { TAX_RATE } from '@/lib/orderConstants';
import type { ResolvedSet } from '@/lib/sets';
import {
  ItemTable,
  PastryRow,
  SetRow,
  money,
  sectionHeadingStyle,
  type PastryRowItem,
} from '@/components/features/preorder/preorderElements';

type MenuItemData = PastryRowItem;

interface CustomerData {
  id: string;
  name: string;
  email: string;
}

interface PreorderFormProps {
  popUp: {
    slug: string;
    name: string;
    preorderIntro: string;
  };
  items: MenuItemData[];
  sets: ResolvedSet[];
  initialCustomer?: CustomerData | null;
}

const EMAIL_RE = /.+@.+\..+/;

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

const QTY_CONTROL_PX = 44;

// The +/− marks are SVG, not text glyphs. As characters ("+", "−") their position
// inside the circle came from font metrics — side bearings and baseline offset, which
// differ per glyph — so they never sat on the button's true center. An SVG drawn around
// the center of its own viewBox is centered by construction, independent of the font.
function IconMinus() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" focusable="false">
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true" focusable="false">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

const qtyCellStyle = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, padding: '18px 20px' } as const;

// The input sits in its own fixed-size box with the field absolutely positioned inside.
// Password-manager extensions inject their icon as a *sibling of the input*; without
// this wrapper that icon became a 4th item in the row and shoved − and + apart. Now
// anything injected lands inside this fixed 44×44 box and cannot move the buttons.
const qtyInputWrapStyle = { position: 'relative', width: QTY_CONTROL_PX, height: QTY_CONTROL_PX, flex: 'none' } as const;

// Tells the common password managers to leave these alone — a quantity stepper is
// never something to autofill. Scoped to the quantity fields only; name/email/card
// inputs below should still autofill normally.
const noAutofillProps = {
  autoComplete: 'off',
  'data-1p-ignore': true,
  'data-lpignore': 'true',
  'data-bwignore': true,
  'data-form-type': 'other',
} as const;

const qtyRoundButtonStyle = {
  width: QTY_CONTROL_PX,
  height: QTY_CONTROL_PX,
  borderRadius: '50%',
  border: `3px solid ${RED}`,
  background: 'transparent',
  color: RED,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  flex: 'none',
  padding: 0,
} as const;

const qtyInputStyle = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  textAlign: 'center',
  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
  fontSize: 34,
  fontWeight: 500,
  // Uniform digit advance width, so "1" and "11" stay centered the same way.
  fontVariantNumeric: 'tabular-nums',
  lineHeight: 1,
  color: RED,
  background: 'transparent',
  border: 'none',
  outline: 'none',
  padding: 0,
} as const;

/** The −/0/+ control used by both the pastry rows and the set rows. */
function QtyStepper({
  value,
  label,
  onBump,
  onInput,
}: {
  value: number;
  label: string;
  onBump: (delta: number) => void;
  onInput: (raw: string) => void;
}) {
  return (
    <div style={qtyCellStyle}>
      <button onClick={() => onBump(-1)} aria-label={`Remove one ${label}`} style={{ ...qtyRoundButtonStyle, opacity: value === 0 ? 0.35 : 1 }}>
        <IconMinus />
      </button>
      <span style={qtyInputWrapStyle}>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={value === 0 ? '' : value}
          onChange={(e) => onInput(e.target.value)}
          placeholder="0"
          aria-label={`Quantity for ${label}`}
          {...noAutofillProps}
          style={qtyInputStyle}
        />
      </span>
      <button onClick={() => onBump(1)} aria-label={`Add one ${label}`} style={qtyRoundButtonStyle}>
        <IconPlus />
      </button>
    </div>
  );
}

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

export default function PreorderForm({ popUp, items, sets, initialCustomer = null }: PreorderFormProps) {
  const [qty, setQty] = useState<Record<string, number>>({});
  const [bundleQty, setBundleQty] = useState<Record<string, number>>({});
  const [name, setName] = useState(initialCustomer?.name ?? '');
  const [email, setEmail] = useState(initialCustomer?.email ?? '');
  const [phone, setPhone] = useState('');

  const [customer, setCustomer] = useState<CustomerData | null>(initialCustomer);
  const [guestConfirmed, setGuestConfirmed] = useState(false);
  const [accountFormMode, setAccountFormMode] = useState<AccountFormMode>('closed');
  const [authPassword, setAuthPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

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

  function bumpSet(id: string, delta: number) {
    setBundleQty((prev) => {
      const next = Math.max(0, Math.min(24, (prev[id] || 0) + delta));
      return { ...prev, [id]: next };
    });
  }

  function setSetQtyFromInput(id: string, raw: string) {
    const digits = raw.replace(/[^0-9]/g, '');
    const next = digits === '' ? 0 : Math.max(0, Math.min(24, parseInt(digits, 10)));
    setBundleQty((prev) => ({ ...prev, [id]: next }));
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
  const chosenSets = sets.filter((s) => (bundleQty[s.id] || 0) > 0);
  const hasSelection = chosen.length > 0 || chosenSets.length > 0;

  const itemSubtotalCents = chosen.reduce((n, it) => n + (qty[it.id] || 0) * it.priceCents, 0);
  const setSubtotalCents = chosenSets.reduce((n, s) => n + (bundleQty[s.id] || 0) * s.priceCents, 0);
  const subtotalCents = itemSubtotalCents + setSubtotalCents;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + taxCents;

  const detailsOk = name.trim().length > 0 && EMAIL_RE.test(email);
  const accountDecided = !!customer || guestConfirmed;
  const ready = hasSelection && detailsOk && accountDecided;

  const missingRequirement = !detailsOk
    ? 'Enter your name and a valid email.'
    : !accountDecided
      ? 'Choose "Continue as guest" or create an account above.'
      : '';

  const lines = hasSelection
    ? [
        ...chosen.map((it) => ({ label: `${qty[it.id]} × ${it.name}`, amount: money((qty[it.id] || 0) * it.priceCents) })),
        ...chosenSets.map((s) => ({ label: `${bundleQty[s.id]} × ${s.name}`, amount: money((bundleQty[s.id] || 0) * s.priceCents) })),
      ]
    : [{ label: 'Nothing selected yet', amount: '—' }];

  // Sets have no order-line concept of their own on the server — expand each
  // chosen set into its underlying menuItemId/quantity pairs and merge with
  // individually-chosen items so /api/orders only ever deals with real MenuItem ids.
  function buildOrderItemsPayload(): { menuItemId: string; quantity: number }[] {
    const totals = new Map<string, number>();
    for (const it of chosen) {
      totals.set(it.id, (totals.get(it.id) || 0) + (qty[it.id] || 0));
    }
    for (const s of chosenSets) {
      const count = bundleQty[s.id] || 0;
      for (const c of s.components) {
        totals.set(c.menuItemId, (totals.get(c.menuItemId) || 0) + c.quantity * count);
      }
    }
    return Array.from(totals.entries()).map(([menuItemId, quantity]) => ({ menuItemId, quantity }));
  }

  async function handleSubmit() {
    if (!ready) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          popUpSlug: popUp.slug,
          customerName: name.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim() || null,
          items: buildOrderItemsPayload(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSubmitError(data?.error ?? 'Something went wrong — please try again.');
        setSubmitting(false);
        return;
      }

      const sessionRes = await fetch(`/api/orders/${data.orderId}/checkout-session`, { method: 'POST' });
      const sessionData = await sessionRes.json().catch(() => null);
      if (!sessionRes.ok || !sessionData?.url) {
        setSubmitError("We couldn't start the payment — please try again.");
        setSubmitting(false);
        return;
      }

      // Leaves the site for Stripe's hosted checkout page, which comes back to
      // /pre-order/confirmation on success. A real navigation, not router.push — the URL
      // is on Stripe's domain. `submitting` is deliberately never cleared here: the
      // button should stay disabled and labelled for the moment before the page unloads,
      // so a second click can't create a second order.
      window.location.href = sessionData.url;
    } catch {
      setSubmitError('Something went wrong — please try again.');
      setSubmitting(false);
    }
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

        {popUp.preorderIntro && (
          <div className="rich-text" style={{ fontSize: 18, lineHeight: 1.4 }} dangerouslySetInnerHTML={{ __html: popUp.preorderIntro }} />
        )}
      </header>

      <section style={{ padding: '0 44px 46px', maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ marginBottom: 22 }}>
          <h2 style={sectionHeadingStyle}>Your Order</h2>
        </div>

        <ItemTable>
          {items.map((it, i) => (
            <PastryRow
              key={it.id}
              item={it}
              index={i}
              trailing={
                <QtyStepper
                  value={qty[it.id] || 0}
                  label={it.name}
                  onBump={(delta) => bump(it.id, delta)}
                  onInput={(raw) => setQtyFromInput(it.id, raw)}
                />
              }
            />
          ))}
          {items.length === 0 && sets.length === 0 && (
            <div style={{ padding: '18px 20px', fontSize: 15, opacity: 0.7 }}>No pastries have been set for this event yet.</div>
          )}
        </ItemTable>
      </section>

      {sets.length > 0 && (
        <section style={{ padding: '0 44px 46px', maxWidth: 1180, margin: '0 auto' }}>
          <div style={{ marginBottom: 18 }}>
            <h2 style={sectionHeadingStyle}>Sets</h2>
          </div>

          <ItemTable>
            {sets.map((s, i) => (
              <SetRow
                key={s.id}
                name={s.name}
                componentsLabel={s.components.map((c) => `${c.quantity} × ${c.name}`).join(', ')}
                priceCents={s.priceCents}
                index={i}
                trailing={
                  <QtyStepper
                    value={bundleQty[s.id] || 0}
                    label={s.name}
                    onBump={(delta) => bumpSet(s.id, delta)}
                    onInput={(raw) => setSetQtyFromInput(s.id, raw)}
                  />
                }
              />
            ))}
          </ItemTable>
        </section>
      )}

      <section style={{ padding: '0 44px 46px', maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.5, margin: 0 }}>Your Details</h2>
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

      <section style={{ padding: '0 44px 40px', maxWidth: 1180, margin: '0 auto' }}>
        <div style={{ marginBottom: 22 }}>
          <h2 style={{ fontSize: 30, fontWeight: 500, letterSpacing: -0.5, margin: 0 }}>Your Order</h2>
        </div>
        <div style={{ background: CREAM, border: `2px solid ${RED}`, padding: '8px 26px 22px' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {lines.map((l, i) => (
              <div
                key={i}
                style={{ display: 'flex', justifyContent: 'space-between', gap: 16, borderBottom: `1.5px solid ${RED_40}`, padding: '13px 0' }}
              >
                <span style={{ fontSize: 17 }}>{l.label}</span>
                <span style={{ fontSize: 17, fontWeight: 500 }}>{l.amount}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0 0', fontSize: 16 }}>
            <span>Subtotal</span>
            <span>{money(subtotalCents)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0 0', fontSize: 16 }}>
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
            <span style={{ fontSize: 32, fontWeight: 500 }}>{money(totalCents)}</span>
          </div>
        </div>

        <div
          style={{
            marginTop: 26,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 32,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
            <button
              onClick={handleSubmit}
              disabled={!ready || submitting}
              style={{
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
              {submitting ? 'TAKING YOU TO STRIPE...' : 'CONTINUE TO PAYMENT'}
            </button>
            {!ready && !submitting && (
              <div style={{ fontSize: 13, opacity: 0.6, textAlign: 'right' }}>{missingRequirement}</div>
            )}
            {submitError && <div style={{ fontSize: 14, color: RED, textAlign: 'right' }}>{submitError}</div>}
          </div>
        </div>
      </section>
    </div>
  );
}
