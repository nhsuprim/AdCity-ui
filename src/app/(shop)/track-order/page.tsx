import { Suspense } from "react";
import type { Metadata } from "next";
import TrackOrder from "@/components/classified/TrackOrder";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
    title: "বিজ্ঞাপনের অবস্থা দেখুন",
    description: "অর্ডার নম্বর আর ফোন নম্বর দিয়ে আপনার শ্রেণীভুক্ত বিজ্ঞাপনের অবস্থা ও পেমেন্ট দেখুন।",
    alternates: { canonical: "/track-order" },
    // ব্যক্তিগত তথ্যের page — Google-এ যাবে না
    robots: { index: false, follow: true },
};

const TrackSkeleton = () => (
    <div className="grid gap-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-10 w-full" />
    </div>
);

const page = () => (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
        {/* useSearchParams-এর জন্য Suspense লাগে */}
        <Suspense fallback={<TrackSkeleton />}>
            <TrackOrder />
        </Suspense>
    </main>
);

export default page;
