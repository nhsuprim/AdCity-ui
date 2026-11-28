import type { OrderStatus, PaymentStatus } from "@/types";
import type { Lang } from "@/lib/i18n";

// অর্ডারের ধাপ — বাংলা নাম আর রঙ
export const ORDER_STATUS: Record<OrderStatus, { label: string; labelEn: string; className: string }> = {
    NEW: { label: "নতুন", labelEn: "New", className: "bg-sky-100 text-sky-800 border-sky-200" },
    CONFIRMED: { label: "নিশ্চিত", labelEn: "Confirmed", className: "bg-amber-100 text-amber-800 border-amber-200" },
    PUBLISHED: {
        label: "প্রকাশিত",
        labelEn: "Published",
        className: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
    CANCELLED: { label: "বাতিল", labelEn: "Cancelled", className: "bg-red-100 text-red-700 border-red-200" },
};

export const statusLabel = (status: OrderStatus, lang: Lang = "mix") =>
    lang === "en" ? ORDER_STATUS[status].labelEn : ORDER_STATUS[status].label;

export const getOrderStatusItems = (lang: Lang = "mix") =>
    (Object.keys(ORDER_STATUS) as OrderStatus[]).map((value) => ({ value, label: statusLabel(value, lang) }));

export const ORDER_STATUS_ITEMS = getOrderStatusItems();

// পেমেন্ট — UNPAID কিন্তু TrxID দিয়েছে হলে "যাচাই বাকি"
export const getPaymentBadge = (paymentStatus: PaymentStatus, trxId?: string | null, lang: Lang = "mix") => {
    const en = lang === "en";
    if (paymentStatus === "PAID") {
        return { label: en ? "Paid" : "পরিশোধিত", className: "bg-emerald-100 text-emerald-800 border-emerald-200" };
    }
    if (trxId) {
        return {
            label: en ? "Awaiting verification" : "যাচাই বাকি",
            className: "bg-amber-100 text-amber-800 border-amber-200",
        };
    }
    return { label: en ? "Unpaid" : "অপরিশোধিত", className: "bg-red-100 text-red-700 border-red-200" };
};

export const paymentLabel = (status: PaymentStatus, lang: Lang = "mix") =>
    status === "PAID" ? (lang === "en" ? "Paid" : "পরিশোধিত") : lang === "en" ? "Unpaid" : "অপরিশোধিত";

export const getPaymentStatusItems = (lang: Lang = "mix") => [
    { value: "UNPAID", label: paymentLabel("UNPAID", lang) },
    { value: "PAID", label: paymentLabel("PAID", lang) },
];

export const PAYMENT_STATUS_ITEMS = getPaymentStatusItems();

// বাংলায় তারিখ-সময়: "২২ নভে, ২০২৬, ১:৩০ PM"
export const formatBnDateTime = (value?: string | null, lang: Lang = "mix") => {
    if (!value) return "—";
    return new Date(value).toLocaleString(lang === "en" ? "en-GB" : "bn-BD", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
};

export const formatBnDate = (value?: string | null, lang: Lang = "mix") => {
    if (!value) return "—";
    return new Date(value).toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

// track page-এ ফোন আগে থেকে বসাতে (শুধু এই browser tab-এ)
export const LAST_ORDER_KEY = "lastClassifiedOrder";

export const saveLastOrder = (orderNumber: string, phone: string) => {
    try {
        sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ orderNumber, phone }));
    } catch {
        // private mode ইত্যাদিতে storage না থাকলে চুপচাপ বাদ
    }
};

export const readLastOrder = (): { orderNumber: string; phone: string } | null => {
    try {
        const raw = sessionStorage.getItem(LAST_ORDER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};
