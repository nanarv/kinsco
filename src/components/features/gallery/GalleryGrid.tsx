import { cookies } from 'next/headers';
import { ADMIN_SESSION_COOKIE, verifySessionToken } from '@/lib/adminAuth';
import { listGalleryCookies } from '@/lib/gallery';
import { VOTER_COOKIE, getVoterState } from '@/lib/galleryVotes';
import GalleryCard from './GalleryCard';

/** Server component: the gallery is shared, so it reads from the database rather than
 * from whichever browser happens to be looking at it. */
export default async function GalleryGrid({ emptyMessage }: { emptyMessage?: string }) {
  const cookieStore = await cookies();
  const [items, isAdmin, voterState] = await Promise.all([
    listGalleryCookies(),
    verifySessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value),
    getVoterState(cookieStore.get(VOTER_COOKIE)?.value),
  ]);

  if (items.length === 0) {
    return emptyMessage ? (
      <p style={{ fontSize: 16, opacity: 0.7, textAlign: 'center' }}>{emptyMessage}</p>
    ) : null;
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        columnGap: 56,
        rowGap: 72,
        alignItems: 'start',
      }}
    >
      {items.map((cookie) => (
        <GalleryCard
          key={cookie.id}
          cookie={cookie}
          canRemove={isAdmin}
          voted={voterState.votedCookieIds.has(cookie.id)}
          voteSpent={voterState.spent}
        />
      ))}
    </div>
  );
}
