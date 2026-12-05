import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // WebP jauh lebih cepat di-encode dibanding AVIF saat cache miss dengan kompresi tetap ringan
    formats: ['image/webp'],
    minimumCacheTTL: 86400,
    // Izinkan NAT64/DNS64 (64:ff9b::/96) di jaringan lokal saat development
    dangerouslyAllowLocalIP: process.env.NODE_ENV === 'development',
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  allowedDevOrigins: ['192.168.18.138'],
  async redirects() {
    return [
      {
        source: '/admin/config',
        destination: '/admin/system',
        permanent: true,
      },
      {
        source: '/preview',
        destination: '/undangan/preview',
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(favicon.ico|icon-48.png|icon-96.png|icon-192.png|icon-512.png|apple-icon.png)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=()',
          },
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
