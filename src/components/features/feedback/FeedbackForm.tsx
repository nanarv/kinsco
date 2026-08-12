'use client';

import { useState } from 'react';
import { RED, CREAM } from '@/lib/theme';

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
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const ready = message.trim().length > 0 && status !== 'sending';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setStatus('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.trim(), name: name.trim(), email: email.trim() }),
      });
      if (!res.ok) throw new Error('Feedback request failed');
      setStatus('sent');
      setMessage('');
      setName('');
      setEmail('');
    } catch {
      setStatus('error');
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ border: `2px solid ${RED}`, borderRadius: 34, padding: '38px 40px' }}>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="What did you love, and what should we fix?"
          rows={6}
          style={{ ...fieldInputStyle, fontSize: 28, fontWeight: 500, resize: 'vertical', minHeight: 160 }}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px 40px', marginTop: 36 }}>
          <div>
            <label style={fieldLabelStyle}>Name (optional)</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="First and last"
              style={{ ...fieldInputStyle, fontSize: 20, fontWeight: 500 }}
            />
          </div>
          <div>
            <label style={fieldLabelStyle}>Email (if you want a reply!)</label>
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
          {status === 'sending' ? 'Sending…' : 'Send feedback'}
        </button>
      </div>

      {status === 'sent' && <p style={{ fontSize: 14, marginTop: 16 }}>Thanks — your feedback has been sent to the Kinsco team.</p>}
      {status === 'error' && (
        <p style={{ fontSize: 14, marginTop: 16 }}>Something went wrong sending your feedback. Please try again in a moment.</p>
      )}
    </form>
  );
}
