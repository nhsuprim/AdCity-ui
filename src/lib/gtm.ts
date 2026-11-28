import { GTM_ID } from "./constants";

declare global {
    interface Window {
        dataLayer?: Record<string, unknown>[];
    }
}

// GTM-এ event পাঠায় — GTM-এর ভেতর থেকে GA4 / Meta / TikTok যেকোনো tag চালানো যায়
export const pushDataLayer = (data: Record<string, unknown>) => {
    if (!GTM_ID || typeof window === "undefined") return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(data);
};
