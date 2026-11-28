"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Loader2, Mail, Phone, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PermissionGate from "@/components/shared/PermissionGate";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import { OrderStatusBadge, PaymentBadge } from "@/components/classified/StatusBadge";
import AttachedFile from "./AttachedFile";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useLang } from "@/lib/i18n";
import {
    formatBnDate,
    formatBnDateTime,
    getOrderStatusItems,
    getPaymentStatusItems,
    paymentLabel,
    statusLabel,
} from "@/lib/orderStatus";
import { useCan } from "@/store/auth-store";
import type { ClassifiedOrder } from "@/types";

// ---------------- Manage form (react-hook-form) ----------------

const makeManageSchema = (t: (mix: string, en: string) => string) =>
    z.object({
        status: z.enum(["NEW", "CONFIRMED", "PUBLISHED", "CANCELLED"]),
        paymentStatus: z.enum(["UNPAID", "PAID"]),
        adminNote: z.string().max(2000, t("নোট অনেক লম্বা", "Note is too long")),
    });

type ManageValues = z.infer<ReturnType<typeof makeManageSchema>>;

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="grid grid-cols-[110px_1fr] sm:grid-cols-[140px_1fr] xl:grid-cols-[110px_1fr] gap-3 py-2 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="min-w-0 font-medium break-words">{children}</span>
    </div>
);

