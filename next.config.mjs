function apiImagePatterns() {
  const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "https://api.flareinitiative.org";
  const patterns = [
    {
      protocol: "http",
      hostname: "api.flareinitiative.org",
      pathname: "/api/files/**",
    },
    {
      protocol: "https",
      hostname: "api.flareinitiative.org",
      pathname: "/api/files/**",
    },
  ];

  try {
    const parsed = new URL(apiUrl);
    const pattern = {
      protocol: parsed.protocol.replace(":", ""),
      hostname: parsed.hostname,
      pathname: "/api/files/**",
    };
    if (parsed.port) pattern.port = parsed.port;
    const exists = patterns.some(
      (item) => item.protocol === pattern.protocol && item.hostname === pattern.hostname && (item.port || "") === (pattern.port || "")
    );
    if (!exists) patterns.push(pattern);
  } catch {}

  return patterns;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      ...apiImagePatterns(),
    ],
    formats: ['image/avif', 'image/webp'],
  },
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*.(jpg|jpeg|gif|png|svg|ico|webp|avif)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/:path*.(js|css)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/:path*.(woff|woff2|ttf|eot)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
};

export default nextConfig;
