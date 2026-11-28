"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/shared/DateInput";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, ApiError } from "@/lib/api";
import { calcAdPrice, countWords } from "@/lib/calcAdPrice";
import { useLang } from "@/lib/i18n";
import { saveLastOrder } from "@/lib/orderStatus";
import OrderSuccessDialog from "./OrderSuccessDialog";
import type { OrderCreated, PublicNewspaper } from "@/types";

// বিজ্ঞাপনের শিরোনাম = admin panel-এর Sample Ads (নমুনা বিজ্ঞাপন)-এর title
type AdTitleOption = { id: string; title: string; language?: "BN" | "EN" };

// সংযুক্ত ফাইল — pdf, ছবি, Word (backend-এর নিয়মের সাথে মিল রেখে)
const ALLOWED_FILE_TYPES = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_FILE_MB = 10;

// আজকের তারিখ "YYYY-MM-DD" (local) — অতীতের তারিখ আটকাতে
const todayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

type T = (mix: string, en: string) => string;

// পত্রিকা অনুযায়ী সর্বোচ্চ শব্দ বদলায় — getNewspapers() সবসময় সর্বশেষ list দেয়
// t / num — ভাষা অনুযায়ী error message
const makeSchema = (getNewspapers: () => PublicNewspaper[], t: T, num: (n: number) => string) =>
    z
        .object({
            newspaperId: z.string().min(1, t("পত্রিকা বাছাই করুন", "Select a newspaper")),
            name: z.string().trim().max(80, t("নাম অনেক লম্বা", "Name is too long")),
            organization: z.string().trim().max(120, t("নাম অনেক লম্বা", "Name is too long")),
            phone: z
                .string()
                .trim()
                .min(1, t("ফোন নম্বর দিন", "Enter your phone number"))
                .regex(
                    /^01[3-9]\d{8}$/,
                    t(
                        "সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)",
                        "Enter a valid 11-digit mobile number (e.g. 017XXXXXXXX)",
                    ),
                ),
            // ঐচ্ছিক — দিলে সঠিক হতে হবে
            email: z
                .string()
                .trim()
                .refine(
                    (v) => v === "" || z.string().email().safeParse(v).success,
                    t("সঠিক ইমেইল দিন", "Enter a valid email"),
                ),
            publishDate: z
                .string()
                .refine(
                    (v) => v === "" || v >= todayStr(),
                    t("আজ বা পরের কোনো তারিখ দিন", "Choose today or a later date"),
                ),
            adTitle: z.string().min(1, t("বিজ্ঞাপনের শিরোনাম বাছাই করুন", "Select an ad title")),
            adText: z.string().trim().min(1, t("বিজ্ঞাপনের লেখা দিন", "Write your ad")),
            file: z
                .custom<File | null>()
                .refine(
                    (f) => !f || ALLOWED_FILE_TYPES.includes(f.type),
                    t(
                        "শুধু PDF, JPG, PNG, WEBP, DOC বা DOCX ফাইল দেওয়া যাবে",
                        "Only PDF, JPG, PNG, WEBP, DOC or DOCX files are allowed",
                    ),
                )
                .refine(
                    (f) => !f || f.size <= MAX_FILE_MB * 1024 * 1024,
                    t(`ফাইল ${MAX_FILE_MB}MB-এর বেশি হতে পারবে না`, `File cannot be larger than ${MAX_FILE_MB}MB`),
                ),
        })
        .superRefine((d, ctx) => {
            const paper = getNewspapers().find((n) => n.id === d.newspaperId);
            if (!paper) return;
            const words = countWords(d.adText);
            if (words > paper.maxWords) {
                ctx.addIssue({
                    code: "custom",
                    path: ["adText"],
                    message: t(
                        `${paper.name}-এ সর্বোচ্চ ${num(paper.maxWords)} শব্দ লেখা যাবে — আপনি ${num(words)} শব্দ লিখেছেন`,
                        `${paper.name} allows at most ${num(paper.maxWords)} words — you wrote ${num(words)}`,
                    ),
                });
            }
        });

type ClassifiedFormValues = z.infer<ReturnType<typeof makeSchema>>;

const FieldError = ({ message }: { message?: string }) =>
    message ? <p className="text-xs text-destructive">{message}</p> : null;

const defaultValues: ClassifiedFormValues = {
    newspaperId: "",
    name: "",
    organization: "",
    phone: "",
    email: "",
    publishDate: "",
    adTitle: "",
    adText: "",
    file: null,
};

