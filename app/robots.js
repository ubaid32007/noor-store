export default function robots() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3100');
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/admin.html', '/api/', '/checkout', '/cart'] }], sitemap: `${base}/sitemap.xml` };
}
