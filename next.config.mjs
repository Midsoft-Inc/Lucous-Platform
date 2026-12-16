/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["mongoose", "bcryptjs", "nodemailer", "razorpay"],
  // Fonts and the logo used to draw PDFs (worksheets, certificates) on the server.
  outputFileTracingIncludes: { "/api/**": ["./assets/pdf/**"] },
  // Low-memory machines: `NEXT_BUILD_CPUS=1 npm run build` limits build workers.
  experimental: {
    ...(process.env.NEXT_BUILD_CPUS ? { cpus: Number(process.env.NEXT_BUILD_CPUS) } : {}),
    // Client router cache: static pages for 5 minutes; dynamic (LMS) pages for
    // 30 seconds, so going back and forth between dashboard screens is instant.
    // Every save calls router.refresh(), so a learner's own changes show at once.
    staleTimes: { static: 300, dynamic: 30 },
    // Smaller client bundles: import only the icons/components actually used.
    optimizePackageImports: ["lucide-react", "framer-motion", "recharts", "@react-three/drei"],
  },
  images: {
    // WebP only: AVIF encoding is several times slower on small servers.
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "*.amazonaws.com" },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Public images and fonts rarely change: let browsers and CDNs keep them.
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
    ];
  },
};

export default nextConfig;
