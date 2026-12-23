/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The site lives only at astra.sign-company.co.kr; Vercel's own production address redirects there.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "portfolio-lake-seven-98.vercel.app" }],
        destination: "https://astra.sign-company.co.kr/:path*",
        permanent: true,
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 365,
    deviceSizes: [640, 828, 1080, 1280, 1920],
    imageSizes: [460, 600, 880],
    remotePatterns: [
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "*.googleusercontent.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "cdn.discordapp.com" },
    ],
  },
};

export default nextConfig;
