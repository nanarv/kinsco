import Image from 'next/image';
import type { GalleryCookieView } from '@/lib/gallery';
import RemoveCookieButton from './RemoveCookieButton';
import UpvoteButton from './UpvoteButton';

// Matches the menu's own card typography: the name set in caps sans, the blurb in the
// serif used elsewhere on the site (Spec Sheet, Footer). No frame around the image —
// the cookie sits directly on the page, like a menu photo.
export default function GalleryCard({
  cookie,
  canRemove,
  voted,
  voteSpent,
}: {
  cookie: GalleryCookieView;
  canRemove: boolean;
  voted: boolean;
  voteSpent: boolean;
}) {
  return (
    <figure style={{ margin: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1' }}>
        <Image
          src={cookie.imageUrl}
          alt={cookie.cookieName}
          fill
          sizes="(max-width: 700px) 90vw, (max-width: 1100px) 45vw, 340px"
          style={{ objectFit: 'contain' }}
        />
      </div>
      <figcaption style={{ marginTop: 22 }}>
        <h3
          style={{
            margin: 0,
            fontSize: 21,
            fontWeight: 500,
            letterSpacing: 0.2,
            lineHeight: 1.2,
            textTransform: 'uppercase',
          }}
        >
          {cookie.cookieName}
        </h3>
        {/* Stays in the inherited Helvetica stack, so it keeps the global -0.02em
            tracking; only the leading is overridden, the way body copy is set
            elsewhere (menu item descriptions, event cards). */}
        <p style={{ margin: '12px 0 0', fontSize: 15, lineHeight: 1.4 }}>{cookie.description}</p>
        {/* The upvote sits at full strength while the byline stays at the muted 0.6 the
            card has always used — hence the opacity per item rather than on the row. */}
        <div
          style={{
            marginTop: 10,
            fontSize: 12,
            letterSpacing: 1,
            textTransform: 'uppercase',
            display: 'flex',
            alignItems: 'baseline',
            gap: 12,
          }}
        >
          {/* The same catalog number the spec sheet gave it, so a cookie is still
              identifiable once the builder that made it has been reset. */}
          <span style={{ opacity: 0.6 }}>
            {cookie.sku} · By {cookie.creatorName}
          </span>
          {canRemove && (
            <span style={{ opacity: 0.6 }}>
              <RemoveCookieButton id={cookie.id} />
            </span>
          )}
          <UpvoteButton id={cookie.id} count={cookie.voteCount} voted={voted} spent={voteSpent} />
        </div>
      </figcaption>
    </figure>
  );
}
