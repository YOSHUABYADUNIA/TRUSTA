import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const maintenant = new Date();
  const publiques = ["", "/projets", "/communaute", "/connexion", "/inscription"];
  return publiques.map((chemin) => ({
    url: `${siteUrl}${chemin}`,
    lastModified: maintenant,
    changeFrequency: "weekly",
    priority: chemin === "" ? 1 : 0.7,
  }));
}
