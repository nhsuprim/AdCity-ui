import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

// /robots.txt — admin ও login page search engine-এ যাবে না
const robots = (): MetadataRoute.Robots => ({
    rules: {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/login", "/forgot-password", "/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
});

export default robots;
