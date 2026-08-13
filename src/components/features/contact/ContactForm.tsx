'use client';

import { useState } from 'react';
import {
  contactFieldsRowStyle,
  fieldInputStyle,
  fieldLabelStyle,
  footerRowStyle,
  formBoxStyle,
  statusNoteStyle,
  submitButtonStyle,
} from './formStyles';

// Loose on purpose — it only has to catch a typo, and the server checks the same shape
// before it tries to use the address as a reply-to.
const EMAIL_RE = /.+@.+\..+/;

/** The page's primary form: someone with a proposal, not a review. Name and email are
 * both required here — a collaboration offer with no way to answer it is dead on
 * arrival, unlike the feedback below, which is worth having anonymously.
 *
 * `aside` fills the empty left half of the submit row — the page puts the follow links
 * there so they sit on the same line as the Send button instead of below it. */
export default function ContactForm({ aside }: { aside?: React.ReactNode }) {
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const ready =
    message.trim().length > 0 && name.trim().length > 0 && EMAIL_RE.test(email.trim()) && status !== 'sending';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setStatus('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'contact', message: message.trim(), name: name.trim(), email: email.trim() }),
      });
      if (!res.ok) throw new Error('Contact request failed');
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
      <div style={formBoxStyle}>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can we work together?"
          aria-label="How can we work together?"
          rows={6}
          style={{ ...fieldInputStyle, fontSize: 28, fontWeight: 500, resize: 'vertical', minHeight: 160 }}
        />

        <div style={contactFieldsRowStyle}>
          <div>
            <label style={fieldLabelStyle} htmlFor="contact-name">
              Name
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="First and last"
              style={{ ...fieldInputStyle, fontSize: 20, fontWeight: 500 }}
            />
          </div>
          <div>
            <label style={fieldLabelStyle} htmlFor="contact-email">
              Email
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              style={{ ...fieldInputStyle, fontSize: 20, fontWeight: 500 }}
            />
          </div>
        </div>
      </div>

      <div style={{ ...footerRowStyle, justifyContent: aside ? 'space-between' : 'flex-end' }}>
        {aside}
        <button type="submit" disabled={!ready} style={submitButtonStyle(ready)}>
          {status === 'sending' ? 'Sending…' : 'Send'}
        </button>
      </div>

      {status === 'sent' && <p style={statusNoteStyle}>Thanks — your message is with the Kinsco team.</p>}
      {status === 'error' && (
        <p style={statusNoteStyle}>Something went wrong sending your message. Please try again in a moment.</p>
      )}
    </form>
  );
}
