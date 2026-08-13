'use client';

import { useState } from 'react';
import { RED, CREAM, RED_40 } from '@/lib/theme';
import {
  contactFieldsRowStyle,
  fieldInputStyle,
  fieldLabelStyle,
  footerRowStyle,
  formBoxStyle,
  statusNoteStyle,
  submitButtonStyle,
} from './formStyles';

const EMAIL_RE = /.+@.+\..+/;

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export interface FeedbackMenuItem {
  id: string;
  name: string;
}

/** The secondary form: a score on one pastry, with the note and the contact details both
 * optional. What's required is the pair that makes a rating mean anything — which item,
 * and what out of ten. */
export default function FeedbackForm({ menuItems }: { menuItems: FeedbackMenuItem[] }) {
  const [menuItemId, setMenuItemId] = useState('');
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  // An email that's been typed but isn't an address yet blocks the send, even though
  // leaving the field empty doesn't — otherwise a typo silently costs someone their reply.
  const emailOk = email.trim().length === 0 || EMAIL_RE.test(email.trim());
  const ready = menuItemId !== '' && rating !== null && emailOk && status !== 'sending';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setStatus('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'feedback',
          menuItemId,
          rating,
          message: message.trim(),
          name: name.trim(),
          email: email.trim(),
        }),
      });
      if (!res.ok) throw new Error('Feedback request failed');
      setStatus('sent');
      setMenuItemId('');
      setRating(null);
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
        <label style={fieldLabelStyle} htmlFor="feedback-item">
          Which one?
        </label>
        <select
          id="feedback-item"
          value={menuItemId}
          onChange={(e) => setMenuItemId(e.target.value)}
          required
          style={{ ...fieldInputStyle, fontSize: 22, fontWeight: 500, borderRadius: 0, cursor: 'pointer' }}
        >
          <option value="">Choose a pastry…</option>
          {menuItems.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        {/*
          Ten toggles rather than a slider or a number field: the score is the whole point
          of this section, and a row of taps records it in one gesture. aria-pressed carries
          the state to a screen reader, and the group's label says what the row is for —
          the numerals alone wouldn't.
        */}
        <div style={{ marginTop: 34 }}>
          <span style={fieldLabelStyle} id="feedback-rating-label">
            Out of 10
          </span>
          <div role="group" aria-labelledby="feedback-rating-label" style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {SCORES.map((score) => {
              const picked = rating === score;
              return (
                <button
                  key={score}
                  type="button"
                  onClick={() => setRating(score)}
                  aria-pressed={picked}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 100,
                    border: `2px solid ${picked ? RED : RED_40}`,
                    background: picked ? RED : 'transparent',
                    color: picked ? CREAM : RED,
                    fontSize: 16,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {score}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ marginTop: 34 }}>
          <label style={fieldLabelStyle} htmlFor="feedback-message">
            Anything else? (optional)
          </label>
          <textarea
            id="feedback-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="What did you love, and what should we fix?"
            rows={4}
            style={{ ...fieldInputStyle, fontSize: 22, fontWeight: 500, resize: 'vertical', minHeight: 110 }}
          />
        </div>

        <div style={contactFieldsRowStyle}>
          <div>
            <label style={fieldLabelStyle} htmlFor="feedback-name">
              Name (optional)
            </label>
            <input
              id="feedback-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="First and last"
              style={{ ...fieldInputStyle, fontSize: 20, fontWeight: 500 }}
            />
          </div>
          <div>
            <label style={fieldLabelStyle} htmlFor="feedback-email">
              Email (if you want a reply!)
            </label>
            <input
              id="feedback-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              style={{ ...fieldInputStyle, fontSize: 20, fontWeight: 500 }}
            />
          </div>
        </div>
      </div>

      <div style={footerRowStyle}>
        <button type="submit" disabled={!ready} style={submitButtonStyle(ready)}>
          {status === 'sending' ? 'Sending…' : 'Send'}
        </button>
      </div>

      {status === 'sent' && <p style={statusNoteStyle}>Thanks — your rating is with the Kinsco team.</p>}
      {status === 'error' && (
        <p style={statusNoteStyle}>Something went wrong sending your feedback. Please try again in a moment.</p>
      )}
    </form>
  );
}
