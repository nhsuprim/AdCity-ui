import { T } from "@/lib/i18n";
import LanguageSwitcher from "@/components/shared/LanguageSwitcher";
import Link from "next/link";
import { SITE_NAME } from "@/lib/constants";

// নতুন page হলে এখানে link যোগ করুন
const NAV_LINKS = [
    { href: "/", label: "হোম", labelEn: "Home" },
    { href: "/classified-ads", label: "শ্রেণীভুক্ত বিজ্ঞাপন", labelEn: "Classified ads" },
    { href: "/track-order", label: "বিজ্ঞাপনের অবস্থা", labelEn: "Track order" },
];

const Header = () => (
    <header className="border-b bg-background">
        {/* ভাষা বদল — একদম উপরে */}
        <div className="mx-auto flex max-w-5xl justify-end px-4 pt-2">
            <LanguageSwitcher />
        </div>
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-4 pb-3">
            <Link href="/" className="text-2xl font-extrabold tracking-tight text-[#e0234e]">
                {SITE_NAME}
            </Link>
            <nav aria-label="Main" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm">
                {NAV_LINKS.map((link) => (
                    <Link
                        key={link.href}
                        href={link.href}
                        className="text-muted-foreground transition-colors hover:text-foreground"
                    >
                        <T bn={link.label} en={link.labelEn} />
                    </Link>
                ))}
            </nav>
        </div>
    </header>
);

export default Header;
