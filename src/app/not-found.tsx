import { T } from "@/lib/i18n";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";

const NotFound = () => (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-5xl font-bold text-[#e0234e]">404</p>
        <h1 className="text-lg font-semibold">
            <T bn="পাতাটি পাওয়া যায়নি" en="Page not found" />
        </h1>
        <p className="text-sm text-muted-foreground">
            <T bn="লিংকটি ভুল অথবা পাতাটি সরিয়ে ফেলা হয়েছে।" en="The link is wrong or the page has been removed." />
        </p>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
            <T bn="হোমে ফিরে যান" en="Back to home" />
        </Link>
    </main>
);

export default NotFound;
