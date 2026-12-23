import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Dipakai Dockerfile agar image-nya hanya berisi yang diperlukan.
  output: process.env.DOCKER_BUILD ? 'standalone' : undefined,
  poweredByHeader: false,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'same-origin' },
      ],
    },
  ],
};

export default nextConfig;
