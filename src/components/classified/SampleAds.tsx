import { cacheLife, cacheTag } from "next/cache";
import { T } from "@/lib/i18n";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { api } from "@/lib/api";
import { CACHE_TAGS } from "@/lib/constants";

type SampleAd = {
    id: string;
    title: string;
    description: string;
    language?: "BN" | "EN";
};

// Cache Components-এর নিয়মে cache: "use cache" + cacheTag
// (পুরোনো fetch-এর revalidate/tags দিলে prerender-এ Date.now() error আসে)
// Admin Sample Ads বদলালে backend /api/revalidate দিয়ে "sample-ads" tag মুছে দেয় → সাথে সাথে নতুন data
const getSampleAds = async (): Promise<SampleAd[]> => {
    "use cache";
    cacheTag(CACHE_TAGS.sampleAds);

    try {
        const res = await api.get<SampleAd[]>("/sample-ads");
        cacheLife("days");
        return Array.isArray(res?.data) ? res.data : [];
    } catch {
        // API না পেলে (যেমন build-এর সময় API বন্ধ) ফাঁকা list মাত্র কয়েক সেকেন্ড থাকে —
        // static page-এ আটকে থাকে না, পরের request-এ আবার চেষ্টা করে
        cacheLife("seconds");
        return [];
    }
};

// description-এর প্রতি লাইন = একটা নমুনা ("১." / "2)" থাকলে মুছে দেয়, list নিজেই নম্বর দেয়)
const splitLines = (text: string) =>
    text
        .split(/\r?\n/)
        .map((line) => line.trim().replace(/^[0-9০-৯]+\s*[.)।-]\s*/, ""))
        .filter(Boolean);

const SampleAdGroup = ({ ads }: { ads: SampleAd[] }) => (
    // keepMounted: বন্ধ অবস্থাতেও লেখা HTML-এ থাকে → Google পড়তে পারে
    // defaultValue নেই → page load-এ সব বন্ধ, click করলে খোলে
    <Accordion keepMounted className="gap-1.5">
        {ads.map((ad) => (
            <AccordionItem key={ad.id} value={ad.id} className="border-b-0">
                <AccordionTrigger className="items-center justify-center rounded-sm bg-brand px-3 py-2 text-center font-semibold text-brand-foreground hover:bg-brand-hover hover:no-underline">
                    {ad.title}
                </AccordionTrigger>
                <AccordionContent className="mt-1 rounded-sm bg-brand-soft px-2 pt-3">
                    <ol className="grid list-decimal gap-3 pl-8 text-center text-sm leading-relaxed marker:font-medium marker:text-brand">
                        {splitLines(ad.description).map((line, i) => (
                            <li key={i} className="pl-2">
                                {line}
                            </li>
                        ))}
                    </ol>
                </AccordionContent>
            </AccordionItem>
        ))}
    </Accordion>
);

const SampleAds = async () => {
    const ads = await getSampleAds();
    const bangla = ads.filter((ad) => ad.language !== "EN");
    const english = ads.filter((ad) => ad.language === "EN");

    return (
        <section className="grid content-start gap-2">
            <div>
                <h2 className="text-xl font-bold">
                    <T bn="নমুনা বিজ্ঞাপন প্রশ্নাবলীঃ" en="Sample ads:" />
                </h2>
                {english.length > 0 && (
                    <p className="text-sm text-muted-foreground">
                        <T
                            bn="বাংলায় দেখুন (Scroll down to see in English)-"
                            en="In Bangla (scroll down to see in English)-"
                        />
                    </p>
                )}
            </div>

            {ads.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    <T
                        bn="কোনো নমুনা বিজ্ঞাপন পাওয়া যায়নি।"
                        en="No sample ads found."
                    />
                </p>
            ) : (
                <>
                    <SampleAdGroup ads={bangla} />
                    {english.length > 0 && (
                        <>
                            <p className="mt-5 text-sm">In English-</p>
                            <SampleAdGroup ads={english} />
                        </>
                    )}
                </>
            )}
        </section>
    );
};

export default SampleAds;
