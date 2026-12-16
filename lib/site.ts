/**
 * The site's public address. Set NEXT_PUBLIC_SITE_URL (e.g. https://yourdomain.com) once the domain is live;
 * until then Vercel's production URL is used, and localhost in development.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const SITE_TITLE = "Joseph Studio™ · Njuma Joseph";
export const SITE_DESCRIPTION =
  "Njuma Joseph, software engineer and founder. I design and build websites and products with taste, and I deliver fast.";
