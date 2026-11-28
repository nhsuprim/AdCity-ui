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
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ImagePicker from "@/components/shared/ImagePicker";
import { api } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import type { SampleAd } from "@/types";

export const getLanguageItems = (t: (mix: string, en: string) => string) => [
    { value: "BN", label: t("বাংলা", "Bangla") },
    { value: "EN", label: "English" },
];

// description-এর প্রতি লাইন = একটা নমুনা
const countLines = (text: string) => text.split(/\r?\n/).filter((l) => l.trim()).length;

// ---------------- Validation (zod) ----------------

const makeSampleAdSchema = (t: (mix: string, en: string) => string) =>
    z.object({
        title: z
            .string()
            .trim()
            .min(2, t("শিরোনাম দিন (কমপক্ষে ২ অক্ষর)", "Enter a title (at least 2 characters)"))
            .max(120, t("শিরোনাম অনেক লম্বা", "Title is too long")),
        language: z.enum(["BN", "EN"], { message: t("ভাষা বাছাই করুন", "Select a language") }),
        description: z
            .string()
            .trim()
            .min(1, t("অন্তত একটা নমুনা লিখুন", "Write at least one sample"))
            .max(20000, t("লেখা অনেক লম্বা", "Text is too long")),
        slug: z.string().trim().max(80, t("slug অনেক লম্বা", "Slug is too long")),
        sortOrder: z
            .string()
            .trim()
            .refine((v) => v === "" || /^\d+$/.test(v), t("পূর্ণ সংখ্যা দিন", "Enter a whole number")),
        isActive: z.boolean(),
    });

type SampleAdFormValues = z.infer<ReturnType<typeof makeSampleAdSchema>>;

const toFormValues = (a?: SampleAd | null): SampleAdFormValues => ({
    title: a?.title ?? "",
    language: a?.language ?? "BN",
    description: a?.description ?? "",
    slug: a?.slug ?? "",
    sortOrder: a ? String(a.sortOrder) : "0",
    isActive: a?.isActive ?? true,
});

const FieldError = ({ message }: { message?: string }) =>
    message ? <p className="text-xs text-destructive">{message}</p> : null;

// ---------------- Form ----------------

interface FormProps {
    sampleAd?: SampleAd | null;
    onClose: () => void;
    onSaved: () => void;
    setLocked: (v: boolean) => void;
}

