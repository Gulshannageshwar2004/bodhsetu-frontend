import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/payment/", "/profile"],
    },
    sitemap: "https://bodhsetu.in/sitemap.xml",
  };
}