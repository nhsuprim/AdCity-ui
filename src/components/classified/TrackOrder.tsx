"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { CheckCircle2, Circle, FileText, Loader2, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatBnDate, formatBnDateTime, readLastOrder, saveLastOrder } from "@/lib/orderStatus";
import { OrderStatusBadge, PaymentBadge } from "./StatusBadge";
import BkashPaymentBox from "./BkashPaymentBox";
import type { OrderStatus, PublicOrder } from "@/types";

type T = (mix: string, en: string) => string;

const makeTrackSchema = (t: T) =>
    z.object({
        orderNumber: z.string().trim().min(4, t("অর্ডার নম্বর দিন", "Enter the order number")),
        phone: z
            .string()
            .trim()
            .min(1, t("ফোন নম্বর দিন", "Enter your phone number"))
            .regex(/^01[3-9]\d{8}$/, t("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন", "Enter a valid 11-digit mobile number")),
    });

type TrackFormValues = z.infer<ReturnType<typeof makeTrackSchema>>;

// অর্ডারের ধাপ — বাতিল হলে আলাদা দেখায়
const STEPS: { key: OrderStatus; label: string; labelEn: string }[] = [
    { key: "NEW", label: "জমা হয়েছে", labelEn: "Submitted" },
    { key: "CONFIRMED", label: "নিশ্চিত", labelEn: "Confirmed" },
    { key: "PUBLISHED", label: "প্রকাশিত", labelEn: "Published" },
];

const StatusSteps = ({ status }: { status: OrderStatus }) => {
    const { t } = useLang();
    if (status === "CANCELLED") {
        return (
            <div className="flex items-center gap-2 rounded-md bg-red-50 p-3 text-sm text-red-700">
                <XCircle className="size-4" /> {t("এই অর্ডারটি বাতিল করা হয়েছে।", "This order has been cancelled.")}
            </div>
        );
    }

    const current = STEPS.findIndex((s) => s.key === status);

    return (
        <ol className="flex items-center gap-2">
            {STEPS.map((step, i) => {
                const done = i <= current;
                return (
                    <li key={step.key} className="flex flex-1 items-center gap-2">
                        <div className="flex flex-col items-center gap-1 text-center">
                            {done ? (
                                <CheckCircle2 className="size-6 text-brand" />
                            ) : (
                                <Circle className="size-6 text-muted-foreground/40" />
                            )}
                            <span className={cn("text-xs", done ? "font-semibold" : "text-muted-foreground")}>
                                {t(step.label, step.labelEn)}
                            </span>
                        </div>
                        {i < STEPS.length - 1 && (
                            <div className={cn("mb-5 h-0.5 flex-1", i < current ? "bg-brand" : "bg-muted")} />
                        )}
                    </li>
                );
            })}
        </ol>
    );
};

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex justify-between gap-3 py-1.5 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-right font-medium">{children}</span>
    </div>
);

