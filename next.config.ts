import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Staff-uploaded photos live in Vercel Blob, so they have to be allow-listed
    // before next/image will optimize them.
    remotePatterns: [{ protocol: 'https', hostname: '**.public.blob.vercel-storage.com' }],
  },
  async redirects() {
    return [
      // The gallery used to be its own page; it now lives under the builder on
      // /cookie-factory. Kept so any link already shared doesn't dead-end.
      { source: '/gallery', destination: '/cookie-factory', permanent: false },
      // The feedback form is now the second half of the Contact page. `/feedback` never
      // existed as a route but the footer linked to it for a while, so it's covered too.
      { source: '/townhall/feedback', destination: '/townhall/contact', permanent: false },
      { source: '/feedback', destination: '/townhall/contact', permanent: false },
    ];
  },
};

export default nextConfig;
