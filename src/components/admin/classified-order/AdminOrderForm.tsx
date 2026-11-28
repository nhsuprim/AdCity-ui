"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "@/components/shared/DateInput";
import { api, ApiError } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { calcAdPrice, countWords } from "@/lib/calcAdPrice";
import { getOrderStatusItems, getPaymentStatusItems } from "@/lib/orderStatus";
import { useLang } from "@/lib/i18n";
import type { ClassifiedOrder, Newspaper } from "@/types";

const CUSTOM_TITLE = "__custom";

const ALLOWED_FILE_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_FILE_MB = 10;

type T = (mix: string, en: string) => string;

const makeSchema = (t: T) =>
    z
        .object({
            newspaperId: z.string().min(1, t("পত্রিকা বাছাই করুন", "Select a newspaper")),
            name: z.string().trim().max(80, t("নাম অনেক লম্বা", "Name is too long")),
            organization: z.string().trim().max(120, t("নাম অনেক লম্বা", "Name is too long")),
            phone: z
                .string()
                .trim()
                .min(1, t("ফোন নম্বর দিন", "Enter a phone number"))
                .regex(/^01[3-9]\d{8}$/, t("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন", "Enter a valid 11-digit mobile number")),
            email: z
                .string()
                .trim()
                .refine(
                    (v) => v === "" || z.string().email().safeParse(v).success,
                    t("সঠিক ইমেইল দিন", "Enter a valid email"),
                ),
            publishDate: z.string(),
            titleChoice: z.string().min(1, t("শিরোনাম বাছাই করুন", "Select a title")),
            customTitle: z.string().trim().max(120, t("শিরোনাম অনেক লম্বা", "Title is too long")),
            adText: z
                .string()
                .trim()
                .min(1, t("বিজ্ঞাপনের লেখা দিন", "Write the ad text"))
                .max(5000, t("লেখা অনেক লম্বা", "Text is too long")),
            file: z
                .custom<File | null>()
                .refine(
                    (f) => !f || ALLOWED_FILE_TYPES.includes(f.type),
                    t("শুধু PDF, JPG, PNG, WEBP, DOC বা DOCX ফাইল", "Only PDF, JPG, PNG, WEBP, DOC or DOCX files"),
                )
                .refine(
                    (f) => !f || f.size <= MAX_FILE_MB * 1024 * 1024,
                    t(`ফাইল ${MAX_FILE_MB}MB-এর বেশি হতে পারবে না`, `File cannot be larger than ${MAX_FILE_MB}MB`),
                ),
            status: z.enum(["NEW", "CONFIRMED", "PUBLISHED", "CANCELLED"]),
            paymentStatus: z.enum(["UNPAID", "PAID"]),
            bkashTrxId: z
                .string()
                .trim()
                .refine(
                    (v) => v === "" || /^[A-Za-z0-9]{8,12}$/.test(v),
                    t("সঠিক TrxID দিন (৮-১২ অক্ষর)", "Enter a valid TrxID (8-12 characters)"),
                ),
            adminNote: z.string().trim().max(2000, t("নোট অনেক লম্বা", "Note is too long")),
            useCustomPrice: z.boolean(),
            customTotal: z.string().trim(),
        })
        .superRefine((d, ctx) => {
            if (d.titleChoice === CUSTOM_TITLE && !d.customTitle) {
                ctx.addIssue({
                    code: "custom",
                    path: ["customTitle"],
                    message: t("শিরোনাম লিখুন", "Write a title"),
                });
            }
            if (d.useCustomPrice) {
                const n = Number(d.customTotal);
                if (d.customTotal === "" || Number.isNaN(n) || n < 0) {
                    ctx.addIssue({
                        code: "custom",
                        path: ["customTotal"],
                        message: t("সঠিক মূল্য দিন (০ বা বেশি)", "Enter a valid price (0 or more)"),
                    });
                }
            }
        });

type FormValues = z.infer<ReturnType<typeof makeSchema>>;

const defaultValues: FormValues = {
    newspaperId: "",
    name: "",
    organization: "",
    phone: "",
    email: "",
    publishDate: "",
    titleChoice: "",
    customTitle: "",
    adText: "",
    file: null,
    status: "CONFIRMED",
    paymentStatus: "UNPAID",
    bkashTrxId: "",
    adminNote: "",
    useCustomPrice: false,
    customTotal: "",
};

const FieldError = ({ message }: { message?: string }) =>
    message ? <p className="text-xs text-destructive">{message}</p> : null;

