"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { GTM_ID } from "@/lib/constants";
import { pushDataLayer } from "@/lib/gtm";

// Google Tag Manager — NEXT_PUBLIC_GTM_ID না থাকলে কিছুই লোড হয় না
const GoogleTagManager = () => {
    const pathname = usePathname();
    const isFirst = useRef(true);

    // SPA navigation-এ GTM-কে জানাই (GTM-এ "page_view" custom event trigger বানাতে পারবেন)
    useEffect(() => {
        if (isFirst.current) {
            isFirst.current = false;
            return;
        }
        pushDataLayer({ event: "page_view", page_path: pathname });
    }, [pathname]);

    if (!GTM_ID) return null;

    return (
        <>
            <Script id="gtm" strategy="afterInteractive">
                {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`}
            </Script>
            <noscript>
                <iframe
                    src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
                    height="0"
                    width="0"
                    style={{ display: "none", visibility: "hidden" }}
                />
            </noscript>
        </>
    );
};

export default GoogleTagManager;
