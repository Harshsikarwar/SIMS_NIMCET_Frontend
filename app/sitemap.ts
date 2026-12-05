import type { MetadataRoute } from "next";
import { SITE_URL } from "@/utils/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/nimcet-guide`,
      changeFrequency: "monthly",
      priority: 0.9,
    },
  ];
}
