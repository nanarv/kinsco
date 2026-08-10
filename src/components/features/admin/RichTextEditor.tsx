'use client';

import { useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import TiptapImage from '@tiptap/extension-image';
import { RED, RED_16, DARK_RED, CREAM, FONT_FAMILY } from '@/lib/theme';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  style?: React.CSSProperties;
}

const HIGHLIGHT_COLOR = '#ffe89a';

const TEXT_COLORS = [
  { label: 'Red', value: RED },
  { label: 'Dark red', value: DARK_RED },
  { label: 'Black', value: '#1a1a1a' },
];

// Extends the stock Image node with an `align` attribute so inserted images can be
// left/center/right aligned like any other rich-text image tool. Persisted as
// data-align (read back on load) plus an inline style (so it renders correctly both
// in this editor and on the public pre-order page, which just injects the raw HTML).
const AlignableImage = TiptapImage.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: 'left',
        parseHTML: (element) => element.getAttribute('data-align') || 'left',
        renderHTML: (attributes) => {
          const align = attributes.align || 'left';
          const margin = align === 'center' ? '0 auto' : align === 'right' ? '0 0 0 auto' : '0 auto 0 0';
          return { 'data-align': align, style: `display:block;max-width:100%;height:auto;margin:${margin};` };
        },
      },
    };
  },
});

