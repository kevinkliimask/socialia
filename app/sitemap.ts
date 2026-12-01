import type { MetadataRoute } from "next";
import { publicPages, siteConfig } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.keys(publicPages).map((path) => ({
    url: new URL(path, siteConfig.url).href,
  }));
}
