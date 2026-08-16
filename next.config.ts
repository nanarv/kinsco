import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Staff-uploaded photos live in Vercel Blob, so they have to be allow-listed
    // before next/image will optimize them.
    remotePatterns: [{ protocol: 'https', hostname: '**.public.blob.vercel-storage.com' }],
  },
  // The catalog used to live at /townhall/artifacts. Anyone holding an old link — a shared
  // URL, a bookmark, a search result — lands on /townhall/creations instead of a 404.
  // Safe to delete once no old links are in circulation.
  async redirects() {
    return [{ source: '/townhall/artifacts', destination: '/townhall/creations', permanent: true }];
  },
};

export default nextConfig;