function ToolbarButton({
  title,
  onClick,
  active,
  disabled,
  children,
}: {
  title: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      // onMouseDown (not onClick) + preventDefault so the editor selection isn't
      // lost to button focus before the command runs against it.
      onMouseDown={(e) => {
        e.preventDefault();
        if (!disabled) onClick();
      }}
      style={{
        border: `1.5px solid ${RED}`,
        background: active ? RED_16 : 'transparent',
        color: RED,
        borderRadius: 4,
        width: 28,
        height: 28,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 13,
        fontWeight: 700,
        fontFamily: FONT_FAMILY,
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        flex: 'none',
      }}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div style={{ width: 1.5, alignSelf: 'stretch', background: RED_16, margin: '0 2px', flex: 'none' }} />;
}

function AlignLeftIcon() {
  return (
    <svg width={14} height={10} viewBox="0 0 14 10" fill="none">
      <line x1="0" y1="1" x2="14" y2="1" stroke={RED} strokeWidth="1.4" />
      <line x1="0" y1="5" x2="8" y2="5" stroke={RED} strokeWidth="1.4" />
      <line x1="0" y1="9" x2="14" y2="9" stroke={RED} strokeWidth="1.4" />
    </svg>
  );
}

function AlignCenterIcon() {
  return (
    <svg width={14} height={10} viewBox="0 0 14 10" fill="none">
      <line x1="0" y1="1" x2="14" y2="1" stroke={RED} strokeWidth="1.4" />
      <line x1="3" y1="5" x2="11" y2="5" stroke={RED} strokeWidth="1.4" />
      <line x1="0" y1="9" x2="14" y2="9" stroke={RED} strokeWidth="1.4" />
    </svg>
  );
}

function AlignRightIcon() {
  return (
    <svg width={14} height={10} viewBox="0 0 14 10" fill="none">
      <line x1="0" y1="1" x2="14" y2="1" stroke={RED} strokeWidth="1.4" />
      <line x1="6" y1="5" x2="14" y2="5" stroke={RED} strokeWidth="1.4" />
      <line x1="0" y1="9" x2="14" y2="9" stroke={RED} strokeWidth="1.4" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 16 16" fill="none">
      <rect x="1" y="6.5" width="7" height="3" rx="1.5" stroke={RED} strokeWidth="1.3" transform="rotate(-45 4.5 8)" />
      <rect x="8" y="6.5" width="7" height="3" rx="1.5" stroke={RED} strokeWidth="1.3" transform="rotate(-45 11.5 8)" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 16 16" fill="none">
      <rect x="1" y="2" width="14" height="12" rx="1.5" stroke={RED} strokeWidth="1.3" />
      <circle cx="5.5" cy="6" r="1.4" stroke={RED} strokeWidth="1.2" />
      <path d="M2 12L6 8L9 11L12 7.5L15 11" stroke={RED} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export default function RichTextEditor({ value, onChange, style }: RichTextEditorProps) {
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank', style: `color:${RED};` },
        },
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      AlignableImage,
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        // .rich-text keeps the editing surface on the same block spacing the public
        // pre-order page uses, so this stays WYSIWYG (see globals.css).
        class: 'rich-text',
        style: `min-height:140px; border:1.5px solid ${RED_16}; border-radius:6px; padding:12px 14px; outline:none; font-size:18px; line-height:1.4; color:${RED}; font-family:${FONT_FAMILY};`,
      },
    },
  });

  if (!editor) return null;

  function handleLink() {
    const existing = editor!.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL', existing ?? 'https://');
    if (url === null) return;
    if (url === '') {
      editor!.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor!.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: formData });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        window.alert(data?.error ?? 'Upload failed');
        return;
      }
      editor!.chain().focus().setImage({ src: data.url }).run();
    } finally {
      setUploading(false);
    }
  }

  const imageActive = editor.isActive('image');
  const imageAlign = editor.getAttributes('image').align;

  return (
    <div style={style}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8, alignItems: 'center' }}>
        <ToolbarButton title="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <span style={{ fontWeight: 700 }}>B</span>
        </ToolbarButton>
        <ToolbarButton title="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <span style={{ fontStyle: 'italic' }}>I</span>
        </ToolbarButton>
        <ToolbarButton title="Strikethrough" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <span style={{ textDecoration: 'line-through' }}>S</span>
        </ToolbarButton>
        <ToolbarButton title="Underline" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <span style={{ textDecoration: 'underline' }}>U</span>
        </ToolbarButton>
        <ToolbarButton title="Bullet list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          •
        </ToolbarButton>

        <Divider />

        <div style={{ position: 'relative' }}>
          <ToolbarButton title="Text color" onClick={() => setColorMenuOpen((o) => !o)}>
            <span style={{ fontWeight: 700 }}>A</span>
          </ToolbarButton>
          {colorMenuOpen && (
            <div
              style={{
                position: 'absolute',
                top: '110%',
                left: 0,
                zIndex: 10,
                display: 'flex',
                gap: 6,
                padding: 6,
                background: CREAM,
                border: `1.5px solid ${RED}`,
                borderRadius: 6,
              }}
            >
              {TEXT_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    editor.chain().focus().setColor(c.value).run();
                    setColorMenuOpen(false);
                  }}
                  style={{ width: 20, height: 20, borderRadius: '50%', background: c.value, border: `1px solid ${RED_16}`, cursor: 'pointer' }}
                />
              ))}
              <button
                type="button"
                title="Clear color"
                onMouseDown={(e) => {
                  e.preventDefault();
                  editor.chain().focus().unsetColor().run();
                  setColorMenuOpen(false);
                }}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: 'transparent',
                  border: `1.5px solid ${RED}`,
                  cursor: 'pointer',
                  fontSize: 10,
                  color: RED,
                  lineHeight: '18px',
                }}
              >
                ×
              </button>
            </div>
          )}
        </div>

        <ToolbarButton
          title="Highlight"
          active={editor.isActive('highlight')}
          onClick={() => editor.chain().focus().toggleHighlight({ color: HIGHLIGHT_COLOR }).run()}
        >
          <span style={{ background: HIGHLIGHT_COLOR, padding: '0 3px', borderRadius: 2 }}>H</span>
        </ToolbarButton>

        <Divider />

        <ToolbarButton title="Align left" active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
          <AlignLeftIcon />
        </ToolbarButton>
        <ToolbarButton title="Align center" active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
          <AlignCenterIcon />
        </ToolbarButton>
        <ToolbarButton title="Align right" active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
          <AlignRightIcon />
        </ToolbarButton>

        <Divider />

        <ToolbarButton title="Link" active={editor.isActive('link')} onClick={handleLink}>
          <LinkIcon />
        </ToolbarButton>

        <ToolbarButton title="Insert image" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
          <ImageIcon />
        </ToolbarButton>
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />

        {imageActive && (
          <>
            <Divider />
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.6, opacity: 0.55, alignSelf: 'center' }}>IMAGE</span>
            <ToolbarButton
              title="Align image left"
              active={imageAlign === 'left'}
              onClick={() => editor.chain().focus().updateAttributes('image', { align: 'left' }).run()}
            >
              <AlignLeftIcon />
            </ToolbarButton>
            <ToolbarButton
              title="Align image center"
              active={imageAlign === 'center'}
              onClick={() => editor.chain().focus().updateAttributes('image', { align: 'center' }).run()}
            >
              <AlignCenterIcon />
            </ToolbarButton>
            <ToolbarButton
              title="Align image right"
              active={imageAlign === 'right'}
              onClick={() => editor.chain().focus().updateAttributes('image', { align: 'right' }).run()}
            >
              <AlignRightIcon />
            </ToolbarButton>
          </>
        )}
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}
