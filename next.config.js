/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  // Built-in console removal
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'] // Keep console.error and console.warn for debugging
    } : false,
  },
  // Remove static export to allow API routes
  trailingSlash: false,
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      // Redirect only the exact production apex domain; leave local and preview hosts alone.
      {
        source: "/:path*",
        has: [{ type: "host", value: "techedusolution\\.com" }],
        destination: "https://www.techedusolution.com/:path*",
        permanent: true,
      },
      {
        source: "/career-developement",
        destination: "/career-development",
        permanent: true,
      },
      {
        source: "/career-developement/",
        destination: "/career-development",
        permanent: true,
      },
      ...["/privacy", "/privacy/"].map((source) => ({
        source,
        destination: "/privacy-policy",
        permanent: true,
      })),
      ...["/terms", "/terms/"].map((source) => ({
        source,
        destination: "/terms-conditions",
        permanent: true,
      })),
    ];
  },
};

module.exports = nextConfig;