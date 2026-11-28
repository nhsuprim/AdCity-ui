import { fbqTrack, fbqTrackCustom, type MetaStandardEvent } from "./fbq";
import { pushDataLayer } from "./gtm";

const newEventId = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const STANDARD_EVENTS: MetaStandardEvent[] = [
    "PageView",
    "ViewContent",
    "Search",
    "Lead",
    "Contact",
    "CompleteRegistration",
    "SubmitApplication",
    "AddToCart",
    "InitiateCheckout",
    "Purchase",
];

/**
 * এক জায়গা থেকে সব tracking: Meta Pixel + GTM dataLayer, একই eventID দিয়ে।
 * ব্যবহার: trackEvent("ViewContent", { content_name: "বাড়ি ভাড়া" })
 * eventID ফেরত দেয় — পরে backend CAPI-তে পাঠাতে চাইলে কাজে লাগবে।
 */
export const trackEvent = (event: string, params: Record<string, unknown> = {}) => {
    const eventID = newEventId();

    if ((STANDARD_EVENTS as string[]).includes(event)) {
        fbqTrack(event as MetaStandardEvent, params, eventID);
    } else {
        fbqTrackCustom(event, params, eventID);
    }

    pushDataLayer({ event, event_id: eventID, ...params });

    return eventID;
};
