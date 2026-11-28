"use client";

import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { calcAdPrice } from "@/lib/calcAdPrice";
import { useLang } from "@/lib/i18n";
import type { Newspaper } from "@/types";

// ---------------- Validation (zod) ----------------
// input-এর মান string থাকে — submit-এর সময় number বানানো হয়

const isNum = (v: string) => v.trim() !== "" && !Number.isNaN(Number(v));

type T = (mix: string, en: string) => string;

// ভাষা অনুযায়ী error message — t বদলালে schema নতুন করে তৈরি হয়
const makeNewspaperSchema = (t: T) => {
    const wholeNumber = (label: string, labelEn: string) =>
        z
            .string()
            .trim()
            .min(1, t(`${label} দিন`, `Enter ${labelEn}`))
            .refine((v) => /^\d+$/.test(v), t("পূর্ণ সংখ্যা দিন (দশমিক নয়)", "Enter a whole number (no decimals)"))
            .refine((v) => Number(v) >= 1, t("কমপক্ষে ১ হতে হবে", "Must be at least 1"));

    const money = (label: string, labelEn: string) =>
        z
            .string()
            .trim()
            .min(1, t(`${label} দিন`, `Enter ${labelEn}`))
            .refine(isNum, t("সঠিক সংখ্যা দিন", "Enter a valid number"))
            .refine((v) => Number(v) >= 0, t("ঋণাত্মক হতে পারবে না", "Cannot be negative"));

    return z
        .object({
            name: z
                .string()
                .trim()
                .min(2, t("পত্রিকার নাম দিন (কমপক্ষে ২ অক্ষর)", "Enter the newspaper name (at least 2 characters)"))
                .max(80, t("নাম অনেক লম্বা", "Name is too long")),
            baseWords: wholeNumber("প্রথম কত শব্দ", "the base word count"),
            basePrice: money("প্রথম শব্দগুলোর দাম", "the base price"),
            extraWordPrice: money("পরবর্তী প্রতি শব্দের দাম", "the price per extra word"),
            // খালি রাখা যাবে — তখন ভ্যাট নেই
            vatPercent: z
                .string()
                .trim()
                .refine((v) => v === "" || isNum(v), t("সঠিক সংখ্যা দিন", "Enter a valid number"))
                .refine(
                    (v) => v === "" || (Number(v) >= 0 && Number(v) <= 100),
                    t("০ থেকে ১০০-এর মধ্যে দিন", "Enter a value from 0 to 100"),
                ),
            maxWords: wholeNumber("সর্বোচ্চ শব্দ", "the maximum words"),
            sortOrder: z
                .string()
                .trim()
                .refine((v) => v === "" || /^\d+$/.test(v), t("পূর্ণ সংখ্যা দিন", "Enter a whole number")),
            isActive: z.boolean(),
        })
        .refine((d) => !isNum(d.baseWords) || !isNum(d.maxWords) || Number(d.maxWords) >= Number(d.baseWords), {
            message: t(
                "সর্বোচ্চ শব্দ, প্রথম শব্দ সংখ্যার চেয়ে কম হতে পারবে না",
                "Maximum words cannot be less than the base word count",
            ),
            path: ["maxWords"],
        });
};

type NewspaperFormValues = z.infer<ReturnType<typeof makeNewspaperSchema>>;

const toFormValues = (n?: Newspaper | null): NewspaperFormValues => ({
    name: n?.name ?? "",
    baseWords: n ? String(n.baseWords) : "",
    basePrice: n ? String(n.basePrice) : "",
    extraWordPrice: n ? String(n.extraWordPrice) : "",
    vatPercent: n?.vatPercent != null ? String(n.vatPercent) : "",
    maxWords: n ? String(n.maxWords) : "",
    sortOrder: n ? String(n.sortOrder) : "0",
    isActive: n?.isActive ?? true,
});

const toPayload = (v: NewspaperFormValues) => ({
    name: v.name,
    baseWords: Number(v.baseWords),
    basePrice: Number(v.basePrice),
    extraWordPrice: Number(v.extraWordPrice),
    vatPercent: v.vatPercent === "" ? null : Number(v.vatPercent),
    maxWords: Number(v.maxWords),
    sortOrder: v.sortOrder === "" ? 0 : Number(v.sortOrder),
    isActive: v.isActive,
});

// ---------------- Small field wrapper ----------------

