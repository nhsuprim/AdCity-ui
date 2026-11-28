"use client";

import { useEffect, useState } from "react";
import { FileText, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PageHeader from "@/components/shared/PageHeader";
import PermissionGate from "@/components/shared/PermissionGate";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import SampleAdCard from "@/components/admin/sample-ad/SampleAdCard";
import SampleAdFormDialog from "@/components/admin/sample-ad/SampleAdFormDialog";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useDebounce } from "@/hooks/useDebounce";
import { useCan } from "@/store/auth-store";
import { useLang } from "@/lib/i18n";
import type { SampleAd } from "@/types";

const STATUS_FILTER = [
    { value: "ALL", label: "All status" },
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Hidden" },
];

const SampleAdsAdminPage = () => {
    const can = useCan();
    const { t } = useLang();
    const LANGUAGE_FILTER = [
        { value: "ALL", label: t("সব ভাষা", "All languages") },
        { value: "BN", label: t("বাংলা", "Bangla") },
        { value: "EN", label: "English" },
    ];
    const canView = can("SAMPLE_AD_VIEW");

    const [items, setItems] = useState<SampleAd[]>([]);
    const [search, setSearch] = useState("");
    const [language, setLanguage] = useState("ALL");
    const [status, setStatus] = useState("ALL");
    const debouncedSearch = useDebounce(search);

    // কোন filter-এর data লোড হয়েছে — filter বদলালে আপনা-আপনি loading
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const [reloadToken, setReloadToken] = useState(0);
    const queryKey = `${debouncedSearch}|${language}|${status}`;
    const loading = loadedKey !== queryKey;

    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<SampleAd | null>(null);
    const [toggling, setToggling] = useState<SampleAd | null>(null);
    const [deleting, setDeleting] = useState<SampleAd | null>(null);

    useEffect(() => {
        if (!canView) return;
        let ignore = false;

        api.get<SampleAd[]>("/sample-ads/admin/all", {
            query: {
                search: debouncedSearch,
                language: language === "ALL" ? undefined : language,
                status: status === "ALL" ? undefined : status,
            },
        })
            .then((res) => !ignore && setItems(res.data))
            .catch((error) => !ignore && showToast.error(error))
            .finally(() => !ignore && setLoadedKey(queryKey));

        return () => {
            ignore = true;
        };
    }, [queryKey, reloadToken, canView]);

    const refresh = () => setReloadToken((t) => t + 1);

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (ad: SampleAd) => {
        setEditing(ad);
        setFormOpen(true);
    };

    const handleToggle = async () => {
        if (!toggling) return;
        try {
            const res = await api.patch(`/sample-ads/${toggling.id}/status`, {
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
            const res = await api.delete(`/sample-ads/${deleting.id}`);
            showToast.success(res.message);
            refresh();
        } catch (error) {
            showToast.error(error);
            throw error;
        }
    };

    return (
        <PermissionGate permission="SAMPLE_AD_VIEW">
            <div className="grid gap-5">
                <PageHeader
                    title={t("নমুনা বিজ্ঞাপন", "Sample ads")}
                    description={t(
                        "প্রতিটা বিভাগ (বাড়ি ভাড়া, বিক্রয় ...) — শিরোনাম classified form-এর শিরোনামে আর নমুনাগুলো ডান দিকের list-এ দেখাবে।",
                        "Each category (To-let, For sale ...) — the title appears on the classified form and the samples in the list on the right.",
                    )}
                    action={
                        can("SAMPLE_AD_CREATE") && (
                            <Button onClick={openCreate} className="w-full sm:w-auto">
                                <Plus /> {t("নতুন যোগ করুন", "Add new")}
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
                            placeholder={t("Title বা লেখা দিয়ে খুঁজুন", "Search by title or text")}
                            className="pl-9"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:flex">
                        <Select
                            items={LANGUAGE_FILTER}
                            value={language}
                            onValueChange={(v) => setLanguage((v as string) ?? "ALL")}
                        >
                            <SelectTrigger className="sm:w-36">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {LANGUAGE_FILTER.map((l) => (
                                    <SelectItem key={l.value} value={l.value}>
                                        {l.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select
                            items={STATUS_FILTER}
                            value={status}
                            onValueChange={(v) => setStatus((v as string) ?? "ALL")}
                        >
                            <SelectTrigger className="sm:w-36">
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
                </div>

                {loading ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-64 rounded-xl" />
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <EmptyState
                        icon={FileText}
                        title={t("কোনো নমুনা বিজ্ঞাপন নেই", "No sample ads")}
                        description={
                            search || language !== "ALL" || status !== "ALL"
                                ? t("Filter বদলে দেখুন।", "Try changing the filters.")
                                : t(
                                      'প্রথম বিভাগটি যোগ করুন, যেমন "বাড়ি ভাড়া"।',
                                      'Add your first category, e.g. "To-let".',
                                  )
                        }
                    />
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((ad) => (
                            <SampleAdCard
                                key={ad.id}
                                sampleAd={ad}
                                onEdit={openEdit}
                                onToggleStatus={setToggling}
                                onDelete={setDeleting}
                            />
                        ))}
                    </div>
                )}
            </div>

            <SampleAdFormDialog open={formOpen} onOpenChange={setFormOpen} sampleAd={editing} onSaved={refresh} />

            <ConfirmDialog
                open={Boolean(toggling)}
                onOpenChange={(o) => !o && setToggling(null)}
                title={
                    toggling?.isActive
                        ? t("Site থেকে লুকাবেন?", "Hide from the site?")
                        : t("Site-এ দেখাবেন?", "Show on the site?")
                }
                description={
                    toggling?.isActive
                        ? t(
                              `"${toggling?.title}" আর site-এ দেখাবে না। পরে আবার চালু করা যাবে।`,
                              `"${toggling?.title}" will no longer appear on the site. You can turn it back on later.`,
                          )
                        : t(
                              `"${toggling?.title}" আবার site-এ দেখাবে।`,
                              `"${toggling?.title}" will appear on the site again.`,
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
                    `"${deleting?.title}" এবং এর ছবি স্থায়ীভাবে মুছে যাবে। শুধু লুকাতে চাইলে "Hide from site" ব্যবহার করুন।`,
                    `"${deleting?.title}" and its image will be deleted permanently. To only hide it, use "Hide from site".`,
                )}
                confirmText="Delete"
                onConfirm={handleDelete}
            />
        </PermissionGate>
    );
};

export default SampleAdsAdminPage;