const TrackOrder = () => {
    const searchParams = useSearchParams();
    const { t, num, lang } = useLang();
    const trackSchema = useMemo(() => makeTrackSchema(t), [t]);
    const [order, setOrder] = useState<PublicOrder | null>(null);
    const [lookup, setLookup] = useState<TrackFormValues | null>(null);
    const autoRan = useRef(false);

    const {
        register,
        handleSubmit,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm<TrackFormValues>({
        resolver: zodResolver(trackSchema),
        defaultValues: { orderNumber: "", phone: "" },
    });

    const fetchOrder = useCallback(
        async (values: TrackFormValues) => {
            try {
                const res = await api.post<PublicOrder>("/classified-orders/track", {
                    orderNumber: values.orderNumber.toUpperCase(),
                    phone: values.phone,
                });
                setOrder(res.data);
                setLookup(values);
                saveLastOrder(res.data.orderNumber, values.phone);
            } catch (error) {
                setOrder(null);
                toast.error((error as Error).message || t("অর্ডার পাওয়া যায়নি", "Order not found"));
            }
        },
        [t],
    );

    // link থেকে এলে: ?order=… বসে যায়; একই tab-এ এই অর্ডার দিয়ে থাকলে ফোনও বসে, নিজে থেকে খোঁজে
    useEffect(() => {
        if (autoRan.current) return;
        autoRan.current = true;

        const fromUrl = searchParams.get("order")?.toUpperCase() ?? "";
        const last = readLastOrder();

        if (fromUrl) setValue("orderNumber", fromUrl);
        if (last && (!fromUrl || last.orderNumber === fromUrl)) {
            setValue("orderNumber", last.orderNumber);
            setValue("phone", last.phone);
            void fetchOrder({ orderNumber: last.orderNumber, phone: last.phone });
        }
    }, [searchParams, setValue, fetchOrder]);

    return (
        <div className="grid gap-6">
            <div>
                <h1 className="text-2xl font-bold">{t("বিজ্ঞাপনের অবস্থা দেখুন", "Check your ad status")}</h1>
                <p className="text-sm text-muted-foreground">
                    {t(
                        "অর্ডার নম্বর আর বিজ্ঞাপন দেওয়ার সময়ের ফোন নম্বর দিন।",
                        "Enter your order number and the phone number you used for the ad.",
                    )}
                </p>
            </div>

            <form
                onSubmit={handleSubmit(fetchOrder)}
                className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
                noValidate
            >
                <div className="grid gap-1.5">
                    <Label htmlFor="tr-order">{t("অর্ডার নম্বর", "Order number")}</Label>
                    <Input
                        id="tr-order"
                        placeholder="CA-261122-7K3P"
                        className="font-mono uppercase"
                        aria-invalid={!!errors.orderNumber}
                        {...register("orderNumber")}
                    />
                    {errors.orderNumber && <p className="text-xs text-destructive">{errors.orderNumber.message}</p>}
                </div>
                <div className="grid gap-1.5">
                    <Label htmlFor="tr-phone">{t("ফোন নম্বর", "Phone number")}</Label>
                    <Input
                        id="tr-phone"
                        type="tel"
                        inputMode="numeric"
                        placeholder="01XXXXXXXXX"
                        aria-invalid={!!errors.phone}
                        {...register("phone")}
                    />
                    {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
                </div>
                <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-brand text-brand-foreground hover:bg-brand-hover sm:mt-[22px]"
                >
                    {isSubmitting ? <Loader2 className="animate-spin" /> : <Search />}
                    {t("দেখুন", "Check")}
                </Button>
            </form>

            {order && lookup && (
                <div className="grid gap-4 rounded-xl border p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <p className="text-xs text-muted-foreground">{t("অর্ডার নম্বর", "Order number")}</p>
                            <p className="font-mono text-lg font-bold">{order.orderNumber}</p>
                        </div>
                        <div className="flex gap-1.5">
                            <OrderStatusBadge status={order.status} />
                            <PaymentBadge status={order.paymentStatus} trxId={order.bkashTrxId} />
                        </div>
                    </div>

                    <StatusSteps status={order.status} />

                    {/* পেমেন্ট */}
                    {order.paymentStatus === "PAID" ? (
                        <div className="flex items-center gap-2 rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
                            <CheckCircle2 className="size-4" />
                            {t("মূল্য পরিশোধিত", "Paid")}
                            {order.paidAt && ` — ${formatBnDateTime(order.paidAt, lang)}`}
                            {t("। ধন্যবাদ!", ". Thank you!")}
                        </div>
                    ) : order.status !== "CANCELLED" ? (
                        <BkashPaymentBox
                            key={order.bkashTrxId ?? "none"}
                            orderNumber={order.orderNumber}
                            phone={lookup.phone}
                            totalAmount={order.totalAmount}
                            submittedTrxId={order.bkashTrxId}
                            onSubmitted={setOrder}
                        />
                    ) : null}

                    {/* বিস্তারিত */}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="divide-y rounded-lg border px-3">
                            <Row label={t("পত্রিকা", "Newspaper")}>{order.newspaperName}</Row>
                            <Row label={t("শিরোনাম", "Title")}>{order.adTitle}</Row>
                            <Row label={t("প্রকাশের তারিখ", "Publish date")}>
                                {order.publishDate ? formatBnDate(order.publishDate, lang) : "—"}
                            </Row>
                            <Row label={t("জমার সময়", "Submitted")}>{formatBnDateTime(order.createdAt, lang)}</Row>
                            {order.fileName && (
                                <Row label={t("ফাইল", "File")}>
                                    <span className="inline-flex items-center gap-1">
                                        <FileText className="size-3.5" /> {order.fileName}
                                    </span>
                                </Row>
                            )}
                        </div>
                        <div className="divide-y rounded-lg border px-3">
                            <Row label={t("শব্দ", "Words")}>{num(order.wordCount)}</Row>
                            <Row label={t("মূল্য", "Price")}>
                                {num(order.subtotal)} {t("টাকা", "Tk")}
                            </Row>
                            {order.vatAmount > 0 && (
                                <Row label={`${t("ভ্যাট", "VAT")} (${num(order.vatPercent ?? 0)}%)`}>
                                    {num(order.vatAmount)} {t("টাকা", "Tk")}
                                </Row>
                            )}
                            <Row label={t("মোট", "Total")}>
                                <span className="text-brand">
                                    {num(order.totalAmount)} {t("টাকা", "Tk")}
                                </span>
                            </Row>
                        </div>
                    </div>

                    <div className="rounded-lg bg-muted/50 p-3">
                        <p className="mb-1 text-xs text-muted-foreground">{t("আপনার বিজ্ঞাপন", "Your ad")}</p>
                        <p className="text-justify text-sm leading-relaxed whitespace-pre-line">{order.adText}</p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TrackOrder;
