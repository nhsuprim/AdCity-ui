import { META_PIXEL_ID } from "./constants";

type FbqFn = (...args: unknown[]) => void;

declare global {
    interface Window {
        fbq?: FbqFn;
    }
}

// Meta-র standard event নাম
export type MetaStandardEvent =
    | "PageView"
    | "ViewContent"
    | "Search"
    | "Lead"
    | "Contact"
    | "CompleteRegistration"
    | "SubmitApplication"
    | "AddToCart"
    | "InitiateCheckout"
    | "Purchase";

const isReady = () => Boolean(META_PIXEL_ID) && typeof window !== "undefined" && Boolean(window.fbq);

export const fbqPageView = () => {
    if (isReady()) window.fbq!("track", "PageView");
};

/**
 * eventID দিলে পরে server-side Conversions API (CAPI)-তেও একই ID পাঠিয়ে
 * Meta duplicate বাদ দিতে পারে।
 */
export const fbqTrack = (
    event: MetaStandardEvent,
    params: Record<string, unknown> = {},
    eventID?: string,
) => {
    if (!isReady()) return;
    window.fbq!("track", event, params, eventID ? { eventID } : undefined);
};

// নিজস্ব নামের event (যেমন "ClassifiedAdCopy")
export const fbqTrackCustom = (
    event: string,
    params: Record<string, unknown> = {},
    eventID?: string,
) => {
    if (!isReady()) return;
    window.fbq!("trackCustom", event, params, eventID ? { eventID } : undefined);
};