const ClassifiedAdForm = () => {
    const { t, num } = useLang();
    // পত্রিকা (Newspapers) আর শিরোনাম (Sample Ads) — দুটোই backend থেকে, শুধু active
    const [newspapers, setNewspapers] = useState<PublicNewspaper[]>([]);
    const [adTitles, setAdTitles] = useState<{ value: string; label: string }[]>([]);
    const [loadingPapers, setLoadingPapers] = useState(true);
    const papersRef = useRef<PublicNewspaper[]>([]);

    // জমা সফল হলে dialog
    const [createdOrder, setCreatedOrder] = useState<OrderCreated | null>(null);
    // ফাইল input খালি করতে (নতুন key দিলে input নতুন করে বসে)
    const [fileInputKey, setFileInputKey] = useState(0);

    const schema = useMemo(() => makeSchema(() => papersRef.current, t, num), [t, num]);

    const {
        register,
        control,
        handleSubmit,
        reset,
        trigger,
        setValue,
        setError,
        formState: { errors, isSubmitting, isSubmitted },
    } = useForm<ClassifiedFormValues>({
        resolver: zodResolver(schema),
        defaultValues,
        mode: "onTouched",
    });

    useEffect(() => {
        // দুটো একসাথে আনা — একটা ব্যর্থ হলেও অন্যটা কাজ করবে
        Promise.allSettled([api.get<PublicNewspaper[]>("/newspapers"), api.get<AdTitleOption[]>("/sample-ads")])
            .then(([papersRes, titlesRes]) => {
                const papers =
                    papersRes.status === "fulfilled" && Array.isArray(papersRes.value?.data)
                        ? papersRes.value.data
                        : [];
                papersRef.current = papers;
                setNewspapers(papers);
                // প্রথম পত্রিকা আগে থেকে বাছাই করা থাকবে
                if (papers[0]) setValue("newspaperId", papers[0].id);

                const titles =
                    titlesRes.status === "fulfilled" && Array.isArray(titlesRes.value?.data)
                        ? titlesRes.value.data
                              .filter((a) => a.language !== "EN") // বিজ্ঞাপন কেবল বাংলায়
                              .map((a) => ({ value: a.title, label: a.title }))
                        : [];
                setAdTitles(titles);
                if (titles[0]) setValue("adTitle", titles[0].value);
            })
            .finally(() => setLoadingPapers(false));
    }, [setValue]);

    const newspaperId = useWatch({ control, name: "newspaperId" });
    const adText = useWatch({ control, name: "adText" });

    const newspaper = newspapers.find((n) => n.id === newspaperId) ?? null;
    const newspaperItems = newspapers.map((n) => ({ value: n.id, label: n.name }));

    const words = countWords(adText ?? "");
    const price = newspaper ? calcAdPrice(newspaper, words) : null;
    const maxWords = newspaper?.maxWords ?? 0;
    const remaining = maxWords - words;
    const isOverLimit = Boolean(newspaper) && remaining < 0;

    const onSubmit = async ({ file, ...values }: ClassifiedFormValues) => {
        // multipart: data = JSON, file = সংযুক্ত ফাইল (backend-এর নিয়ম)
        const formData = new FormData();
        formData.append("data", JSON.stringify(values));
        if (file) formData.append("file", file);

        try {
            // দাম backend নিজে আবার হিসাব করে — browser-এর হিসাব পাঠানো হয় না
            const res = await api.post<OrderCreated>("/classified-orders", formData);

            saveLastOrder(res.data.orderNumber, res.data.phone);
            setCreatedOrder(res.data);

            reset({
                ...defaultValues,
                newspaperId: newspapers[0]?.id ?? "",
                adTitle: adTitles[0]?.value ?? "",
            });
            setFileInputKey((k) => k + 1);
        } catch (error) {
            // backend-এর validation error সংশ্লিষ্ট ঘরের নিচে দেখাই
            if (error instanceof ApiError && error.errors?.length) {
                error.errors.forEach((e) => {
                    if (e.path in defaultValues) {
                        setError(e.path as keyof ClassifiedFormValues, { message: e.message });
                    }
                });
            }
            toast.error(
                (error as Error).message || t("জমা দেওয়া যায়নি, আবার চেষ্টা করুন", "Could not submit, please try again"),
            );
        }
    };

    if (!loadingPapers && newspapers.length === 0) {
        return (
            <section className="grid content-start gap-2">
                <h2 className="text-xl font-bold">{t("শ্রেণীভুক্ত বিজ্ঞাপন", "Classified ads")}</h2>
                <p className="text-sm text-muted-foreground">
                    {t(
                        "এই মুহূর্তে কোনো পত্রিকা পাওয়া যায়নি। পরে আবার চেষ্টা করুন।",
                        "No newspapers are available right now. Please try again later.",
                    )}
                </p>
            </section>
        );
    }

    return (
        <section className="grid content-start gap-4">
            <div>
                <h2 className="text-xl font-bold">{t("শ্রেণীভুক্ত বিজ্ঞাপন", "Classified ads")}</h2>
                <p className="text-sm text-muted-foreground">{t("পত্রিকা বাছাই করুন", "Select a newspaper")}</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                {/* পত্রিকা — Newspapers থেকে */}
                <div className="grid gap-1.5">
                    <Controller
                        control={control}
                        name="newspaperId"
                        render={({ field }) => (
                            <Select
                                items={newspaperItems}
                                value={field.value || null}
                                disabled={loadingPapers}
                                onValueChange={(v) => {
                                    field.onChange((v as string) ?? "");
                                    // পত্রিকা বদলালে শব্দ-সীমা আবার যাচাই
                                    if (isSubmitted || adText) void trigger("adText");
                                }}
                            >
                                <SelectTrigger className="w-full" aria-invalid={!!errors.newspaperId}>
                                    <SelectValue
                                        placeholder={
                                            loadingPapers
                                                ? t("পত্রিকা লোড হচ্ছে...", "Loading newspapers...")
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
                    <Label htmlFor="ca-name">{t("নাম", "Name")}</Label>
                    <Input id="ca-name" aria-invalid={!!errors.name} {...register("name")} />
                    <FieldError message={errors.name?.message} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="ca-org">{t("প্রতিষ্ঠানের নাম", "Organization")}</Label>
                    <Input
                        id="ca-org"
                        placeholder={t("প্রতিষ্ঠান যদি থাকে, তবে পূরণ করুন", "Fill in if you have an organization")}
                        aria-invalid={!!errors.organization}
                        {...register("organization")}
                    />
                    <FieldError message={errors.organization?.message} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="ca-phone">
                        {t("ফোন", "Phone")} <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id="ca-phone"
                        type="tel"
                        inputMode="numeric"
                        placeholder="01XXXXXXXXX"
                        aria-invalid={!!errors.phone}
                        {...register("phone")}
                    />
                    <FieldError message={errors.phone?.message} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="ca-email">
                        {t("ইমেইল", "Email")}{" "}
                        <span className="text-xs font-normal text-muted-foreground">{t("(ঐচ্ছিক)", "(optional)")}</span>
                    </Label>
                    <Input
                        id="ca-email"
                        type="email"
                        placeholder={t("দিলে অর্ডারের তথ্য ইমেইলে পাবেন", "Get your order details by email")}
                        aria-invalid={!!errors.email}
                        {...register("email")}
                    />
                    <FieldError message={errors.email?.message} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="ca-date">{t("যে তারিখে বিজ্ঞাপন প্রকাশ করতে চান", "Preferred publish date")}</Label>
                    <DateInput id="ca-date" aria-invalid={!!errors.publishDate} {...register("publishDate")} />
                    <FieldError message={errors.publishDate?.message} />
                </div>

                {/* বিজ্ঞাপনের শিরোনাম — Sample Ads থেকে */}
                <div className="grid gap-1.5">
                    <Label>{t("বিজ্ঞাপনের শিরোনাম", "Ad title")}</Label>
                    <Controller
                        control={control}
                        name="adTitle"
                        render={({ field }) => (
                            <Select
                                items={adTitles}
                                value={field.value || null}
                                disabled={loadingPapers}
                                onValueChange={(v) => field.onChange((v as string) ?? "")}
                            >
                                <SelectTrigger className="w-full" aria-invalid={!!errors.adTitle}>
                                    <SelectValue
                                        placeholder={
                                            loadingPapers
                                                ? t("শিরোনাম লোড হচ্ছে...", "Loading titles...")
                                                : adTitles.length === 0
                                                  ? t("কোনো শিরোনাম নেই", "No titles available")
                                                  : t("শিরোনাম বাছাই করুন", "Select a title")
                                        }
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {adTitles.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    />
                    <FieldError message={errors.adTitle?.message} />
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="ca-text">{t("শ্রেণীভুক্ত বিজ্ঞাপনটি লিখুন", "Write your classified ad")}</Label>
                    <Textarea
                        id="ca-text"
                        rows={7}
                        placeholder={t("শব্দ সংখ্যা সীমিত", "Word count is limited")}
                        aria-invalid={!!errors.adText || isOverLimit}
                        {...register("adText")}
                    />
                    <p className={`text-xs ${isOverLimit ? "text-destructive" : "text-muted-foreground"}`}>
                        {t("মোট শব্দ সংখ্যা:", "Total words:")} {num(words)} {t("শব্দ", "")} |{" "}
                        {t("অবশিষ্ট শব্দ:", "Words left:")} {num(Math.max(remaining, 0))}
                        {isOverLimit && t(` (${num(-remaining)} শব্দ বেশি)`, ` (${num(-remaining)} words over)`)}
                    </p>
                    <FieldError message={errors.adText?.message} />
                </div>

                {/* পত্রিকার নিয়ম — admin panel-এর সংখ্যা থেকে নিজে তৈরি */}
                {newspaper && (
                    <div className="rounded-md bg-brand p-3 text-sm leading-relaxed text-brand-foreground">
                        {t(
                            "শ্রেণীভুক্ত বিজ্ঞাপনে কোনো দর্শনীয় শিরোনাম দেওয়া হয় না। এ জাতীয় বিজ্ঞাপনের মূল্য প্রথম",
                            "Classified ads have no display headline. The price for the first",
                        )}{" "}
                        <b className="rounded bg-brand-foreground/20 px-1">{num(newspaper.baseWords)}</b>{" "}
                        {t("শব্দের জন্য মোট", "words is")}{" "}
                        <b className="rounded bg-brand-foreground/20 px-1">{num(newspaper.basePrice)}</b>{" "}
                        {t("টাকা এবং পরবর্তী প্রতি শব্দের জন্য", "Tk in total, and each additional word costs")}{" "}
                        <b className="rounded bg-brand-foreground/20 px-1">{num(newspaper.extraWordPrice)}</b>{" "}
                        {t("টাকা।", "Tk.")}
                        {newspaper.vatPercent ? (
                            <>
                                {" "}
                                {t("বিজ্ঞাপন মূল্যের সাথে অতিরিক্ত", "An additional")}{" "}
                                <b className="rounded bg-brand-foreground/20 px-1">{num(newspaper.vatPercent)}%</b>{" "}
                                {t("ভ্যাট সংযোজিত হবে।", "VAT will be added to the price.")}
                            </>
                        ) : null}{" "}
                        {t("শ্রেণীভুক্ত বিজ্ঞাপন সর্বোচ্চ", "A classified ad can have at most")}{" "}
                        <b className="rounded bg-brand-foreground/20 px-1">{num(newspaper.maxWords)}</b>{" "}
                        {t("শব্দের মধ্যে হতে হবে।", "words.")}
                    </div>
                )}

                <div className="grid gap-1.5">
                    <Label htmlFor="ca-price">{t("বিজ্ঞাপনের মূল্য", "Ad price")}</Label>
                    <Input
                        id="ca-price"
                        readOnly
                        className="bg-muted"
                        value={price && price.total > 0 && !isOverLimit ? `${num(price.total)} ${t("টাকা", "Tk")}` : ""}
                    />
                    {price && price.total > 0 && !isOverLimit && price.vat > 0 && (
                        <p className="text-xs text-muted-foreground">
                            {t("মূল্য", "Price")} {num(price.subtotal)} + {t("ভ্যাট", "VAT")} {num(price.vat)} ={" "}
                            {t("মোট", "Total")} {num(price.total)} {t("টাকা", "Tk")}
                        </p>
                    )}
                </div>

                {/* সংযুক্ত ফাইল — pdf / ছবি / Word */}
                <div className="grid gap-1.5">
                    <Label htmlFor="ca-file">
                        {t("আপনার ফাইল সিলেক্ট করুন", "Attach a file")}{" "}
                        <span className="text-xs font-normal text-muted-foreground">{t("(ঐচ্ছিক)", "(optional)")}</span>
                    </Label>
                    <Controller
                        control={control}
                        name="file"
                        render={({ field }) => (
                            <Input
                                key={fileInputKey}
                                id="ca-file"
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx"
                                aria-invalid={!!errors.file}
                                onBlur={field.onBlur}
                                onChange={(e) => {
                                    field.onChange(e.target.files?.[0] ?? null);
                                    void trigger("file");
                                }}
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

                {/* TODO: এখানে reCAPTCHA বসবে */}

                <Button
                    type="submit"
                    disabled={isSubmitting || loadingPapers}
                    className="w-fit bg-brand text-brand-foreground hover:bg-brand-hover"
                >
                    {isSubmitting && <Loader2 className="animate-spin" />}
                    {isSubmitting ? t("জমা হচ্ছে...", "Submitting...") : t("সাবমিট করুন", "Submit")}
                </Button>
            </form>

            {/* জমা সফল → অর্ডার নম্বর, status link আর বিকাশ পেমেন্ট */}
            <OrderSuccessDialog order={createdOrder} onOpenChange={(o) => !o && setCreatedOrder(null)} />
        </section>
    );
};

export default ClassifiedAdForm;
