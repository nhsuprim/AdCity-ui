import { cacheLife } from "next/cache";
import { SITE_NAME } from "@/lib/constants";

// সাল দেখাতে Date লাগে — Cache Components-এ তাই cached component
const Footer = async () => {
    "use cache";
    cacheLife("days");

    const year = new Date().getFullYear();

    return (
        <footer className="mt-10 border-t bg-muted/40">
            <p className="mx-auto max-w-5xl px-4 py-4 text-center text-xs text-muted-foreground">
                © {SITE_NAME}, {year}
            </p>
        </footer>
    );
};

export default Footer;
