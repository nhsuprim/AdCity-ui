"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/track";

interface TrackEventProps {
    event: string;
    params?: Record<string, unknown>;
}

/**
 * Server page-এ বসিয়ে দিন — page খুললে একবার event যাবে।
 * <TrackEvent event="ViewContent" params={{ content_name: "বাড়ি ভাড়া" }} />
 */
const TrackEvent = ({ event, params }: TrackEventProps) => {
    const key = JSON.stringify(params ?? {});

    useEffect(() => {
        trackEvent(event, JSON.parse(key));
    }, [event, key]);

    return null;
};

export default TrackEvent;
