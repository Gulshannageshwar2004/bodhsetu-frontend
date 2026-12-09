import type { MetadataRoute } from "next";

const BASE_URL = "https://www.bodhsetu.in";
const BRANCHES = ["cse", "cse-ds", "cse-aiml", "me", "ce", "ece", "it", "ee"];

export default function sitemap(): MetadataRoute.Sitemap {
const now = new Date();

const staticPages: MetadataRoute.Sitemap = [
    {
        url: `${BASE_URL}/`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 1.0,
    },
    {
        url: `${BASE_URL}/policies`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.5,
    },
];

const branchPages: MetadataRoute.Sitemap = BRANCHES.flatMap((branch) => [
    {
        url: `${BASE_URL}/notes/${branch}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.9,
    },
    {
        url: `${BASE_URL}/notes/${branch}/free`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.85,
    },
    {
        url: `${BASE_URL}/notes/${branch}/premium`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.85,
    },
    ]);

    return [...staticPages, ...branchPages];
}