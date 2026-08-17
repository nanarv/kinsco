'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CREAM, DARK_RED, RED, RED_12, RED_16, UI_SIZE, UI_TEXT } from '@/lib/theme';

/** One event currently taking pre-orders, as served by preorder.kinscocafe.com's public events API. */
type OpenEvent = { slug: string; name: string; eventDate: string; location: string };

const PUBLIC_EVENTS_URL = 'https://preorder.kinscocafe.com/api/public/events';

/*
 * Routes with no nav. `/` is the door — a threshold meant to hold nothing but the wordmark,
 * and the zoom into town fills the window, so a row of links would ride over the animation.
 * Everything under `/admin` has its own nav bar directly below this one, and two rows of
 * links a few pixels apart — each with an "Events" — is worse than one.
 *
 * The check lives here rather than in the layout because a server layout can't read the
 * pathname; same reason the footer is a client component.
 */
function navHiddenOn(pathname: string): boolean {
  return pathname === '/' || pathname === '/admin' || pathname.startsWith('/admin/');
}

/** The plain links, in the order they read. Events is separate — it carries the dropdown. */
const LINKS = [{ href: '/cookie-factory', label: 'Cookie Factory' }];

export default function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState<OpenEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  /*
   * Loaded the first time the menu opens, then kept — a second hover shouldn't re-hit the
   * database. `events !== null` is the "already have it" test rather than a separate flag,
   * so there's one thing to keep true instead of two.
   */
  const load = useCallback(async () => {
    if (events) return;
    try {
      const res = await fetch(PUBLIC_EVENTS_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const data: { events?: (OpenEvent & { status: string })[] } = await res.json();
      setEvents((data.events ?? []).filter((e) => e.status === 'open'));
      setFailed(false);
    } catch {
      // The dropdown is a shortcut, not the only route in: on failure it says so and points
      // at /events, which reads the same rows server-side.
      setFailed(true);
    }
  }, [events]);

  /*
   * How long the menu stays up after the pointer leaves. Without it, the 12px between the
   * caret and the panel is enough to close the menu on the way down to a box — the pointer is
   * briefly over neither. The gap is bridged below as well (.sn-menu::before), so this is
   * really for overshooting the panel's edge on the way to a box.
   */
  const LINGER_MS = 200;
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // These two are useCallback'd because the Escape/outside-click effect below depends on
  // `hide`: as plain functions they'd be new objects every render, and the effect would tear
  // down and re-attach both document listeners on each one.
  const cancelClose = useCallback(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);

  const hide = useCallback(() => {
    cancelClose();
    setOpen(false);
  }, [cancelClose]);

  function show() {
    cancelClose();
    setOpen(true);
    void load();
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), LINGER_MS);
  }

  // A pending close outliving the component would fire setState on something unmounted.
  useEffect(() => cancelClose, [cancelClose]);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') hide();
    }
    // pointerdown, not click: closes on the press, so the menu is gone before whatever was
    // underneath it reacts.
    function onPointerDown(e: PointerEvent) {
      if (!wrap.current?.contains(e.target as Node)) hide();
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, hide]);

  if (navHiddenOn(pathname)) return null;

  return (
    <div
      style={{
        // The row this sits in is stretched across the window to line its right edge up with
        // the page column, so the empty part of it must not swallow clicks meant for the
        // mascot behind it — see TopNav.
        pointerEvents: 'auto',
        display: 'flex',
        alignItems: 'center',
        // 28, as the original nav had it.
        gap: 28,
      }}
    >
      <style>{`
        /* "sn-" is this component's prefix (site nav) — plain CSS, no library. It's here
           rather than inline because inline styles can't express :hover or :focus-visible. */
        /*
          The nav this site used to have, restored from 3c4eb7f (9 Aug), the last commit
          before the links were removed and the bar became the mascot on its own: 15px at
          weight 500, title case, and no tracking of its own so it takes the site's. Medium
          rather than bold is what makes it read as navigation instead of as a heading.
        */
        .sn-link {
          font-size: ${UI_SIZE.nav}px;
          font-weight: ${UI_TEXT.fontWeight};
          letter-spacing: ${UI_TEXT.letterSpacing};
          color: ${RED};
          white-space: nowrap;
          /* Also from the original: the current page is underlined, and every other link
             carries the same border in transparent so nothing shifts as you move between
             them. aria-current does double duty — it draws the line and tells a screen
             reader the same thing the line tells everyone else. */
          border-bottom: 2px solid transparent;
          padding-bottom: 2px;
        }
        .sn-link[aria-current="page"] { border-bottom-color: ${RED}; }
        .sn-link:hover { color: ${DARK_RED}; }
        .sn-link:focus-visible, .sn-caret:focus-visible {
          outline: 3px solid ${RED}; outline-offset: 4px; border-radius: 4px;
        }

        /* The caret is the door page's idiom: a square rotated 45° with two of its four
           borders drawn, so the one remaining corner points down. */
        .sn-caret {
          display: flex; align-items: center; justify-content: center;
          width: 20px; height: 20px; padding: 0;
          border: none; background: none; cursor: pointer;
        }
        /* The nudge comes before the rotation so it stays vertical in both states — applied
           after, it rides the 45°/225° frame and the open caret drifts off-centre. */
        /* 1.5px to sit with the medium-weight word beside it; 2px out-weighed it. */
        .sn-caret span {
          display: block; width: 6px; height: 6px;
          border-right: 2px solid ${RED}; border-bottom: 2px solid ${RED};
          transform: translateY(-2px) rotate(45deg);
          transition: transform .18s ease;
        }
        .sn-caret[aria-expanded="true"] span { transform: translateY(1px) rotate(225deg); }

        /* Each event is its own box, so the panel reads as a small stack of cards rather
           than a list of menu rows. 1.5px inside the panel's 2px, so the nesting is legible
           as hierarchy instead of two identical rules meeting. */
        .sn-event {
          display: block; border: 1.5px solid ${RED}; border-radius: 14px;
          padding: 12px 14px; background: ${CREAM};
          transition: background .15s ease, transform .15s ease;
        }
        .sn-event:hover { background: ${RED_12}; transform: translate(-1px, -1px); }
        .sn-event:focus-visible { outline: 3px solid ${RED}; outline-offset: 3px; }

        /* Bridges the gap between the caret and the panel with an invisible strip, so a
           pointer travelling down to a box is never over neither of them. Without it the
           menu starts closing the moment you set off towards the thing you want to click. */
        .sn-menu::before {
          content: ''; position: absolute; left: 0; right: 0; top: -14px; height: 14px;
        }
      `}</style>

      <div
        ref={wrap}
        onMouseEnter={show}
        onMouseLeave={scheduleClose}
        style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 4 }}
      >
        {/* A link *and* a trigger: the word goes to the events page, the caret beside it
            opens the shortlist. Hanging the menu off the word itself would mean the only way
            to reach /events is to not want the menu. */}
        <Link href="/events" className="sn-link" aria-current={pathname === '/events' ? 'page' : undefined}>
          Events
        </Link>
        <button
          type="button"
          className="sn-caret"
          aria-expanded={open}
          aria-controls="sn-events-menu"
          aria-label={open ? 'Hide events with open pre-orders' : 'Show events with open pre-orders'}
          onClick={() => (open ? hide() : show())}
        >
          <span aria-hidden="true" />
        </button>

        {open && (
          <div
            id="sn-events-menu"
            /*
              Closes on any click inside, which in a panel made entirely of links means: on
              navigating away. This component lives in the layout and survives the page
              change, so without it the menu would still be hanging open over the page it
              just sent you to. Handled here rather than in an effect watching the pathname —
              the close belongs to the click, and React would rather not have state set from
              an effect (react-hooks/set-state-in-effect).
            */
            onClick={hide}
            className="sn-menu"
            style={{
              position: 'absolute',
              top: 'calc(100% + 12px)',
              /*
                Hung from the left edge of the word, so it reads as belonging to it. Events is
                the leftmost item of a row that ends EDGE_INSET from the window, and the two
                links after it are wider than the 320px panel's overhang, so it always ends
                short of the window edge. Measured at 1000/1306/1440/1920.
              */
              left: 0,
              width: 320,
              border: `2px solid ${RED}`,
              borderRadius: 22,
              background: CREAM,
              padding: 16,
              boxShadow: `8px 10px 0 ${RED_16}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {/* Title case, matching the status pill on the event cards themselves. Set like
                everything else here — size alone is enough to make it read as the heading of
                the panel, without a second weight in a 320px box. */}
            <div style={{ fontSize: 12, ...UI_TEXT }}>Pre-Orders Open</div>

            {failed && <p style={{ fontSize: 14, lineHeight: 1.35, margin: 0 }}>Couldn&apos;t load these just now.</p>}

            {!failed && events === null && (
              <p style={{ fontSize: 14, lineHeight: 1.35, margin: 0, opacity: 0.7 }}>Checking…</p>
            )}

            {!failed && events?.length === 0 && (
              <p style={{ fontSize: 14, lineHeight: 1.35, margin: 0 }}>No pre-orders open right now.</p>
            )}

            {events?.map((e) => (
              <Link key={e.slug} href={`/pre-order?event=${e.slug}`} className="sn-event">
                {/* The site's default treatment, one step up in size so it still leads the
                    box — it's a title, but the panel is 320px wide, so bold read as shouting. */}
                <div style={{ fontSize: UI_SIZE.cardTitle, ...UI_TEXT, lineHeight: 1.2 }}>{e.name}</div>
                <div style={{ fontSize: 12.5, lineHeight: 1.35, marginTop: 5 }}>{e.eventDate}</div>
                <div style={{ fontSize: 12.5, lineHeight: 1.35, opacity: 0.7 }}>{e.location}</div>
              </Link>
            ))}

            <Link href="/events" style={{ fontSize: UI_SIZE.footer, ...UI_TEXT, marginTop: 2 }}>
              All Events →
            </Link>
          </div>
        )}
      </div>

      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className="sn-link" aria-current={pathname === l.href ? 'page' : undefined}>
          {l.label}
        </Link>
      ))}
    </div>
  );
}