const Field = ({
    id,
    label,
    error,
    hint,
    required,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    hint?: string;
    required?: boolean;
    children: React.ReactNode;
}) => (
    <div className="grid content-start gap-1.5">
        <Label htmlFor={id}>
            {label}
            {required && <span className="text-destructive">*</span>}
        </Label>
        {children}
        {error ? (
            <p className="text-xs text-destructive">{error}</p>
        ) : hint ? (
            <p className="text-xs text-muted-foreground">{hint}</p>
        ) : null}
    </div>
);

// ---------------- Live price preview ----------------

const PricePreview = ({ control }: { control: ReturnType<typeof useForm<NewspaperFormValues>>["control"] }) => {
    const [words, setWords] = useState("20");
    const { t, num } = useLang();
    const v = useWatch({ control });

    const ready = [v.baseWords, v.basePrice, v.extraWordPrice, v.maxWords].every((x) => isNum(x ?? ""));
    const w = Number(words) || 0;
    const price = ready
        ? calcAdPrice(
              {
                  baseWords: Number(v.baseWords),
                  basePrice: Number(v.basePrice),
                  extraWordPrice: Number(v.extraWordPrice),
                  vatPercent: isNum(v.vatPercent ?? "") ? Number(v.vatPercent) : null,
                  maxWords: Number(v.maxWords),
              },
              w,
          )
        : null;

    return (
        <div className="grid gap-2 rounded-md border border-dashed bg-muted/40 p-3 text-sm">
            <div className="flex items-center gap-2">
                <span className="text-muted-foreground">{t("উদাহরণ:", "Example:")}</span>
                <Input
                    type="number"
                    min={1}
                    value={words}
                    onChange={(e) => setWords(e.target.value)}
                    className="h-8 w-20"
                    aria-label={t("উদাহরণের শব্দ সংখ্যা", "Example word count")}
                />
                <span className="text-muted-foreground">{t("শব্দ", "words")}</span>
            </div>
            {!price ? (
                <p className="text-xs text-muted-foreground">
                    {t("উপরের সংখ্যাগুলো দিলে এখানে দাম দেখাবে।", "Fill in the numbers above to see the price here.")}
                </p>
            ) : price.isOverLimit ? (
                <p className="text-xs text-destructive">
                    {t(
                        `সর্বোচ্চ ${num(Number(v.maxWords))} শব্দের বেশি — জমা নেওয়া হবে না।`,
                        `More than ${num(Number(v.maxWords))} words — it will not be accepted.`,
                    )}
                </p>
            ) : (
                <p>
                    {t("মূল্য", "Price")} {num(price.subtotal)}
                    {price.vat > 0 && (
                        <>
                            {" "}
                            + {t("ভ্যাট", "VAT")} {num(price.vat)}
                        </>
                    )}{" "}
                    ={" "}
                    <b className="text-primary">
                        {t("মোট", "Total")} {num(price.total)} {t("টাকা", "Tk")}
                    </b>
                </p>
            )}
        </div>
    );
};

// ---------------- Form ----------------

interface FormProps {
    newspaper?: Newspaper | null;
    onClose: () => void;
    onSaved: () => void;
    setLocked: (v: boolean) => void;
}

