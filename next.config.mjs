const dev = process.env.NODE_ENV !== 'production';
// Local only: forward /api to the Express server (npm run api). On Vercel, vercel.json routes /api to the function.
const proxy = process.env.API_PROXY || (dev ? 'http://127.0.0.1:3101' : '');

const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'" + (dev ? ' ws:' : ''),
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'"
].join('; ');

const security = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' }
];

/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ['pg', '@electric-sql/pglite', 'nodemailer'],
  async headers() { return [{ source: '/:path*', headers: security }]; },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/admin', destination: '/admin.html' },
                ...(proxy ? [{ source: '/api/:path*', destination: `${proxy}/api/:path*` }, { source: '/healthz', destination: `${proxy}/healthz` }] : [])
      ]
    };
  }
};