// Admin নিজে অর্ডার দেয় — ফোনে / অফিসে নেওয়া বিজ্ঞাপন
const AdminOrderForm = () => {
    const router = useRouter();
    const [newspapers, setNewspapers] = useState<Newspaper[]>([]);
    const [sampleTitles, setSampleTitles] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const { t, num, lang } = useLang();
    const schema = useMemo(() => makeSchema(t), [t]);
    const statusItems = getOrderStatusItems(lang);
    const paymentItems = getPaymentStatusItems(lang);
    const titles = [
        ...sampleTitles.map((title) => ({ value: title, label: title })),
        {
            value: CUSTOM_TITLE,
            label: t("✏️ অন্য শিরোনাম লিখুন", "✏️ Write another title"),
        },
    ];

    const {
        register,
        control,
        handleSubmit,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues,
        mode: "onTouched",
    });

    useEffect(() => {
        Promise.allSettled([
            api.get<Newspaper[]>("/newspapers/admin/all"),
            api.get<{ title: string; language?: "BN" | "EN" }[]>("/sample-ads"),
        ])
            .then(([papersRes, titlesRes]) => {
                const papers =
                    papersRes.status === "fulfilled" && Array.isArray(papersRes.value?.data)
                        ? papersRes.value.data
                        : [];
                setNewspapers(papers);
                const firstActive = papers.find((p) => p.isActive) ?? papers[0];
                if (firstActive) setValue("newspaperId", firstActive.id);

                const list =
                    titlesRes.status === "fulfilled" && Array.isArray(titlesRes.value?.data)
                        ? titlesRes.value.data
                        : [];
                const unique = Array.from(new Set(list.filter((a) => a.language !== "EN").map((a) => a.title)));
                setSampleTitles(unique);
                setValue("titleChoice", unique[0] ?? CUSTOM_TITLE);
            })
            .finally(() => setLoading(false));
    }, [setValue]);

    const newspaperId = useWatch({ control, name: "newspaperId" });
    const adText = useWatch({ control, name: "adText" });
    const titleChoice = useWatch({ control, name: "titleChoice" });
    const useCustomPrice = useWatch({ control, name: "useCustomPrice" });
    const paymentStatus = useWatch({ control, name: "paymentStatus" });

    const newspaper = newspapers.find((n) => n.id === newspaperId) ?? null;
    const words = countWords(adText ?? "");
    const price = newspaper ? calcAdPrice(newspaper, words) : null;

    const newspaperItems = newspapers.map((n) => ({
        value: n.id,
        label: n.isActive ? n.name : `${n.name} (${t("লুকানো", "hidden")})`,
    }));

    const onSubmit = async ({ file, titleChoice, customTitle, useCustomPrice, customTotal, ...values }: FormValues) => {
        const data = {
            ...values,
            adTitle: titleChoice === CUSTOM_TITLE ? customTitle : titleChoice,
            customTotal: useCustomPrice ? Number(customTotal) : null,
        };

        const formData = new FormData();
        formData.append("data", JSON.stringify(data));
        if (file) formData.append("file", file);

        try {
            const res = await api.post<ClassifiedOrder>("/classified-orders/admin", formData);
            showToast.success(t(`অর্ডার ${res.data.orderNumber} তৈরি হয়েছে`, `Order ${res.data.orderNumber} created`));
            router.push(`/admin/classified-orders/${res.data.id}`);
        } catch (error) {
            if (error instanceof ApiError && error.errors?.length) {
                error.errors.forEach((e) => {
                    const path = e.path === "adTitle" ? "customTitle" : e.path;
                    if (path in defaultValues) setError(path as keyof FormValues, { message: e.message });
                });
            }
            showToast.error(error);
        }
    };

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid gap-5 lg:grid-cols-[1fr_340px] lg:items-start"
            noValidate
        >
            <div className="grid gap-5">
                {/* বিজ্ঞাপন */}
                <Card>
                    <CardHeader>
                        <CardTitle>{t("বিজ্ঞাপন", "Ad")}</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-1.5">
                                <Label>{t("পত্রিকা", "Newspaper")}</Label>
                                <Controller
                                    control={control}
                                    name="newspaperId"
                                    render={({ field }) => (
                                        <Select
                                            items={newspaperItems}
                                            value={field.value || null}
                                            disabled={loading}
                                            onValueChange={(v) => field.onChange((v as string) ?? "")}
                                        >
                                            <SelectTrigger aria-invalid={!!errors.newspaperId}>
                                                <SelectValue
                                                    placeholder={
                                                        loading
                                                            ? t("লোড হচ্ছে...", "Loading...")
                                                            : t("পত্রিকা বাছাই করুন", "Select a newspaper")
                                                    }
                                                />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {newspaperItems.map((n) => (
                                                    <SelectItem key={n.value} value={n.value}>
                                                        {n.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                                <FieldError message={errors.newspaperId?.message} />
                            </div>

                            <div className="grid gap-1.5">
                                <Label htmlFor="ao-date">{t("প্রকাশের তারিখ", "Publish date")}</Label>
                                <DateInput id="ao-date" {...register("publishDate")} />
                            </div>
                        </div>

                        <div className="grid gap-1.5">
                            <Label>{t("শিরোনাম", "Title")}</Label>
                            <Controller
                                control={control}
                                name="titleChoice"
                                render={({ field }) => (
                                    <Select
                                        items={titles}
                                        value={field.value || null}
                                        disabled={loading}
                                        onValueChange={(v) => field.onChange((v as string) ?? "")}
                                    >
                                        <SelectTrigger aria-invalid={!!errors.titleChoice}>
                                            <SelectValue placeholder={t("শিরোনাম বাছাই করুন", "Select a title")} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {titles.map((opt) => (
                                                <SelectItem key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            {titleChoice === CUSTOM_TITLE && (
                                <Input
                                    id="ao-custom-title"
                                    placeholder={t(
                                        "শিরোনাম লিখুন, যেমন: হারানো বিজ্ঞপ্তি",
                                        "Write a title, e.g. Lost notice",
                                    )}
                                    aria-invalid={!!errors.customTitle}
                                    {...register("customTitle")}
                                />
                            )}
                            <FieldError message={errors.titleChoice?.message || errors.customTitle?.message} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="ao-text">{t("বিজ্ঞাপনের লেখা", "Ad text")}</Label>
                            <Textarea id="ao-text" rows={7} aria-invalid={!!errors.adText} {...register("adText")} />
                            <p className="text-xs text-muted-foreground">
                                {t("মোট শব্দ:", "Total words:")} {num(words)}
                                {newspaper && ` | ${t("সর্বোচ্চ", "Max")} ${num(newspaper.maxWords)}`}
                            </p>
                            {newspaper && words > newspaper.maxWords && (
                                <p className="flex items-center gap-1 text-xs text-amber-700">
                                    <AlertTriangle className="size-3.5" />
                                    {t(
                                        "শব্দ-সীমার বেশি — admin হিসেবে জমা দেওয়া যাবে, গ্রাহক পারতেন না।",
                                        "Over the word limit — admins can still submit it, customers could not.",
                                    )}
                                </p>
                            )}
                            <FieldError message={errors.adText?.message} />
                        </div>

                        <div className="grid gap-1.5">
                            <Label htmlFor="ao-file">
                                {t("ফাইল", "File")}{" "}
                                <span className="text-xs font-normal text-muted-foreground">
                                    {t("(ঐচ্ছিক)", "(optional)")}
                                </span>
                            </Label>
                            <Controller
                                control={control}
                                name="file"
                                render={({ field }) => (
                                    <Input
                                        id="ao-file"
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                                        aria-invalid={!!errors.file}
                                        onBlur={field.onBlur}
                                        onChange={(e) => field.onChange(e.target.files?.[0] ?? null)}
                                    />
                                )}
                            />
                            {errors.file ? (
                                <FieldError message={errors.file.message} />
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    PDF, JPG, PNG, DOC, DOCX — {t("সর্বোচ্চ", "max")} {num(MAX_FILE_MB)}MB
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* গ্রাহক */}
                <Card>
                    <CardHeader>
                        <CardTitle>{t("গ্রাহক", "Customer")}</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-1.5">
                            <Label htmlFor="ao-name">{t("নাম", "Name")}</Label>
                            <Input id="ao-name" aria-invalid={!!errors.name} {...register("name")} />
                            <FieldError message={errors.name?.message} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="ao-org">{t("প্রতিষ্ঠান", "Organization")}</Label>
                            <Input id="ao-org" aria-invalid={!!errors.organization} {...register("organization")} />
                            <FieldError message={errors.organization?.message} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="ao-phone">
                                {t("ফোন", "Phone")} <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="ao-phone"
                                type="tel"
                                inputMode="numeric"
                                placeholder="01XXXXXXXXX"
                                aria-invalid={!!errors.phone}
                                {...register("phone")}
                            />
                            <FieldError message={errors.phone?.message} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="ao-email">
                                {t("ইমেইল", "Email")}{" "}
                                <span className="text-xs font-normal text-muted-foreground">
                                    {t("(ঐচ্ছিক)", "(optional)")}
                                </span>
                            </Label>
                            <Input
                                id="ao-email"
                                type="email"
                                placeholder={t(
                                    "দিলে গ্রাহক নিশ্চিতকরণ ইমেইল পাবেন",
                                    "Customer gets a confirmation email",
                                )}
                                aria-invalid={!!errors.email}
                                {...register("email")}
                            />
                            <FieldError message={errors.email?.message} />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* ডান পাশে: মূল্য, অবস্থা, পেমেন্ট */}
            <div className="grid gap-5 lg:sticky lg:top-4">
                <Card>
                    <CardHeader>
                        <CardTitle>{t("মূল্য", "Price")}</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-3 text-sm">
                        <div className="grid gap-1 rounded-md bg-muted/60 p-3">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("হিসাব অনুযায়ী মূল্য", "Calculated price")}
                                </span>
                                <span>{price ? `${num(price.subtotal)} ${t("টাকা", "Tk")}` : "—"}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">{t("ভ্যাট", "VAT")}</span>
                                <span>{price ? `${num(price.vat)} ${t("টাকা", "Tk")}` : "—"}</span>
                            </div>
                            <div className="flex justify-between font-semibold">
                                <span>{t("মোট", "Total")}</span>
                                <span className={useCustomPrice ? "text-muted-foreground line-through" : ""}>
                                    {price ? `${num(price.total)} ${t("টাকা", "Tk")}` : "—"}
                                </span>
                            </div>
                        </div>

                        <Controller
                            control={control}
                            name="useCustomPrice"
                            render={({ field }) => (
                                <label className="flex cursor-pointer items-center gap-2">
                                    <Checkbox
                                        checked={field.value}
                                        onCheckedChange={(v) => field.onChange(Boolean(v))}
                                    />
                                    {t(
                                        "কাস্টম মূল্য দিন (ছাড় / বিশেষ দাম)",
                                        "Set a custom price (discount / special rate)",
                                    )}
                                </label>
                            )}
                        />
                        {useCustomPrice && (
                            <div className="grid gap-1.5">
                                <Label htmlFor="ao-custom-total">{t("মোট মূল্য (টাকা)", "Total price (Tk)")}</Label>
                                <Input
                                    id="ao-custom-total"
                                    type="number"
                                    min={0}
                                    step="1"
                                    placeholder={price ? String(price.total) : "0"}
                                    aria-invalid={!!errors.customTotal}
                                    {...register("customTotal")}
                                />
                                <FieldError message={errors.customTotal?.message} />
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>{t("অবস্থা ও পেমেন্ট", "Status & payment")}</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-4">
                        <div className="grid gap-1.5">
                            <Label>{t("অবস্থা", "Status")}</Label>
                            <Controller
                                control={control}
                                name="status"
                                render={({ field }) => (
                                    <Select
                                        items={statusItems}
                                        value={field.value}
                                        onValueChange={(v) => field.onChange(v)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statusItems.map((s) => (
                                                <SelectItem key={s.value} value={s.value}>
                                                    {s.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </div>
                        <div className="grid gap-1.5">
                            <Label>{t("পেমেন্ট", "Payment")}</Label>
                            <Controller
                                control={control}
                                name="paymentStatus"
                                render={({ field }) => (
                                    <Select
                                        items={paymentItems}
                                        value={field.value}
                                        onValueChange={(v) => field.onChange(v)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {paymentItems.map((s) => (
                                                <SelectItem key={s.value} value={s.value}>
                                                    {s.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                            {paymentStatus === "PAID" && (
                                <p className="text-xs text-muted-foreground">
                                    {t(
                                        "নগদ / অফিসে নেওয়া হলে TrxID খালি রাখুন।",
                                        "Leave TrxID empty for cash / office payments.",
                                    )}
                                </p>
                            )}
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="ao-trx">
                                {t("বিকাশ TrxID", "bKash TrxID")}{" "}
                                <span className="text-xs font-normal text-muted-foreground">
                                    {t("(ঐচ্ছিক)", "(optional)")}
                                </span>
                            </Label>
                            <Input
                                id="ao-trx"
                                className="font-mono uppercase"
                                autoComplete="off"
                                aria-invalid={!!errors.bkashTrxId}
                                {...register("bkashTrxId")}
                            />
                            <FieldError message={errors.bkashTrxId?.message} />
                        </div>
                        <div className="grid gap-1.5">
                            <Label htmlFor="ao-note">Admin note</Label>
                            <Textarea
                                id="ao-note"
                                rows={3}
                                placeholder={t("যেমন: ফোনে অর্ডার, নগদ দিয়েছে", "e.g. phone order, paid in cash")}
                                aria-invalid={!!errors.adminNote}
                                {...register("adminNote")}
                            />
                            <FieldError message={errors.adminNote?.message} />
                        </div>

                        <Button
                            type="submit"
                            disabled={isSubmitting || loading}
                            className="w-full bg-brand text-brand-foreground hover:bg-brand-hover"
                        >
                            {isSubmitting && <Loader2 className="animate-spin" />}
                            {t("অর্ডার তৈরি করুন", "Create order")}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </form>
    );
};

export default AdminOrderForm;
