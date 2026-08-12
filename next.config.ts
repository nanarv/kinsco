import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Staff-uploaded photos live in Vercel Blob, so they have to be allow-listed
    // before next/image will optimize them.
    remotePatterns: [{ protocol: 'https', hostname: '**.public.blob.vercel-storage.com' }],
  },
  async redirects() {
    // The gallery used to be its own page; it now lives under the builder on
    // /cookie-factory. Kept so any link already shared doesn't dead-end.
    return [{ source: '/gallery', destination: '/cookie-factory', permanent: false }];
  },
};

export default nextConfig;
