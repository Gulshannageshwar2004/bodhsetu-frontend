import type { MetadataRoute } from "next";

const PRIVATE_ROUTES = [
  "/admin",
  "/api/",
  "/payment/",
  "/profile",
  "/topics/studio",
];

const AI_CRAWLERS = [
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "PerplexityBot",
  "ClaudeBot",
  "Claude-SearchBot",
  "Google-Extended",
  "Applebot-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_ROUTES,
      },
      {
        userAgent: AI_CRAWLERS,
        allow: "/",
        disallow: PRIVATE_ROUTES,
      },
    ],
    sitemap: [
      "https://bodhsetu.in/sitemap.xml",
      "https://bodhsetu.in/topics/sitemap.xml",
    ],
    host: "https://bodhsetu.in",
  };
}