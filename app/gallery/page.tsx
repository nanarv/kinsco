import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { serializeCookie } from '@/lib/cookies';
import { RED } from '@/lib/theme';
import GalleryGrid from '@/components/gallery/GalleryGrid';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;

export default async function GalleryPage() {
  const rows = await prisma.cookieSubmission.findMany({
    take: PAGE_SIZE + 1,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });

  const hasMore = rows.length > PAGE_SIZE;
  const page = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
  const items = page.map(serializeCookie);
  const nextCursor = hasMore ? items[items.length - 1].id : null;

  return (
    <div style={{ padding: '56px 44px 96px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 48 }}>
        <h1 style={{ fontSize: 40, fontWeight: 700, margin: 0, letterSpacing: -1 }}>Cookie Gallery</h1>
        <Link
          href="/#build"
          style={{
            border: `3px solid ${RED}`,
            borderRadius: 100,
            padding: '10px 24px',
            fontSize: 15,
            fontWeight: 500,
          }}
        >
          Build your own &rarr;
        </Link>
      </div>
      <GalleryGrid initialItems={items} initialCursor={nextCursor} />
    </div>
  );
}
