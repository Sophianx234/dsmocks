export const SITE_NAME = "D smocks";
export const SITE_TAGLINE = "Authentic Handwoven Ghanaian Smocks & Modern Apparel";
export const SITE_DESCRIPTION =
  "Shop authentic handwoven Ghanaian smocks, batakari, fugu dresses, handloom bags, and kufi caps crafted by Northern Ghana artisans. Fast nationwide delivery across all 16 regions of Ghana.";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return "https://dsmocks.com";
}

export function absoluteUrl(path = "/"): string {
  const base = getSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

export const NOINDEX_ROBOTS = {
  index: false,
  follow: false,
  googleBot: {
    index: false,
    follow: false,
  },
} as const;
