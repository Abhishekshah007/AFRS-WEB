import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    // Whole form, all files together; each file is limited to 10MB in uploadRules.ts.
    // Same as the limit in Caddy. The default (10MB) cut larger forms off mid-way.
    proxyClientMaxBodySize: '25mb',
    serverActions: {
      bodySizeLimit: '5mb',
    },
  },
  images: {
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        // Generated article cover/share image (title + category in the query string).
        pathname: '/api/og/article',
      },
      {
        pathname: '/assets/social-media-logo/**',
      },
      {
        pathname: '/assets/**',
      },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'afrs-web.vercel.app',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        // Our own account only: anything else would let strangers feed files to the resizer.
        pathname: `/${process.env.CLOUDINARY_CLOUD_NAME || 'drrzakkgo'}/**`,
      },
      {
        protocol: 'https',
        hostname: 'www.appliedforensicresearchsciences.in',
        pathname: '/static/media/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
    ],
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  turbopack: {
    root: path.resolve(dirname),
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Same-origin framing stays allowed for the admin's live preview.
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      { source: '/about-afrs', destination: '/about', permanent: true },
      { source: '/forensic-services', destination: '/services', permanent: true },
      { source: '/forensic-services/:path*', destination: '/services/:path*', permanent: true },
      { source: '/student-corner', destination: '/student-hub', permanent: true },
      {
        source: '/student-corner/ugc-net-forensic-science',
        destination: '/student-hub/ugc-net',
        permanent: true,
      },
      { source: '/student-corner/:path*', destination: '/student-hub/:path*', permanent: true },
      { source: '/programmes', destination: '/courses', permanent: true },
      {
        source: '/programmes/forensic-science-courses',
        destination: '/courses/education',
        permanent: true,
      },
      {
        source: '/programmes/forensic-science-internship',
        destination: '/courses/training',
        permanent: true,
      },
      {
        source: '/programmes/research-projects',
        destination: '/courses/training/research-articles',
        permanent: true,
      },
      { source: '/programmes/:path*', destination: '/courses/:path*', permanent: true },
      // Saved in the CMS (career guidance button) and known to Google, but never existed.
      {
        source: '/student-hub/research',
        destination: '/courses/training/research-articles',
        permanent: true,
      },
      { source: '/internship', destination: '/courses/training', permanent: true },
      { source: '/articles', destination: '/student-hub/articles', permanent: true },
      { source: '/articles/:path*', destination: '/student-hub/articles/:path*', permanent: true },
    ]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
