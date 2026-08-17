'use client';

import { useState } from 'react';
import CreationCard from './CreationCard';
import type { ProductCategory, ProductCreation } from '@/lib/menuCatalog';
import { CREAM, DARK_RED, PAGE_MAX, RED, RED_12 } from '@/lib/theme';

const FILTERS: { label: string; category: ProductCategory }[] = [
  { label: 'Cookies', category: 'CK' },
  { label: 'Buns', category: 'BN' },
];

/*
 * Four columns on a desktop, two on a tablet. The floor is derived from the shared page
 * column rather than typed in, because `auto-fill` picks the count from whatever room it
 * has: a hardcoded 240px silently became three columns — and 28% bigger cookies — the day
 * the page column narrowed. Deriving it means the count survives the next such change.
 * The −6px is slack, so a fractional container width can't tip 4 columns into 3.
 */
const COLUMNS = 4;
const COLUMN_GAP = 48;
const COLUMN_MIN = Math.floor((PAGE_MAX - COLUMN_GAP * (COLUMNS - 1)) / COLUMNS) - 6;

/**
 * The Creations header and grid together, because the Cookies / Buns buttons sit in the
 * header but decide what the grid shows, so one component has to own that state.
 *
 * Filtering is client-side over the full list rather than a `?category=` URL the server
 * re-queries: the whole catalog is a few dozen rows and already on the page, so a click
 * is instant instead of a round trip to the database.
 */
export default function CreationsCatalog({ creations }: { creations: ProductCreation[] }) {
  // null = no filter, show everything. Clicking the active word clears it.
  const [active, setActive] = useState<ProductCategory | null>(null);

  const shown = active ? creations.filter((c) => c.category === active) : creations;
  // creations arrives with the un-photographed items already sunk to the end; this is where
  // that run begins, so the grid can break to a fresh row there instead of parking the first
  // couple of bare labels in the leftover cells of a row of photos. Recomputed per filter,
  // since narrowing to one category moves where the run starts.
  const firstUnphotographed = shown.findIndex((c) => !c.imagePath);

  return (
    <>
      {/* "cr-" is just a prefix for this component's classes (creations) — plain CSS, no
          library involved. It's here rather than inline because inline styles can't
          express :hover or :focus-visible. */}
      <style>{`
        .cr-filters { display: flex; gap: 12px; }

        /*
          The site's button: same pill radius, padding and 14px/700 text as the event card's
          CTA (see eventCtaStyle in
          src/components/features/events/eventCardElements.tsx) — one button size across
          the site rather than a second one invented here. The numbers are repeated rather
          than imported because that style is a React inline-style object and inline styles
          can't express :hover; if you change one, change both. The one deliberate
          difference is the 2px border, thinner than the CTA's 3px.

          letter-spacing is stated explicitly because the browser's own stylesheet resets
          it to 'normal' on form controls, so a button never inherits the site's -0.02em.
        */
        .cr-filter { font-family: inherit; font-size: 14px; font-weight: 700;
                     letter-spacing: 0.4px; line-height: 1.2;
                     padding: 13px 26px; border-radius: 100px; cursor: pointer;
                     border: 2px solid ${RED}; background: transparent; color: ${RED};
                     transition: background .15s ease, color .15s ease, border-color .15s ease; }

        /* Unpicked, hovered: the same faint wash as the town hall speech bubble's
           underlined words. Deliberately not a full fill — a full fill on hover would be
           indistinguishable from the picked state below. */
        .cr-filter[aria-pressed="false"]:hover { background: ${RED_12}; }

        /* Picked: filled. */
        .cr-filter[aria-pressed="true"] { background: ${RED}; color: ${CREAM}; }
        .cr-filter[aria-pressed="true"]:hover { background: ${DARK_RED}; border-color: ${DARK_RED}; }

        .cr-filter:focus-visible { outline: 3px solid ${RED}; outline-offset: 3px; }
      `}</style>

      <header style={{ marginBottom: 36 }}>
        {/* center, not baseline: a pill has no baseline to share with the title — what has
            to line up is the middle of the pills against the middle of the word. */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            flexWrap: 'wrap',
          }}
        >
          <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: -1, margin: 0 }}>Creations</h1>

          <div className="cr-filters">
            {FILTERS.map((f) => (
              /* A button, not a link: it changes what this page shows rather than going
                 anywhere. aria-pressed both tells a screen reader which filter is on and is
                 what the fill hangs off in CSS — one source of truth for both. */
              <button
                key={f.category}
                type="button"
                className="cr-filter"
                aria-pressed={active === f.category}
                onClick={() => setActive((prev) => (prev === f.category ? null : f.category))}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <p style={{ maxWidth: 576, fontSize: 17, lineHeight: 1.35, margin: '14px 0 0' }}>
          Every pastry Kinsco has designed and catalogued.
        </p>
      </header>

      {shown.length === 0 ? (
        <p style={{ fontSize: 16, opacity: 0.7 }}>Nothing catalogued yet.</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(auto-fill, minmax(${COLUMN_MIN}px, 1fr))`,
            columnGap: COLUMN_GAP,
            rowGap: 52,
            alignItems: 'start',
          }}
        >
          {shown.map((creation, i) => (
            <CreationCard
              key={creation.id}
              creation={creation}
              index={i}
              startsRow={i > 0 && i === firstUnphotographed}
            />
          ))}
        </div>
      )}
    </>
  );
}
