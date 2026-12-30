import type { MetadataRoute } from "next";
import { VEHICLES } from "@/lib/mock-data";

const BASE_URL = "https://autotrust-ph--autotrust-ph-carsales.asia-east1.hosted.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/cars`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/sell`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE_URL}/saved`, changeFrequency: "weekly", priority: 0.5 },
  ];

  const vehicleRoutes: MetadataRoute.Sitemap = VEHICLES.map((v) => ({
    url: `${BASE_URL}/cars/${v.id}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...vehicleRoutes];
}
