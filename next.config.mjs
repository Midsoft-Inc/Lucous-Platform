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
  // Low-memory machines: `NEXT_BUILD_CPUS=1 npm run build` limits build workers.
  experimental: {
    ...(process.env.NEXT_BUILD_CPUS ? { cpus: Number(process.env.NEXT_BUILD_CPUS) } : {}),
    // Reuse prefetched static pages for 5 minutes. Dynamic (LMS) pages stay fresh
    // on every visit so progress and grades are never stale.
    staleTimes: { static: 300 },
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