// Dialog খুললে প্রতিবার নতুন করে mount হয় — defaultValues সরাসরি props থেকে
const NewspaperForm = ({ newspaper, onClose, onSaved, setLocked }: FormProps) => {
    const isEdit = Boolean(newspaper);
    const { t } = useLang();
    const newspaperSchema = useMemo(() => makeNewspaperSchema(t), [t]);

    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<NewspaperFormValues>({
        resolver: zodResolver(newspaperSchema),
        defaultValues: toFormValues(newspaper),
        mode: "onTouched",
    });

    const onSubmit = async (values: NewspaperFormValues) => {
        setLocked(true);
        try {
            const payload = toPayload(values);
            const res =
                isEdit && newspaper
                    ? await api.patch(`/newspapers/${newspaper.id}`, payload)
                    : await api.post("/newspapers", payload);

            toast.success(res.message);
            onClose();
            onSaved();
        } catch (error) {
            const message = (error as Error).message || t("সংরক্ষণ করা যায়নি", "Could not save");
            // নাম আগে থেকে থাকলে নামের ঘরেই error দেখাই
            if (message.toLowerCase().includes("name")) setError("name", { message });
            toast.error(message);
        } finally {
            setLocked(false);
        }
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>
                    {isEdit ? t("পত্রিকা এডিট", "Edit newspaper") : t("নতুন পত্রিকা", "New newspaper")}
                </DialogTitle>
                <DialogDescription>
                    {t(
                        "এই সংখ্যাগুলো দিয়েই classified form-এ দাম হিসাব হবে।",
                        "The classified form calculates prices from these numbers.",
                    )}
                </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                <Field id="np-name" label={t("পত্রিকার নাম", "Newspaper name")} error={errors.name?.message} required>
                    <Input
                        id="np-name"
                        placeholder={t("যেমন: প্রথম আলো", "e.g. Prothom Alo")}
                        aria-invalid={!!errors.name}
                        {...register("name")}
                    />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                        id="np-baseWords"
                        label={t("প্রথম কত শব্দ", "Base words")}
                        error={errors.baseWords?.message}
                        required
                    >
                        <Input
                            id="np-baseWords"
                            type="number"
                            min={1}
                            placeholder="16"
                            aria-invalid={!!errors.baseWords}
                            {...register("baseWords")}
                        />
                    </Field>
                    <Field
                        id="np-basePrice"
                        label={t("প্রথম শব্দগুলোর মোট দাম (টাকা)", "Price for base words (Tk)")}
                        error={errors.basePrice?.message}
                        required
                    >
                        <Input
                            id="np-basePrice"
                            type="number"
                            min={0}
                            step="any"
                            placeholder="750"
                            aria-invalid={!!errors.basePrice}
                            {...register("basePrice")}
                        />
                    </Field>
                    <Field
                        id="np-extraWordPrice"
                        label={t("পরবর্তী প্রতি শব্দ (টাকা)", "Each extra word (Tk)")}
                        error={errors.extraWordPrice?.message}
                        required
                    >
                        <Input
                            id="np-extraWordPrice"
                            type="number"
                            min={0}
                            step="any"
                            placeholder="40"
                            aria-invalid={!!errors.extraWordPrice}
                            {...register("extraWordPrice")}
                        />
                    </Field>
                    <Field
                        id="np-vat"
                        label={t("ভ্যাট (%)", "VAT (%)")}
                        error={errors.vatPercent?.message}
                        hint={t("খালি রাখলে ভ্যাট যোগ হবে না", "Leave empty for no VAT")}
                    >
                        <Input
                            id="np-vat"
                            type="number"
                            min={0}
                            max={100}
                            step="any"
                            placeholder="15"
                            aria-invalid={!!errors.vatPercent}
                            {...register("vatPercent")}
                        />
                    </Field>
                    <Field
                        id="np-maxWords"
                        label={t("সর্বোচ্চ শব্দ", "Maximum words")}
                        error={errors.maxWords?.message}
                        hint={t("এর বেশি লিখলে form error দেখাবে", "The form shows an error above this")}
                        required
                    >
                        <Input
                            id="np-maxWords"
                            type="number"
                            min={1}
                            placeholder="40"
                            aria-invalid={!!errors.maxWords}
                            {...register("maxWords")}
                        />
                    </Field>
                    <Field
                        id="np-sort"
                        label={t("ক্রম", "Order")}
                        error={errors.sortOrder?.message}
                        hint={t("ছোট সংখ্যা dropdown-এ আগে", "Smaller numbers come first in the dropdown")}
                    >
                        <Input
                            id="np-sort"
                            type="number"
                            min={0}
                            aria-invalid={!!errors.sortOrder}
                            {...register("sortOrder")}
                        />
                    </Field>
                </div>

                <PricePreview control={control} />

                <Controller
                    control={control}
                    name="isActive"
                    render={({ field }) => (
                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(c)} />
                            {t("Classified form-এ দেখাবে (Active)", "Show on the classified form (Active)")}
                        </label>
                    )}
                />

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="animate-spin" />}
                        {isEdit ? "Save changes" : "Add newspaper"}
                    </Button>
                </DialogFooter>
            </form>
        </>
    );
};

// ---------------- Dialog ----------------

interface NewspaperFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    // দিলে edit, না দিলে নতুন
    newspaper?: Newspaper | null;
    onSaved: () => void;
}

const NewspaperFormDialog = ({ open, onOpenChange, newspaper, onSaved }: NewspaperFormDialogProps) => {
    // সংরক্ষণ চলাকালীন dialog বন্ধ হবে না
    const [locked, setLocked] = useState(false);

    return (
        <Dialog open={open} onOpenChange={(o) => !locked && onOpenChange(o)}>
            <DialogContent className="max-w-2xl">
                <NewspaperForm
                    key={newspaper?.id ?? "new"}
                    newspaper={newspaper}
                    onClose={() => onOpenChange(false)}
                    onSaved={onSaved}
                    setLocked={setLocked}
                />
            </DialogContent>
        </Dialog>
    );
};

export default NewspaperFormDialog;
