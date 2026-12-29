/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.ORCA_STATIC_EXPORT === '1' ? 'export' : 'standalone',
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
};
if (process.env.ORCA_STATIC_EXPORT !== '1') {
  const backend = process.env.ORCA_API_PROXY || 'http://localhost:8080';
  nextConfig.rewrites = async () => [
    { source: '/api/:path*', destination: backend + '/api/:path*' },
    { source: '/ws-orca', destination: backend + '/ws-orca' },
  ];
}
export default nextConfig;
