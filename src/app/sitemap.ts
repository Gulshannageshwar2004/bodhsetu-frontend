import type { MetadataRoute } from "next";

export const revalidate = 3600; // Cache sitemap for 1 hour

const BASE_URL = "https://bodhsetu.in";

const COURSE_BRANCHES = {
  btech: ["cse", "cse-ds", "cse-aiml", "it", "ece", "me", "ce", "ee"],
  polytechnic: [
    "poly-cse",
    "poly-me",
    "poly-ce",
    "poly-ee",
    "poly-ece",
    "poly-it",
  ],
  pharmacy: [
    "b-pharm",
    "d-pharm",
    "m-pharm",
    "pharmaceutics",
    "pharmacology",
    "pharm-chem",
  ],
  mba: [
    "mba-core",
    "mba-marketing",
    "mba-finance",
    "mba-hr",
    "mba-operations",
    "mba-analytics",
  ],
  mtech: [
    "mtech-cse",
    "mtech-ds-ai",
    "mtech-vlsi",
    "mtech-me",
    "mtech-ce",
    "mtech-ee",
  ],
  nursing: [
    "bsc-nursing",
    "gnm-nursing",
    "anm-nursing",
    "pb-bsc-nursing",
    "msc-nursing",
  ],
} as const;

const ALL_BRANCHES: string[] = Object.values(COURSE_BRANCHES).flat();

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/topics`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${BASE_URL}/pyq`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/notes`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/books`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/policies`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: "https://bodhsetu.in/ai",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  const branchPages: MetadataRoute.Sitemap = ALL_BRANCHES.flatMap((branch) => [
    {
      url: `${BASE_URL}/notes/${branch}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/notes/${branch}/free`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/notes/${branch}/premium`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.75,
    },
  ]);

  return [...staticPages, ...branchPages];
}