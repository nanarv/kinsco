'use client';

import { useEffect, useRef } from 'react';
import { RED, RED_16 } from '@/lib/theme';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  style?: React.CSSProperties;
}

function ToolbarButton({ label, title, onClick }: { label: string; title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      // onMouseDown (not onClick) + preventDefault so the contentEditable selection
      // isn't lost before execCommand runs against it.
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      style={{
        border: `1.5px solid ${RED}`,
        background: 'transparent',
        color: RED,
        borderRadius: 4,
        width: 28,
        height: 28,
        fontSize: 13,
        fontWeight: 700,
        fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  );
}

// Minimal contentEditable rich-text field — bold/underline/bullet list only, via
// document.execCommand. Deliberately not a full editor library: the only formatting
// this content ever needs is what the pre-order intro copy already used (a bold line,
// a bullet list), so a toolbar library would be a lot of dependency for little gain.
export default function RichTextEditor({ value, onChange, style }: RichTextEditorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

  // Set innerHTML once on mount only — re-syncing on every `value` change would reset
  // the cursor position mid-typing, since React doesn't diff contentEditable children.
  useEffect(() => {
    if (ref.current && !initialized.current) {
      ref.current.innerHTML = value;
      initialized.current = true;
    }
  }, [value]);

  function exec(command: string) {
    document.execCommand(command);
    if (ref.current) onChange(ref.current.innerHTML);
    ref.current?.focus();
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        <ToolbarButton label="B" title="Bold" onClick={() => exec('bold')} />
        <ToolbarButton label="U" title="Underline" onClick={() => exec('underline')} />
        <ToolbarButton label="•" title="Bullet list" onClick={() => exec('insertUnorderedList')} />
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        style={{
          minHeight: 140,
          border: `1.5px solid ${RED_16}`,
          borderRadius: 6,
          padding: '12px 14px',
          outline: 'none',
          fontSize: 18,
          lineHeight: 1.4,
          color: RED,
          fontFamily: 'Helvetica Neue, Helvetica, Arial, sans-serif',
          ...style,
        }}
      />
    </div>
  );
}
