/** URL canonique du site (Open Graph, robots, sitemap). */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://trusta-pink.vercel.app"
).replace(/\/$/, "");
