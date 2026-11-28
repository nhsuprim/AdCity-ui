import { T } from "@/lib/i18n";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";
import { SITE_NAME } from "@/lib/constants";

// Home — পরের module-এ (শ্রেণীভুক্ত বিজ্ঞাপন ফর্ম) আসল content আসবে
const HomePage = () => (
    <main className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
        <h1 className="text-3xl font-bold">{SITE_NAME}</h1>
        <p className="text-muted-foreground">
            <T bn="শ্রেণীভুক্ত বিজ্ঞাপন দিন সহজে।" en="Place classified ads easily." />
        </p>
        <Link href="/classified-ads" className={buttonVariants()}>
            <T bn="শ্রেণীভুক্ত বিজ্ঞাপন দেখুন" en="View classified ads" />
        </Link>
    </main>
);

export default HomePage;
