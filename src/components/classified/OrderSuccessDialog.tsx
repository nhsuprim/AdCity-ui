"use client";

import Link from "next/link";
import { CheckCircle2, Copy, ExternalLink } from "lucide-react";
import { toast } from "react-toastify";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLang } from "@/lib/i18n";
import BkashPaymentBox from "./BkashPaymentBox";
import type { OrderCreated } from "@/types";

interface OrderSuccessDialogProps {
    order: OrderCreated | null;
    onOpenChange: (open: boolean) => void;
}

const OrderSuccessDialog = ({ order, onOpenChange }: OrderSuccessDialogProps) => {
    const { t, num } = useLang();

    const copyOrderNumber = async () => {
        if (!order) return;
        try {
            await navigator.clipboard.writeText(order.orderNumber);
            toast.success(t("অর্ডার নম্বর কপি হয়েছে", "Order number copied"));
        } catch {
            toast.error(t("কপি করা যায়নি", "Could not copy"));
        }
    };

    return (
        <Dialog open={Boolean(order)} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                {order && (
                    <div className="grid gap-4">
                        <DialogHeader className="items-center pr-0 text-center">
                            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100">
                                <CheckCircle2 className="size-8 text-emerald-600" />
                            </div>
                            <DialogTitle className="text-xl">
                                {t("বিজ্ঞাপন দেওয়া সম্পন্ন হয়েছে!", "Your ad has been submitted!")}
                            </DialogTitle>
                            <DialogDescription>
                                {t(
                                    "ধন্যবাদ! আপনার শ্রেণীভুক্ত বিজ্ঞাপনটি আমরা পেয়েছি।",
                                    "Thank you! We have received your classified ad.",
                                )}
                                {order.emailSent &&
                                    t(
                                        " বিস্তারিত আপনার ইমেইলেও পাঠানো হয়েছে।",
                                        " The details have also been sent to your email.",
                                    )}
                            </DialogDescription>
                        </DialogHeader>

                        {/* অর্ডারের সারাংশ */}
                        <div className="grid gap-2 rounded-lg border bg-muted/40 p-4 text-sm">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-muted-foreground">{t("অর্ডার নম্বর", "Order number")}</span>
                                <button
                                    type="button"
                                    onClick={copyOrderNumber}
                                    className="inline-flex items-center gap-1.5 font-mono text-base font-bold"
                                >
                                    {order.orderNumber}
                                    <Copy className="size-3.5 text-muted-foreground" />
                                </button>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-muted-foreground">{t("পত্রিকা", "Newspaper")}</span>
                                <span className="font-medium">{order.newspaperName}</span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-muted-foreground">{t("মোট মূল্য", "Total")}</span>
                                <span className="font-bold text-brand">
                                    {num(order.totalAmount)} {t("টাকা", "Tk")}
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {t(
                                    "অর্ডার নম্বরটি সংরক্ষণ করুন — অবস্থা দেখতে এটি আর আপনার ফোন নম্বর লাগবে।",
                                    "Keep this order number — you will need it and your phone number to check the status.",
                                )}
                            </p>
                        </div>

                        <Link
                            href={`/track-order?order=${encodeURIComponent(order.orderNumber)}`}
                            className="inline-flex items-center justify-center gap-2 rounded-md border border-brand px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft"
                        >
                            <ExternalLink className="size-4" />
                            {t("বিজ্ঞাপনের অবস্থা দেখুন", "Check ad status")}
                        </Link>

                        <BkashPaymentBox
                            orderNumber={order.orderNumber}
                            phone={order.phone}
                            totalAmount={order.totalAmount}
                        />
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default OrderSuccessDialog;
