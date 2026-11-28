import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { API_URL, SITE_URL } from "@/lib/constants";

// সর্বশেষ কোন বিজ্ঞাপন কবে বদলেছে — sitemap-এর lastModified-এর জন্য
const getLastUpdated = async (): Promise<string | undefined> => {
    "use cache";
    cacheTag("sample-ads");

    try {
        const res = await fetch(`${API_URL}/sample-ads`);
        if (!res.ok) throw new Error(`Status ${res.status}`);
        const json = (await res.json()) as { data: { updatedAt: string }[] };
        cacheLife("hours");
        return json.data.reduce<string | undefined>(
            (max, ad) => (!max || ad.updatedAt > max ? ad.updatedAt : max),
            undefined,
        );
    } catch {
        cacheLife("minutes");
        return undefined;
    }
};

// /sitemap.xml — Google Search Console-এ এই URL submit করবেন
const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
    const latest = await getLastUpdated();

    return [
        { url: SITE_URL, changeFrequency: "daily", priority: 1 },
        {
            url: `${SITE_URL}/classified-ads`,
            ...(latest ? { lastModified: new Date(latest) } : {}),
            changeFrequency: "daily",
            priority: 0.9,
        },
    ];
};

export default sitemap;
