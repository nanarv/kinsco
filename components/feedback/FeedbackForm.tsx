'use client';

import { useState } from 'react';
import { RED, CREAM } from '@/lib/theme';

const FEEDBACK_EMAIL = 'hello@kinsco.cafe';

const fieldLabelStyle = { display: 'block', fontSize: 10, fontWeight: 700, letterSpacing: 1.4, marginBottom: 8 } as const;

const fieldInputStyle = {
  width: '100%',
  border: 'none',
  borderBottom: `2px solid ${RED}`,
  outline: 'none',
  background: 'transparent',
  fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
  color: RED,
  padding: '0 0 10px',
} as const;

export default function FeedbackForm() {
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const ready = message.trim().length > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    const subject = `Feedback from ${name.trim() || 'the website'}`;
    const bodyLines = [message.trim(), '', email.trim() ? `Reply to: ${email.trim()}` : null].filter((l) => l !== null);
    const mailto = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
    window.location.href = mailto;
    setSent(true);
  }

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ border: `2px solid ${RED}`, padding: '38px 40px' }}>
        <label style={fieldLabelStyle}>IN YOUR OWN WORDS</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="What did you love, and what should we fix?"
          rows={6}
          style={{ ...fieldInputStyle, fontSize: 28, fontWeight: 500, resize: 'vertical', minHeight: 160 }}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px 40px', marginTop: 36 }}>
          <div>
            <label style={fieldLabelStyle}>NAME — OPTIONAL</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="First and last"
              style={{ ...fieldInputStyle, fontSize: 20, fontWeight: 500 }}
            />
          </div>
          <div>
            <label style={fieldLabelStyle}>EMAIL — ONLY IF YOU WANT A REPLY</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              style={{ ...fieldInputStyle, fontSize: 20, fontWeight: 500 }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap', marginTop: 28 }}>
        <p style={{ fontSize: 16, lineHeight: 1.5, margin: 0, maxWidth: '46ch' }}>
          Feedback is only read by the Kinsco team. We never share your name or email with anyone outside Kinsco.
        </p>
        <button
          type="submit"
          disabled={!ready}
          style={{
            padding: '18px 36px',
            borderRadius: 100,
            border: 'none',
            background: RED,
            color: CREAM,
            fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
            fontSize: 18,
            fontWeight: 700,
            cursor: ready ? 'pointer' : 'not-allowed',
            opacity: ready ? 1 : 0.5,
            flex: 'none',
          }}
        >
          Send feedback
        </button>
      </div>

      {sent && (
        <p style={{ fontSize: 14, marginTop: 16 }}>
          Your email app should have a draft ready to {FEEDBACK_EMAIL} — hit send there to reach us.
        </p>
      )}
    </form>
  );
}
