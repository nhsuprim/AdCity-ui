import { HtmlLang } from "@/lib/i18n";
import type { Metadata } from "next";
import "./globals.css";
import ToastProvider from "@/components/shared/ToastProvider";
import { SITE_NAME, SITE_URL } from "@/lib/constants";

export const metadata: Metadata = {
    // relative canonical / og:image URL-কে পূর্ণ URL বানায়
    metadataBase: new URL(SITE_URL),
    title: {
        default: SITE_NAME,
        template: `%s | ${SITE_NAME}`,
    },
    description: `${SITE_NAME} — শ্রেণীভুক্ত বিজ্ঞাপন দিন সহজে।`,
    applicationName: SITE_NAME,
    openGraph: {
        type: "website",
        siteName: SITE_NAME,
        locale: "bn_BD",
    },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
};

const RootLayout = ({ children }: { children: React.ReactNode }) => (
    <html lang="bn" className="h-full antialiased">
        <body cz-shortcut-listen="true" className="min-h-full">
            {children}
            <ToastProvider />
            <HtmlLang />
        </body>
    </html>
);

export default RootLayout;
