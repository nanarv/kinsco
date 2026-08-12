'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { RED } from '@/lib/theme';

/**
 * The gallery's only public interaction. Count and state are read straight from the
 * props on every render rather than copied into state: the limit is gallery-wide, so a
 * vote here has to dim every other card too, and that only arrives with the refreshed
 * server data. (Seeded state would keep showing the values it mounted with.)
 *
 * `voted` is the one cookie today's vote went to; `spent` is every card once it's gone.
 */
export default function UpvoteButton({
  id,
  count,
  voted,
  spent,
}: {
  id: string;
  count: number;
  voted: boolean;
  spent: boolean;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [note, setNote] = useState<string | null>(null);

  const busy = saving || refreshing;

  async function vote() {
    setSaving(true);
    setNote(null);
    try {
      const res = await fetch(`/api/gallery/${id}/vote`, { method: 'POST' });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setNote(typeof body?.error === 'string' ? body.error : 'That vote didn’t save — try again.');
      }
      // Refresh either way: a rejection usually means this browser's vote went
      // somewhere else already, and the whole grid should say so.
      startTransition(() => router.refresh());
    } catch {
      setNote('That vote didn’t save — try again.');
    } finally {
      setSaving(false);
    }
  }

  const title = voted
    ? 'That’s where today’s upvote went — you get another tomorrow.'
    : spent
      ? 'One upvote a day, for the whole gallery — come back tomorrow.'
      : 'Upvote this cookie';

  return (
    <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'baseline', gap: 8 }}>
      {note && (
        <span style={{ textTransform: 'none', letterSpacing: 0, opacity: 0.6, fontSize: 11 }}>{note}</span>
      )}
      <button
        onClick={vote}
        disabled={voted || spent || busy}
        aria-pressed={voted}
        aria-label={`${count} ${count === 1 ? 'vote' : 'votes'}${voted ? ' — today’s upvote went here' : spent ? ' — today’s upvote is used' : ' — upvote this cookie'}`}
        title={title}
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          color: RED,
          font: 'inherit',
          letterSpacing: 'inherit',
          textTransform: 'inherit',
          // Three states, one weight of type: the cookie that got the vote keeps a
          // filled arrow at full strength, the rest recede once the vote is gone.
          opacity: busy ? 0.4 : voted ? 1 : spent ? 0.35 : 0.8,
          cursor: voted || spent || busy ? 'default' : 'pointer',
          display: 'flex',
          alignItems: 'baseline',
          gap: 5,
        }}
      >
        <span aria-hidden style={{ fontSize: 10 }}>{voted ? '▲' : '△'}</span>
        <span>{count}</span>
      </button>
    </span>
  );
}
