"use client";

import { useEffect, useState } from "react";
import { Newspaper as NewspaperIcon, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PageHeader from "@/components/shared/PageHeader";
import PermissionGate from "@/components/shared/PermissionGate";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import NewspaperCard from "@/components/admin/newspaper/NewspaperCard";
import NewspaperFormDialog from "@/components/admin/newspaper/NewspaperFormDialog";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useDebounce } from "@/hooks/useDebounce";
import { useCan } from "@/store/auth-store";
import { useLang } from "@/lib/i18n";
import type { Newspaper } from "@/types";

const STATUS_FILTER = [
    { value: "ALL", label: "All status" },
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Hidden" },
];

const page = () => {
    const can = useCan();
    const { t } = useLang();
    const canView = can("NEWSPAPER_VIEW");

    const [items, setItems] = useState<Newspaper[]>([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("ALL");
    const debouncedSearch = useDebounce(search);

    // কোন filter-এর data লোড হয়েছে — filter বদলালে আপনা-আপনি loading
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const [reloadToken, setReloadToken] = useState(0);
    const queryKey = `${debouncedSearch}|${status}`;
    const loading = loadedKey !== queryKey;

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Newspaper | null>(null);
    const [toggling, setToggling] = useState<Newspaper | null>(null);
    const [deleting, setDeleting] = useState<Newspaper | null>(null);

    useEffect(() => {
        if (!canView) return;
        let ignore = false;

        api.get<Newspaper[]>("/newspapers/admin/all", {
            query: {
                search: debouncedSearch,
                status: status === "ALL" ? undefined : status,
            },
        })
            .then((res) => !ignore && setItems(res.data))
            .catch((error) => !ignore && showToast.error(error))
            .finally(() => !ignore && setLoadedKey(queryKey));

        return () => {
            ignore = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [queryKey, reloadToken, canView]);

    const refresh = () => setReloadToken((t) => t + 1);

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (n: Newspaper) => {
        setEditing(n);
        setFormOpen(true);
    };

    const handleToggle = async () => {
        if (!toggling) return;
        try {
            const res = await api.patch(`/newspapers/${toggling.id}/status`, {
                isActive: !toggling.isActive,
            });
            showToast.success(res.message);
            refresh();
        } catch (error) {
            showToast.error(error);
            throw error;
        }
    };

    const handleDelete = async () => {
        if (!deleting) return;
        try {
            const res = await api.delete(`/newspapers/${deleting.id}`);
            showToast.success(res.message);
            refresh();
        } catch (error) {
            showToast.error(error);
            throw error;
        }
    };

    return (
        <PermissionGate permission="NEWSPAPER_VIEW">
            <div className="grid gap-5">
                <PageHeader
                    title={t("পত্রিকা", "Newspapers")}
                    description={t(
                        "প্রতিটা পত্রিকার শব্দ সীমা, দাম আর ভ্যাট — classified form এখান থেকে হিসাব করে।",
                        "Word limits, prices and VAT for each newspaper — the classified form calculates from these.",
                    )}
                    action={
                        can("NEWSPAPER_CREATE") && (
                            <Button onClick={openCreate} className="w-full sm:w-auto">
                                <Plus /> {t("নতুন পত্রিকা", "New newspaper")}
                            </Button>
                        )
                    }
                />

                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t("পত্রিকার নাম দিয়ে খুঁজুন", "Search by newspaper name")}
                            className="pl-9"
                        />
                    </div>
                    <Select
                        items={STATUS_FILTER}
                        value={status}
                        onValueChange={(v) => setStatus((v as string) ?? "ALL")}
                    >
                        <SelectTrigger className="sm:w-40">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {STATUS_FILTER.map((s) => (
                                <SelectItem key={s.value} value={s.value}>
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {loading ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <Skeleton key={i} className="h-48 rounded-xl" />
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <EmptyState
                        icon={NewspaperIcon}
                        title={t("কোনো পত্রিকা নেই", "No newspapers")}
                        description={
                            search || status !== "ALL"
                                ? t("Filter বদলে দেখুন।", "Try changing the filters.")
                                : t("প্রথম পত্রিকাটি যোগ করুন।", "Add your first newspaper.")
                        }
                    />
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((n) => (
                            <NewspaperCard
                                key={n.id}
                                newspaper={n}
                                onEdit={openEdit}
                                onToggleStatus={setToggling}
                                onDelete={setDeleting}
                            />
                        ))}
                    </div>
                )}
            </div>

            <NewspaperFormDialog open={formOpen} onOpenChange={setFormOpen} newspaper={editing} onSaved={refresh} />

            <ConfirmDialog
                open={Boolean(toggling)}
                onOpenChange={(o) => !o && setToggling(null)}
                title={
                    toggling?.isActive
                        ? t("Form থেকে লুকাবেন?", "Hide from the form?")
                        : t("Form-এ দেখাবেন?", "Show on the form?")
                }
                description={
                    toggling?.isActive
                        ? t(
                              `"${toggling?.name}" আর বিজ্ঞাপনের form-এ দেখাবে না। পরে আবার চালু করা যাবে।`,
                              `"${toggling?.name}" will no longer appear on the ad form. You can turn it back on later.`,
                          )
                        : t(
                              `"${toggling?.name}" আবার form-এ দেখাবে।`,
                              `"${toggling?.name}" will appear on the form again.`,
                          )
                }
                confirmText={toggling?.isActive ? t("লুকান", "Hide") : t("দেখান", "Show")}
                variant={toggling?.isActive ? "destructive" : "default"}
                onConfirm={handleToggle}
            />

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(o) => !o && setDeleting(null)}
                title={t("Delete করবেন?", "Delete?")}
                description={t(
                    `"${deleting?.name}" স্থায়ীভাবে মুছে যাবে। শুধু form থেকে সরাতে চাইলে "Hide from form" ব্যবহার করুন।`,
                    `"${deleting?.name}" will be deleted permanently. To only remove it from the form, use "Hide from form".`,
                )}
                confirmText="Delete"
                onConfirm={handleDelete}
            />
        </PermissionGate>
    );
};

export default page;