const ManageCard = ({ order, onSaved }: { order: ClassifiedOrder; onSaved: (o: ClassifiedOrder) => void }) => {
    const [pending, setPending] = useState<ManageValues | null>(null);
    const { t, lang } = useLang();
    const manageSchema = useMemo(() => makeManageSchema(t), [t]);
    const statusItems = getOrderStatusItems(lang);
    const paymentItems = getPaymentStatusItems(lang);

    const {
        control,
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<ManageValues>({
        resolver: zodResolver(manageSchema),
        defaultValues: {
            status: order.status,
            paymentStatus: order.paymentStatus,
            adminNote: order.adminNote ?? "",
        },
    });

    const save = async (values: ManageValues) => {
        try {
            const res = await api.patch<ClassifiedOrder>(`/classified-orders/admin/${order.id}`, {
                status: values.status,
                paymentStatus: values.paymentStatus,
                adminNote: values.adminNote.trim() || null,
            });
            showToast.success(res.message);
            onSaved(res.data);
            reset({
                status: res.data.status,
                paymentStatus: res.data.paymentStatus,
                adminNote: res.data.adminNote ?? "",
            });
        } catch (error) {
            showToast.error(error);
            throw error;
        }
    };

    // অবস্থা বা পেমেন্ট বদলালে আগে নিশ্চিতকরণ; শুধু নোট হলে সরাসরি
    const onSubmit = (values: ManageValues) => {
        const statusChanged = values.status !== order.status || values.paymentStatus !== order.paymentStatus;
        if (statusChanged) setPending(values);
        else void save(values).catch(() => undefined);
    };

    const changes: string[] = [];
    if (pending && pending.status !== order.status) {
        changes.push(
            `${t("অবস্থা", "Status")}: ${statusLabel(order.status, lang)} → ${statusLabel(pending.status, lang)}`,
        );
    }
    if (pending && pending.paymentStatus !== order.paymentStatus) {
        changes.push(
            `${t("পেমেন্ট", "Payment")}: ${paymentLabel(order.paymentStatus, lang)} → ${paymentLabel(
                pending.paymentStatus,
                lang,
            )}`,
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t("অর্ডার পরিচালনা", "Manage order")}</CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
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
                                    <SelectTrigger className="w-full">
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
                                    <SelectTrigger className="w-full">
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
                        {order.bkashTrxId && order.paymentStatus === "UNPAID" && (
                            <p className="text-xs text-amber-700">
                                {t("গ্রাহক TrxID", "Customer submitted TrxID")}{" "}
                                <b className="font-mono">{order.bkashTrxId}</b>{" "}
                                {t(
                                    'দিয়েছে — বিকাশ app-এ মিলিয়ে "পরিশোধিত" করুন।',
                                    '— check it in the bKash app, then mark it "Paid".',
                                )}
                            </p>
                        )}
                    </div>

                    <div className="grid gap-1.5">
                        <Label htmlFor="admin-note">Admin note</Label>
                        <Textarea
                            id="admin-note"
                            rows={4}
                            placeholder={t(
                                "শুধু admin দেখবে — যেমন: গ্রাহককে ফোন করা হয়েছে",
                                "Only admins see this — e.g. called the customer",
                            )}
                            aria-invalid={!!errors.adminNote}
                            {...register("adminNote")}
                        />
                        {errors.adminNote && <p className="text-xs text-destructive">{errors.adminNote.message}</p>}
                    </div>

                    <Button type="submit" disabled={!isDirty} className="w-full">
                        Save changes
                    </Button>
                </form>

                <ConfirmDialog
                    open={Boolean(pending)}
                    onOpenChange={(o) => !o && setPending(null)}
                    title={t("পরিবর্তন নিশ্চিত করবেন?", "Confirm these changes?")}
                    description={
                        <span className="grid gap-1">
                            {changes.map((c) => (
                                <span key={c}>{c}</span>
                            ))}
                        </span>
                    }
                    confirmText={t("হ্যাঁ, সংরক্ষণ করুন", "Yes, save")}
                    variant="default"
                    onConfirm={async () => {
                        if (pending) await save(pending);
                    }}
                />
            </CardContent>
        </Card>
    );
};

// ---------------- ফাইল: দেখা / Recycle Bin-এ পাঠানো / ফেরত ----------------

const DAY_MS = 24 * 60 * 60 * 1000;

const FileSection = ({ order, onChange }: { order: ClassifiedOrder; onChange: (o: ClassifiedOrder) => void }) => {
    const { t, num, lang } = useLang();
    const can = useCan();
    const canDelete = can("CLASSIFIED_ORDER_FILE_DELETE");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [restoring, setRestoring] = useState(false);

    // স্থায়ীভাবে মুছে গেছে — শুধু রেকর্ড
    if (order.filePurgedAt) {
        return (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Trash2 className="size-4" />
                {t(
                    `ফাইল "${order.fileName ?? ""}" স্থায়ীভাবে মুছে ফেলা হয়েছে (${formatBnDateTime(order.filePurgedAt, lang)})`,
                    `File "${order.fileName ?? ""}" was deleted permanently (${formatBnDateTime(order.filePurgedAt, lang)})`,
                )}
            </p>
        );
    }

    if (!order.fileUrl) return null;

    const moveToBin = async () => {
        try {
            const res = await api.delete<ClassifiedOrder>(`/classified-orders/admin/${order.id}/file`);
            showToast.success(t("ফাইল Recycle Bin-এ পাঠানো হয়েছে", "File moved to the Recycle Bin"));
            onChange(res.data);
        } catch (error) {
            showToast.error(error);
            throw error;
        }
    };

    const restore = async () => {
        setRestoring(true);
        try {
            const res = await api.post<ClassifiedOrder>(`/classified-orders/admin/${order.id}/file/restore`);
            showToast.success(t("ফাইল ফেরত আনা হয়েছে", "File restored"));
            onChange(res.data);
        } catch (error) {
            showToast.error(error);
        } finally {
            setRestoring(false);
        }
    };

    // Recycle Bin-এ আছে
    if (order.fileDeletedAt) {
        const daysLeft = order.filePurgeAt
            ? Math.max(0, Math.ceil((new Date(order.filePurgeAt).getTime() - Date.now()) / DAY_MS))
            : 0;

        return (
            <div className="grid gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
                <p className="flex items-start gap-1.5 text-amber-900">
                    <Trash2 className="mt-0.5 size-4 shrink-0" />
                    <span>
                        {t(
                            `ফাইলটি Recycle Bin-এ আছে — ${formatBnDate(order.filePurgeAt, lang)} (${num(daysLeft)} দিন পর) নিজে থেকে স্থায়ীভাবে মুছে যাবে।`,
                            `This file is in the Recycle Bin — it will be deleted permanently on ${formatBnDate(order.filePurgeAt, lang)} (in ${daysLeft} day(s)).`,
                        )}
                        {order.fileDeletedByName && (
                            <span className="text-amber-800/80">
                                {" "}
                                ({t("মুছেছেন", "deleted by")} {order.fileDeletedByName})
                            </span>
                        )}
                    </span>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                    <AttachedFile orderId={order.id} fileName={order.fileName} />
                    {canDelete && (
                        <Button type="button" variant="outline" size="sm" onClick={restore} disabled={restoring}>
                            {restoring ? <Loader2 className="animate-spin" /> : <RotateCcw />}
                            {t("ফেরত আনুন", "Restore")}
                        </Button>
                    )}
                    <Link href="/admin/recycle-bin" className="text-xs text-amber-900 underline underline-offset-2">
                        Recycle Bin
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-wrap items-center gap-2">
            <AttachedFile orderId={order.id} fileName={order.fileName} />
            {canDelete && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDelete(true)}
                    className="text-destructive hover:text-destructive"
                >
                    <Trash2 /> {t("ফাইল মুছুন", "Delete file")}
                </Button>
            )}
            <ConfirmDialog
                open={confirmDelete}
                onOpenChange={setConfirmDelete}
                title={t("ফাইলটি মুছবেন?", "Delete this file?")}
                description={t(
                    `"${order.fileName ?? ""}" Recycle Bin-এ যাবে — আজ থেকে ${num(order.recycleBinDays)} দিনের মধ্যে ফেরত আনা যাবে, তারপর নিজে থেকে স্থায়ীভাবে মুছে যাবে। অর্ডারের বাকি তথ্য থাকবে।`,
                    `"${order.fileName ?? ""}" will go to the Recycle Bin — you can restore it within ${order.recycleBinDays} days from today, after that it is deleted permanently. The rest of the order stays.`,
                )}
                confirmText={t("হ্যাঁ, মুছুন", "Yes, delete")}
                onConfirm={moveToBin}
            />
        </div>
    );
};

