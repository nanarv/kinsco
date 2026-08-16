import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Staff-uploaded photos live in Vercel Blob, so they have to be allow-listed
    // before next/image will optimize them.
    remotePatterns: [{ protocol: 'https', hostname: '**.public.blob.vercel-storage.com' }],
  },
};

export default nextConfig;
