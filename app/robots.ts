import type { MetadataRoute } from "next";

const BASE_URL = "https://autotrust-ph--autotrust-ph-carsales.asia-east1.hosted.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/cars", "/cars/", "/sell"],
        disallow: ["/admin", "/my-listings", "/api/"],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
