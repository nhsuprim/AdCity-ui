"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { CheckCircle2, Copy, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import { BKASH_NUMBER } from "@/lib/constants";
import { useLang } from "@/lib/i18n";
import type { PublicOrder } from "@/types";

type T = (mix: string, en: string) => string;

const makeTrxSchema = (t: T) =>
    z.object({
        trxId: z
            .string()
            .trim()
            .min(1, t("Transaction ID দিন", "Enter the Transaction ID"))
            .regex(
                /^[A-Za-z0-9]{8,12}$/,
                t(
                    "সঠিক বিকাশ Transaction ID দিন (৮-১২ অক্ষর, যেমন 9BK4XYZ12A)",
                    "Enter a valid bKash Transaction ID (8-12 characters, e.g. 9BK4XYZ12A)",
                ),
            ),
    });

type TrxFormValues = z.infer<ReturnType<typeof makeTrxSchema>>;

interface BkashPaymentBoxProps {
    orderNumber: string;
    phone: string;
    totalAmount: number;
    // আগে TrxID দিয়ে থাকলে
    submittedTrxId?: string | null;
    onSubmitted?: (order: PublicOrder) => void;
}

// বিকাশে টাকা পাঠানোর নির্দেশনা + Transaction ID জমা
const BkashPaymentBox = ({ orderNumber, phone, totalAmount, submittedTrxId, onSubmitted }: BkashPaymentBoxProps) => {
    const { t, num } = useLang();
    const [doneTrxId, setDoneTrxId] = useState<string | null>(submittedTrxId ?? null);
    const [editing, setEditing] = useState(!submittedTrxId);

    const schema = useMemo(() => makeTrxSchema(t), [t]);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<TrxFormValues>({
        resolver: zodResolver(schema),
        defaultValues: { trxId: "" },
    });

    const copy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success(t("কপি হয়েছে", "Copied"));
        } catch {
            toast.error(t("কপি করা যায়নি", "Could not copy"));
        }
    };

    const onSubmit = async ({ trxId }: TrxFormValues) => {
        try {
            const res = await api.post<PublicOrder>("/classified-orders/pay", {
                orderNumber,
                phone,
                trxId: trxId.toUpperCase(),
            });
            toast.success(t("ধন্যবাদ! আপনার পেমেন্ট যাচাই করা হচ্ছে।", "Thank you! Your payment is being verified."));
            setDoneTrxId(res.data.bkashTrxId);
            setEditing(false);
            onSubmitted?.(res.data);
        } catch (error) {
            toast.error((error as Error).message || t("জমা দেওয়া যায়নি", "Could not submit"));
        }
    };

    return (
        <div className="grid gap-3 rounded-lg border border-[#e2136e]/30 bg-[#e2136e]/5 p-4">
            <div className="flex items-center gap-2">
                <span className="rounded bg-[#e2136e] px-2 py-0.5 text-xs font-bold text-white">
                    {t("বিকাশ", "bKash")}
                </span>
                <p className="font-semibold">{t("বিকাশে মূল্য পরিশোধ করুন", "Pay with bKash")}</p>
            </div>

            <ol className="grid list-decimal gap-1.5 pl-5 text-sm">
                <li>
                    {t("বিকাশ app থেকে", "From the bKash app,")} <b>Send Money</b> {t("করুন:", "to:")}{" "}
                    <button
                        type="button"
                        onClick={() => copy(BKASH_NUMBER)}
                        className="inline-flex items-center gap-1 rounded bg-white px-1.5 font-mono font-semibold hover:bg-muted"
                    >
                        {BKASH_NUMBER} <Copy className="size-3" />
                    </button>
                </li>
                <li>
                    {t("পরিমাণ:", "Amount:")}{" "}
                    <b>
                        {num(totalAmount)} {t("টাকা", "Tk")}
                    </b>
                </li>
                <li>
                    {t("Reference-এ লিখুন:", "Write in Reference:")}{" "}
                    <button
                        type="button"
                        onClick={() => copy(orderNumber)}
                        className="inline-flex items-center gap-1 rounded bg-white px-1.5 font-mono font-semibold hover:bg-muted"
                    >
                        {orderNumber} <Copy className="size-3" />
                    </button>
                </li>
                <li>
                    {t("বিকাশ থেকে পাওয়া Transaction ID নিচে দিন", "Enter the Transaction ID you got from bKash below")}
                </li>
            </ol>

            {!editing && doneTrxId ? (
                <div className="flex flex-wrap items-center gap-2 rounded-md bg-white p-3 text-sm">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    <span>
                        TrxID <b className="font-mono">{doneTrxId}</b>{" "}
                        {t(
                            'জমা হয়েছে — যাচাই হলে অর্ডার "পরিশোধিত" হবে।',
                            'submitted — the order will be marked "Paid" once verified.',
                        )}
                    </span>
                    <button
                        type="button"
                        onClick={() => setEditing(true)}
                        className="text-xs text-muted-foreground underline underline-offset-2"
                    >
                        {t("ভুল হয়েছে? আবার দিন", "Made a mistake? Enter again")}
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="grid gap-2" noValidate>
                    <Label htmlFor={`trx-${orderNumber}`}>Transaction ID</Label>
                    <div className="flex gap-2">
                        <Input
                            id={`trx-${orderNumber}`}
                            placeholder={t("যেমন 9BK4XYZ12A", "e.g. 9BK4XYZ12A")}
                            autoComplete="off"
                            className="bg-white font-mono uppercase placeholder:normal-case"
                            aria-invalid={!!errors.trxId}
                            {...register("trxId")}
                        />
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="shrink-0 bg-[#e2136e] text-white hover:bg-[#c5105f]"
                        >
                            {isSubmitting && <Loader2 className="animate-spin" />}
                            {t("জমা দিন", "Submit")}
                        </Button>
                    </div>
                    {errors.trxId && <p className="text-xs text-destructive">{errors.trxId.message}</p>}
                </form>
            )}

            <p className="text-xs text-muted-foreground">
                {t(
                    'মূল্য পরিশোধ না করলে অর্ডারটি "অপরিশোধিত" অবস্থায় থাকবে এবং পত্রিকায় পাঠানো হবে না।',
                    'Until payment is made, the order stays "Unpaid" and will not be sent to the newspaper.',
                )}
            </p>
        </div>
    );
};

export default BkashPaymentBox;
