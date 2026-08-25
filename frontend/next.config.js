/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Allow TMDB poster/backdrop images to be optimized by next/image
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  reactStrictMode: true,
};

module.exports = nextConfig;
