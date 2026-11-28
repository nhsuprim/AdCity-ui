import { Suspense } from "react";
import type { Metadata } from "next";
import ClassifiedAdForm from "@/components/classified/ClassifiedAdForm";
import SampleAds from "@/components/classified/SampleAds";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
    title: "শ্রেণীভুক্ত বিজ্ঞাপন",
    description:
        "অনলাইনে পত্রিকায় শ্রেণীভুক্ত বিজ্ঞাপন দিন — বাড়ি ভাড়া, ক্রয়-বিক্রয়, পাত্র-পাত্রী চাই সহ সব ধরনের বিজ্ঞাপনের নমুনা দেখে সহজে লিখুন।",
    alternates: { canonical: "/classified-ads" },
};

const SampleAdsSkeleton = () => (
    <div className="grid gap-1.5">
        <Skeleton className="h-7 w-56" />
        {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
        ))}
    </div>
);

const page = () => (
    <main className="mx-auto grid w-full max-w-5xl items-start gap-8 px-4 py-6 md:grid-cols-2">
        <ClassifiedAdForm />

        <Suspense fallback={<SampleAdsSkeleton />}>
            <SampleAds />
        </Suspense>
    </main>
);

export default page;
