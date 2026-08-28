/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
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
    ],
    formats: ['image/avif', 'image/webp'],
  },
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: '/events',
        destination: 'https://www.zeffy.com/en-CA/ticketing/the-trevor-claydon-fundraiser',
        permanent: false,
      },
      {
        source: '/event',
        destination: 'https://www.zeffy.com/en-CA/ticketing/the-trevor-claydon-fundraiser',
        permanent: false,
      },
      {
        source: '/pitchdeck',
        destination: 'https://canva.link/b0gz34j9y1rmbgf',
        permanent: false,
      },
    ];
  },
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