// ---------------- Order detail ----------------

const OrderDetail = () => {
    const { id } = useParams<{ id: string }>();
    const { t, num, lang } = useLang();
    const can = useCan();
    const canView = can("CLASSIFIED_ORDER_VIEW");
    const canUpdate = can("CLASSIFIED_ORDER_UPDATE");

    const [order, setOrder] = useState<ClassifiedOrder | null>(null);
    const [loadedId, setLoadedId] = useState<string | null>(null);
    const loading = loadedId !== id;

    useEffect(() => {
        if (!canView || !id) return;
        let ignore = false;

        api.get<ClassifiedOrder>(`/classified-orders/admin/${id}`)
            .then((res) => !ignore && setOrder(res.data))
            .catch((error) => {
                if (ignore) return;
                setOrder(null);
                showToast.error(error);
            })
            .finally(() => !ignore && setLoadedId(id));

        return () => {
            ignore = true;
        };
    }, [id, canView]);

    return (
        <PermissionGate permission="CLASSIFIED_ORDER_VIEW">
            <div className="grid gap-5">
                <Link
                    href="/admin/classified-orders"
                    className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" /> {t("সব অর্ডার", "All orders")}
                </Link>

                {loading ? (
                    <div className="grid gap-3">
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="h-64 w-full" />
                    </div>
                ) : !order ? (
                    <EmptyState
                        title={t("অর্ডার পাওয়া যায়নি", "Order not found")}
                        description={t(
                            "অর্ডারটি মুছে ফেলা হয়েছে বা link ভুল।",
                            "The order was deleted or the link is wrong.",
                        )}
                    />
                ) : (
                    <>
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <p className="text-xs text-muted-foreground">{t("অর্ডার নম্বর", "Order number")}</p>
                                <h1 className="font-mono text-2xl font-bold">{order.orderNumber}</h1>
                                <p className="text-xs text-muted-foreground">
                                    {t("জমা:", "Submitted:")} {formatBnDateTime(order.createdAt, lang)} ·{" "}
                                    {order.source === "ADMIN"
                                        ? `${t("Admin দিয়েছেন", "Added by admin")}${order.createdByName ? ` (${order.createdByName})` : ""}`
                                        : t("গ্রাহক website থেকে", "From the website (customer)")}
                                </p>
                            </div>
                            <div className="flex gap-1.5">
                                <OrderStatusBadge status={order.status} />
                                <PaymentBadge status={order.paymentStatus} trxId={order.bkashTrxId} />
                            </div>
                        </div>

                        <div className="grid gap-5 lg:grid-cols-[1fr_320px] lg:items-start">
                            <div className="grid gap-5">
                                {/* বিজ্ঞাপন */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle>{t("বিজ্ঞাপন", "Ad")}</CardTitle>
                                    </CardHeader>
                                    <CardContent className="grid gap-3">
                                        <div className="divide-y">
                                            <Row label={t("পত্রিকা", "Newspaper")}>{order.newspaperName}</Row>
                                            <Row label={t("শিরোনাম", "Title")}>{order.adTitle}</Row>
                                            <Row label={t("প্রকাশের তারিখ", "Publish date")}>
                                                {order.publishDate ? formatBnDate(order.publishDate, lang) : "—"}
                                            </Row>
                                            <Row label={t("শব্দ", "Words")}>{num(order.wordCount)}</Row>
                                        </div>
                                        <div className="rounded-lg bg-muted/60 p-3 text-justify text-sm leading-relaxed whitespace-pre-line">
                                            {order.adText}
                                        </div>
                                        <FileSection order={order} onChange={setOrder} />
                                    </CardContent>
                                </Card>

                                <div className="grid gap-5 xl:grid-cols-2">
                                    {/* গ্রাহক */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>{t("গ্রাহক", "Customer")}</CardTitle>
                                        </CardHeader>
                                        <CardContent className="divide-y">
                                            <Row label={t("নাম", "Name")}>{order.name || "—"}</Row>
                                            <Row label={t("প্রতিষ্ঠান", "Organization")}>{order.organization || "—"}</Row>
                                            <Row label={t("ফোন", "Phone")}>
                                                <a
                                                    href={`tel:${order.phone}`}
                                                    className="inline-flex items-center gap-1 hover:underline"
                                                >
                                                    <Phone className="size-3.5" /> {order.phone}
                                                </a>
                                            </Row>
                                            <Row label={t("ইমেইল", "Email")}>
                                                {order.email ? (
                                                    <a
                                                        href={`mailto:${order.email}`}
                                                        className="inline-flex items-center gap-1 hover:underline"
                                                    >
                                                        <Mail className="size-3.5" /> {order.email}
                                                    </a>
                                                ) : (
                                                    "—"
                                                )}
                                            </Row>
                                        </CardContent>
                                    </Card>

                                    {/* মূল্য ও পেমেন্ট */}
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>{t("মূল্য ও পেমেন্ট", "Price & payment")}</CardTitle>
                                        </CardHeader>
                                        <CardContent className="divide-y">
                                            <Row label={t("নিয়ম", "Rate")}>
                                                {t("প্রথম", "First")} {num(order.baseWords)} {t("শব্দ", "words")}{" "}
                                                {num(order.basePrice)}৳, {t("এরপর প্রতি শব্দ", "then per word")}{" "}
                                                {num(order.extraWordPrice)}৳
                                            </Row>
                                            <Row label={t("মূল্য", "Price")}>
                                                {num(order.subtotal)} {t("টাকা", "Tk")}
                                            </Row>
                                            <Row label={`${t("ভ্যাট", "VAT")} (${num(order.vatPercent ?? 0)}%)`}>
                                                {num(order.vatAmount)} {t("টাকা", "Tk")}
                                            </Row>
                                            <Row label={t("মোট", "Total")}>
                                                <span className="text-base">
                                                    {num(order.totalAmount)} {t("টাকা", "Tk")}
                                                </span>
                                                {order.isCustomPrice && (
                                                    <span className="ml-1.5 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] text-violet-700">
                                                        {t("কাস্টম মূল্য", "Custom price")}
                                                    </span>
                                                )}
                                            </Row>
                                            <Row label={t("বিকাশ TrxID", "bKash TrxID")}>
                                                <span className="font-mono">{order.bkashTrxId || "—"}</span>
                                            </Row>
                                            <Row label={t("TrxID জমা", "TrxID submitted")}>
                                                {formatBnDateTime(order.paymentSubmittedAt, lang)}
                                            </Row>
                                            <Row label={t("পরিশোধিত", "Paid at")}>
                                                {formatBnDateTime(order.paidAt, lang)}
                                            </Row>
                                        </CardContent>
                                    </Card>
                                </div>
                            </div>

                            {/* পরিচালনা */}
                            {canUpdate ? (
                                <ManageCard key={order.updatedAt} order={order} onSaved={setOrder} />
                            ) : (
                                order.adminNote && (
                                    <Card>
                                        <CardHeader>
                                            <CardTitle>Admin note</CardTitle>
                                        </CardHeader>
                                        <CardContent className="text-sm whitespace-pre-line">
                                            {order.adminNote}
                                        </CardContent>
                                    </Card>
                                )
                            )}
                        </div>
                    </>
                )}
            </div>
        </PermissionGate>
    );
};

export default OrderDetail;
