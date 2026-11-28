"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import PageHeader from "@/components/shared/PageHeader";
import PermissionGate from "@/components/shared/PermissionGate";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import AttachedFile from "@/components/admin/classified-order/AttachedFile";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useLang } from "@/lib/i18n";
import { formatBnDate, formatBnDateTime } from "@/lib/orderStatus";
import { useCan } from "@/store/auth-store";
import type { RecycleBinItem } from "@/types";

const DAY_MS = 24 * 60 * 60 * 1000;

const daysLeftOf = (purgeAt: string) =>
    Math.max(0, Math.ceil((new Date(purgeAt).getTime() - Date.now()) / DAY_MS));

// অর্ডারের মুছে ফেলা ফাইল — ৭ দিন পর নিজে থেকে স্থায়ীভাবে মুছে যায়
const page = () => {
    const { t, num, lang } = useLang();
    const can = useCan();
    const canView = can("CLASSIFIED_ORDER_VIEW");
    const canDelete = can("CLASSIFIED_ORDER_FILE_DELETE");

    const [items, setItems] = useState<RecycleBinItem[]>([]);
    const [days, setDays] = useState(8);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [purging, setPurging] = useState<RecycleBinItem | null>(null);

    useEffect(() => {
        if (!canView) return;
        let ignore = false;

        api.get<{ recycleBinDays: number; items: RecycleBinItem[] }>("/classified-orders/admin/recycle-bin")
            .then((res) => {
                if (ignore) return;
                setItems(Array.isArray(res.data?.items) ? res.data.items : []);
                if (res.data?.recycleBinDays) setDays(res.data.recycleBinDays);
            })
            .catch((error) => !ignore && showToast.error(error))
            .finally(() => !ignore && setLoading(false));

        return () => {
            ignore = true;
        };
    }, [canView]);

    const removeFromList = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

    const restore = async (item: RecycleBinItem) => {
        setBusyId(item.id);
        try {
            await api.post(`/classified-orders/admin/${item.id}/file/restore`);
            showToast.success(t("ফাইল ফেরত আনা হয়েছে", "File restored"));
            removeFromList(item.id);
        } catch (error) {
            showToast.error(error);
        } finally {
            setBusyId(null);
        }
    };

    const purgeNow = async () => {
        if (!purging) return;
        try {
            await api.delete(`/classified-orders/admin/${purging.id}/file/permanent`);
            showToast.success(t("ফাইল স্থায়ীভাবে মুছে ফেলা হয়েছে", "File deleted permanently"));
            removeFromList(purging.id);
        } catch (error) {
            showToast.error(error);
            throw error;
        }
    };

    const Actions = ({ item }: { item: RecycleBinItem }) =>
        canDelete ? (
            <div className="flex flex-wrap justify-end gap-1.5">
                <Button variant="outline" size="sm" onClick={() => restore(item)} disabled={busyId === item.id}>
                    {busyId === item.id ? <Loader2 className="animate-spin" /> : <RotateCcw />}
                    {t("ফেরত আনুন", "Restore")}
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPurging(item)}
                    className="text-destructive hover:text-destructive"
                >
                    <Trash2 /> {t("এখনই মুছুন", "Delete now")}
                </Button>
            </div>
        ) : null;

    return (
        <PermissionGate permission="CLASSIFIED_ORDER_VIEW">
            <div className="grid gap-5">
                <PageHeader
                    title="Recycle Bin"
                    description={t(
                        `অর্ডার থেকে মুছে ফেলা ফাইল — মোছার তারিখ থেকে ${num(days)} দিনের মধ্যে ফেরত আনা যায়, সেই তারিখ এলে নিজে থেকে স্থায়ীভাবে মুছে যায়। অর্ডারের বাকি তথ্য থাকে।`,
                        `Files deleted from orders — restore them within ${days} days of deleting; on that date they are deleted permanently by themselves. The rest of each order stays.`,
                    )}
                />

                {loading ? (
                    <div className="grid gap-2">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full" />
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <EmptyState
                        icon={Trash2}
                        title={t("Recycle Bin খালি", "The Recycle Bin is empty")}
                        description={t(
                            "অর্ডারের পাতায় \"ফাইল মুছুন\" চাপলে ফাইল এখানে আসে।",
                            "Files appear here when you press \"Delete file\" on an order.",
                        )}
                    />
                ) : (
                    <>
                        {/* Desktop: table */}
                        <div className="hidden overflow-x-auto rounded-lg border md:block">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                                    <tr>
                                        <th className="px-3 py-2.5 font-medium">{t("ফাইল", "File")}</th>
                                        <th className="px-3 py-2.5 font-medium">{t("অর্ডার", "Order")}</th>
                                        <th className="px-3 py-2.5 font-medium">{t("মুছেছেন", "Deleted")}</th>
                                        <th className="px-3 py-2.5 font-medium">{t("স্থায়ীভাবে মুছবে", "Deletes on")}</th>
                                        <th className="px-3 py-2.5" />
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {items.map((item) => {
                                        const left = daysLeftOf(item.filePurgeAt);
                                        return (
                                            <tr key={item.id}>
                                                <td className="px-3 py-2.5">
                                                    <AttachedFile orderId={item.id} fileName={item.fileName} />
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <Link
                                                        href={`/admin/classified-orders/${item.id}`}
                                                        className="font-mono font-semibold hover:underline"
                                                    >
                                                        {item.orderNumber}
                                                    </Link>
                                                    <p className="text-xs text-muted-foreground">
                                                        {item.name || "—"} · {item.phone}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <p>{formatBnDateTime(item.fileDeletedAt, lang)}</p>
                                                    {item.fileDeletedByName && (
                                                        <p className="text-xs text-muted-foreground">
                                                            {item.fileDeletedByName}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <p>{formatBnDate(item.filePurgeAt, lang)}</p>
                                                    <p
                                                        className={`text-xs ${left <= 1 ? "font-semibold text-destructive" : "text-muted-foreground"}`}
                                                    >
                                                        {t(`${num(left)} দিন বাকি`, `${left} day(s) left`)}
                                                    </p>
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <Actions item={item} />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile: card */}
                        <div className="grid gap-2 md:hidden">
                            {items.map((item) => {
                                const left = daysLeftOf(item.filePurgeAt);
                                return (
                                    <div key={item.id} className="grid gap-2 rounded-lg border bg-card p-3">
                                        <div className="flex items-start justify-between gap-2">
                                            <Link
                                                href={`/admin/classified-orders/${item.id}`}
                                                className="font-mono font-semibold hover:underline"
                                            >
                                                {item.orderNumber}
                                            </Link>
                                            <span
                                                className={`text-xs ${left <= 1 ? "font-semibold text-destructive" : "text-muted-foreground"}`}
                                            >
                                                {t(`${num(left)} দিন বাকি`, `${left} day(s) left`)}
                                            </span>
                                        </div>
                                        <AttachedFile orderId={item.id} fileName={item.fileName} />
                                        <p className="text-xs text-muted-foreground">
                                            {t("মুছেছেন:", "Deleted:")} {formatBnDateTime(item.fileDeletedAt, lang)}
                                            {item.fileDeletedByName && ` · ${item.fileDeletedByName}`}
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {t("স্থায়ীভাবে মুছবে:", "Deletes on:")} {formatBnDate(item.filePurgeAt, lang)}
                                        </p>
                                        <Actions item={item} />
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}

                <ConfirmDialog
                    open={Boolean(purging)}
                    onOpenChange={(o) => !o && setPurging(null)}
                    title={t("স্থায়ীভাবে মুছবেন?", "Delete permanently?")}
                    description={t(
                        `"${purging?.fileName ?? ""}" আর কখনো ফেরত আনা যাবে না। অর্ডারের বাকি তথ্য থাকবে।`,
                        `"${purging?.fileName ?? ""}" can never be restored. The rest of the order stays.`,
                    )}
                    confirmText={t("হ্যাঁ, স্থায়ীভাবে মুছুন", "Yes, delete permanently")}
                    onConfirm={purgeNow}
                />
            </div>
        </PermissionGate>
    );
};

export default page;
