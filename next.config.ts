import type { NextConfig } from 'next';

// Set by the GitHub Actions workflow when building for GitHub Pages, since the
// project site is served at https://graceeshao.github.io/kinsco/, not at root.
const isGithubPages = process.env.GITHUB_PAGES === 'true';
const basePath = isGithubPages ? '/kinsco' : '';

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  assetPrefix: basePath,
  images: {
    unoptimized: true,
  },
  env: {
    // Exposed to the client so plain <img> src/background-image paths (see lib/asset.ts)
    // can be prefixed to match basePath — Next only does this automatically for
    // next/image and next/link, not raw <img> tags.
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
};

export default nextConfig;
