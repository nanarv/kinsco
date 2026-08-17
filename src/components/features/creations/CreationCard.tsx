import Image from 'next/image';
import type { ProductCreation } from '@/lib/menuCatalog';

// Six photographed strips of masking tape, cut out of one sheet (public/tape-0*.webp).
// Cycled by grid position so no two neighbours in a row share a piece.
const TAPE_COUNT = 6;
// Paired with the tape strips by index, so the tilt travels with the piece rather than
// looking like the same label nudged twice. Values are deliberately small: the strip is
// holding a name, not decorating a scrapbook.
const TILTS = [-1.4, 0.9, -0.6, 1.5, -1.1, 0.5];

export default function CreationCard({
  creation,
  index,
  startsRow = false,
}: {
  creation: ProductCreation;
  index: number;
  /** Pins this card to the first column, which (under sparse auto-placement) pushes it to
   * the next row and leaves the rest of the previous one empty. Used to break the
   * photographed run off the un-photographed one at whatever column count is in effect,
   * without the page having to know how many columns that is. */
  startsRow?: boolean;
}) {
  const tape = `/tape-0${(index % TAPE_COUNT) + 1}.webp`;
  const tilt = TILTS[index % TILTS.length];

  return (
    <figure
      style={{ margin: 0, display: 'flex', flexDirection: 'column', gridColumnStart: startsRow ? 1 : undefined }}
    >
      {/*
        No photo, no placeholder: an un-photographed pastry is just its label, and those
        cards sit together at the end of the grid (see listProductCreations). The box is 70%
        of the column and centred — the photo is the specimen, and the caption block below it
        is allowed to be wider than the thing it describes.

        A share, not a pixel count, on purpose: it's the ratio of cookie to the space around
        it that the eye reads as "how big is this photo", so stating the share keeps that
        ratio fixed while the column is free to change. Holding the *pixel* size across a
        narrower column is what made these look bigger even though they measured the same.
      */}
      {creation.imagePath && (
        <div style={{ position: 'relative', width: '70%', margin: '0 auto', aspectRatio: '1 / 1' }}>
          <Image
            src={creation.imagePath}
            alt={creation.name}
            fill
            sizes="(max-width: 700px) 50vw, 190px"
            style={{ objectFit: 'contain' }}
          />
        </div>
      )}

      <figcaption style={{ display: 'flex', flexDirection: 'column' }}>
        {/*
          The strip is cut to the name — width: fit-content — and sits clear of the photo
          rather than overlapping it. A long name may overhang the column by 10px a side,
          which the grid's column gap absorbs; minWidth keeps a two-word name from shrinking
          to a stub. The tape image is stretched to whatever box the name needs
          (objectFit: 'fill'), which is why the pieces chosen for public/ are the squarer-cut
          ones: a heavily torn end distorts when squashed.

          The slot around it has a fixed height so a name that takes two lines doesn't push
          its description below the neighbouring cards' — across a row, every description
          starts on the same line. Only a card with a photo needs the gap above the strip;
          on a label-only card the strip is the top of the card.
        */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 62,
            marginTop: creation.imagePath ? 12 : 0,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 'fit-content',
              minWidth: '58%',
              maxWidth: 'calc(100% + 20px)',
              padding: '12px 22px',
              transform: `rotate(${tilt}deg)`,
            }}
          >
            <Image
              src={tape}
              alt=""
              fill
              sizes="(max-width: 700px) 45vw, 220px"
              aria-hidden
              // drop-shadow rather than box-shadow: it follows the tape's torn alpha edge
              // instead of drawing a rectangle around the whole box.
              style={{ objectFit: 'fill', filter: 'drop-shadow(0 1px 1.5px rgba(0, 0, 0, 0.13))' }}
            />
            <h3
              style={{
                position: 'relative',
                margin: 0,
                fontSize: 13,
                fontWeight: 500,
                letterSpacing: 0.5,
                lineHeight: 1.25,
                textTransform: 'uppercase',
                textAlign: 'center',
                textWrap: 'balance',
              }}
            >
              {creation.name}
            </h3>
          </div>
        </div>

        {/* Stays in the inherited Helvetica stack for the global -0.02em tracking; only
            the leading is overridden, as body copy is everywhere else on the site. */}
        <p style={{ margin: '12px 0 0', fontSize: 14, lineHeight: 1.4 }}>{creation.description}</p>
        <span style={{ marginTop: 9, fontSize: 11, letterSpacing: 0.9, textTransform: 'uppercase', opacity: 0.6 }}>
          {creation.sku}
        </span>
      </figcaption>
    </figure>
  );
}