// Dialog খুললে প্রতিবার নতুন করে mount হয় — defaultValues সরাসরি props থেকে
const SampleAdForm = ({ sampleAd, onClose, onSaved, setLocked }: FormProps) => {
    const isEdit = Boolean(sampleAd);
    const { t, num } = useLang();
    const sampleAdSchema = useMemo(() => makeSampleAdSchema(t), [t]);
    const languageItems = getLanguageItems(t);

    // ছবি react-hook-form-এর বাইরে (File object)
    const [file, setFile] = useState<File | null>(null);
    const [removeImage, setRemoveImage] = useState(false);
    const existingUrl = removeImage ? null : sampleAd?.image;

    const {
        register,
        control,
        handleSubmit,
        setError,
        formState: { errors, isSubmitting },
    } = useForm<SampleAdFormValues>({
        resolver: zodResolver(sampleAdSchema),
        defaultValues: toFormValues(sampleAd),
        mode: "onTouched",
    });

    const description = useWatch({ control, name: "description" });
    const lineCount = countLines(description ?? "");

    const onSubmit = async (values: SampleAdFormValues) => {
        const payload: Record<string, unknown> = {
            title: values.title,
            description: values.description,
            language: values.language,
            sortOrder: values.sortOrder === "" ? 0 : Number(values.sortOrder),
            isActive: values.isActive,
        };
        if (values.slug) payload.slug = values.slug;
        if (isEdit && removeImage && !file) payload.removeImage = true;

        // multipart: data = JSON, image = file (backend-এর নিয়ম)
        const formData = new FormData();
        formData.append("data", JSON.stringify(payload));
        if (file) formData.append("image", file);

        setLocked(true);
        try {
            const res =
                isEdit && sampleAd
                    ? await api.patch(`/sample-ads/${sampleAd.id}`, formData)
                    : await api.post("/sample-ads", formData);

            toast.success(res.message);
            onClose();
            onSaved();
        } catch (error) {
            const message = (error as Error).message || t("সংরক্ষণ করা যায়নি", "Could not save");
            if (message.toLowerCase().includes("slug")) setError("slug", { message });
            toast.error(message);
        } finally {
            setLocked(false);
        }
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>
                    {isEdit ? t("নমুনা বিজ্ঞাপন এডিট", "Edit sample ad") : t("নতুন নমুনা বিজ্ঞাপন", "New sample ad")}
                </DialogTitle>
                <DialogDescription>
                    {t(
                        'শিরোনাম হবে বিভাগের নাম (যেমন "বাড়ি ভাড়া") — এটাই classified form-এর শিরোনামে দেখাবে। লেখায় প্রতি লাইনে একটা নমুনা।',
                        'The title is the category name (e.g. "To-let") — it appears as a title on the classified form. Write one sample per line.',
                    )}
                </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
                <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                    <div className="grid content-start gap-1.5">
                        <Label htmlFor="sa-title">
                            {t("শিরোনাম", "Title")} <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="sa-title"
                            placeholder={t("যেমন: বাড়ি ভাড়া", "e.g. To-let")}
                            aria-invalid={!!errors.title}
                            {...register("title")}
                        />
                        <FieldError message={errors.title?.message} />
                    </div>

                    <div className="grid content-start gap-1.5">
                        <Label>{t("ভাষা", "Language")}</Label>
                        <Controller
                            control={control}
                            name="language"
                            render={({ field }) => (
                                <Select
                                    items={languageItems}
                                    value={field.value}
                                    onValueChange={(v) => field.onChange((v as string) ?? "BN")}
                                >
                                    <SelectTrigger className="w-full" aria-invalid={!!errors.language}>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {languageItems.map((l) => (
                                            <SelectItem key={l.value} value={l.value}>
                                                {l.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                        <FieldError message={errors.language?.message} />
                    </div>
                </div>

                <div className="grid gap-1.5">
                    <Label htmlFor="sa-description">
                        {t("নমুনাগুলো", "Samples")} <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                        id="sa-description"
                        rows={10}
                        placeholder={
                            t(
                                "মিরপুর ১০-এ ২ রুমের ফ্ল্যাট ভাড়া হবে। যোগাযোগ: ০১৭xxxxxxxx\nধানমন্ডিতে ৩ বেড ফ্ল্যাট ভাড়া। যোগাযোগ: ০১৮xxxxxxxx",
                                "2-room flat for rent in Mirpur 10. Contact: 017xxxxxxxx\n3-bed flat for rent in Dhanmondi. Contact: 018xxxxxxxx",
                            )
                        }
                        aria-invalid={!!errors.description}
                        {...register("description")}
                    />
                    {errors.description ? (
                        <FieldError message={errors.description.message} />
                    ) : (
                        <p className="text-xs text-muted-foreground">
                            {t(
                                "প্রতিটা নমুনা আলাদা লাইনে লিখুন — site-এ নম্বর দিয়ে দেখাবে।",
                                "Write each sample on its own line — the site numbers them.",
                            )}{" "}
                            <b className="text-foreground">{t(`${num(lineCount)}টি নমুনা`, `${lineCount} samples`)}</b>
                        </p>
                    )}
                </div>

                <div className="grid gap-1.5">
                    <Label>{t("ছবি (ঐচ্ছিক)", "Image (optional)")}</Label>
                    <ImagePicker
                        file={file}
                        onFileChange={setFile}
                        existingUrl={existingUrl}
                        onRemoveExisting={() => setRemoveImage(true)}
                    />
                </div>

                <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
                    <div className="grid content-start gap-1.5">
                        <Label htmlFor="sa-slug">{t("URL slug (ঐচ্ছিক)", "URL slug (optional)")}</Label>
                        <Input
                            id="sa-slug"
                            placeholder={t("বাড়ি-ভাড়া", "to-let")}
                            aria-invalid={!!errors.slug}
                            {...register("slug")}
                        />
                        {errors.slug ? (
                            <FieldError message={errors.slug.message} />
                        ) : (
                            <p className="text-xs text-muted-foreground">
                                {isEdit
                                    ? t("দরকার না হলে বদলাবেন না।", "Don't change unless needed.")
                                    : t(
                                          "খালি রাখলে শিরোনাম থেকে নিজে তৈরি হবে।",
                                          "Leave empty to create it from the title.",
                                      )}
                            </p>
                        )}
                    </div>
                    <div className="grid content-start gap-1.5">
                        <Label htmlFor="sa-order">{t("ক্রম", "Order")}</Label>
                        <Input
                            id="sa-order"
                            type="number"
                            min={0}
                            aria-invalid={!!errors.sortOrder}
                            {...register("sortOrder")}
                        />
                        {errors.sortOrder ? (
                            <FieldError message={errors.sortOrder.message} />
                        ) : (
                            <p className="text-xs text-muted-foreground">{t("ছোট সংখ্যা আগে", "Smaller first")}</p>
                        )}
                    </div>
                </div>

                <Controller
                    control={control}
                    name="isActive"
                    render={({ field }) => (
                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox checked={field.value} onCheckedChange={(c) => field.onChange(c)} />
                            {t("Site-এ দেখাবে (Active)", "Show on site (Active)")}
                        </label>
                    )}
                />

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <Loader2 className="animate-spin" />}
                        {isEdit ? "Save changes" : "Publish"}
                    </Button>
                </DialogFooter>
            </form>
        </>
    );
};

// ---------------- Dialog ----------------

interface SampleAdFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    // দিলে edit, না দিলে নতুন
    sampleAd?: SampleAd | null;
    onSaved: () => void;
}

const SampleAdFormDialog = ({ open, onOpenChange, sampleAd, onSaved }: SampleAdFormDialogProps) => {
    // সংরক্ষণ চলাকালীন dialog বন্ধ হবে না
    const [locked, setLocked] = useState(false);

    return (
        <Dialog open={open} onOpenChange={(o) => !locked && onOpenChange(o)}>
            <DialogContent className="max-w-2xl">
                <SampleAdForm
                    key={sampleAd?.id ?? "new"}
                    sampleAd={sampleAd}
                    onClose={() => onOpenChange(false)}
                    onSaved={onSaved}
                    setLocked={setLocked}
                />
            </DialogContent>
        </Dialog>
    );
};

export default SampleAdFormDialog;
