import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Espaces personnels : pas d'indexation.
      disallow: ["/administration", "/messages", "/notifications", "/profil"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
