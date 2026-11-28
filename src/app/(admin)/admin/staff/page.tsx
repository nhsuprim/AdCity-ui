"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PageHeader from "@/components/shared/PageHeader";
import PermissionGate from "@/components/shared/PermissionGate";
import EmptyState from "@/components/shared/EmptyState";
import Pagination from "@/components/shared/Pagination";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import StaffCard from "@/components/admin/staff/StaffCard";
import StaffFormDialog from "@/components/admin/staff/StaffFormDialog";
import ResetPasswordDialog from "@/components/admin/staff/ResetPasswordDialog";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useDebounce } from "@/hooks/useDebounce";
import { useCan } from "@/store/auth-store";
import type { ApiMeta, Staff } from "@/types";

const STATUS_ITEMS = [
    { value: "ALL", label: "All status" },
    { value: "ACTIVE", label: "Active" },
    { value: "BLOCKED", label: "Blocked" },
];

const StaffPage = () => {
    const can = useCan();

    const [staff, setStaff] = useState<Staff[]>([]);
    const [meta, setMeta] = useState<ApiMeta>();
    // কোন query-র data লোড হয়েছে — query বদলালে আপনা-আপনি loading দেখায়
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    // create/edit/delete-এর পর চুপচাপ আবার আনতে
    const [reloadToken, setReloadToken] = useState(0);

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("ALL");
    const [page, setPage] = useState(1);
    const debouncedSearch = useDebounce(search);

    // dialog state
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Staff | null>(null);
    const [resetting, setResetting] = useState<Staff | null>(null);
    const [toggling, setToggling] = useState<Staff | null>(null);
    const [deleting, setDeleting] = useState<Staff | null>(null);

    const queryKey = `${debouncedSearch}|${status}|${page}`;
    const loading = loadedKey !== queryKey;
    const canView = can("STAFF_VIEW");

    useEffect(() => {
        if (!canView) return;
        let ignore = false;

        api.get<Staff[]>("/users", {
            query: {
                search: debouncedSearch,
                status: status === "ALL" ? undefined : status,
                page,
                limit: 12,
            },
        })
            .then((res) => {
                if (ignore) return;
                setStaff(res.data);
                setMeta(res.meta);
            })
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

    const openEdit = (s: Staff) => {
        setEditing(s);
        setFormOpen(true);
    };

    const handleToggleStatus = async () => {
        if (!toggling) return;
        try {
            const next = toggling.status === "BLOCKED" ? "ACTIVE" : "BLOCKED";
            const res = await api.patch(`/users/${toggling.id}/status`, { status: next });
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
            const res = await api.delete(`/users/${deleting.id}`);
            showToast.success(res.message);
            refresh();
        } catch (error) {
            showToast.error(error);
            throw error;
        }
    };

    return (
        <PermissionGate permission="STAFF_VIEW">
            <div className="grid gap-5">
                <PageHeader
                    title="Staff"
                    description="Create staff accounts and assign roles."
                    action={
                        can("STAFF_CREATE") && (
                            <Button onClick={openCreate} className="w-full sm:w-auto">
                                <Plus /> Add staff
                            </Button>
                        )
                    }
                />

                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search by name, email or phone"
                            className="pl-9"
                        />
                    </div>
                    <Select
                        items={STATUS_ITEMS}
                        value={status}
                        onValueChange={(v) => {
                            setStatus((v as string) ?? "ALL");
                            setPage(1);
                        }}
                    >
                        <SelectTrigger className="sm:w-40">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {STATUS_ITEMS.map((s) => (
                                <SelectItem key={s.value} value={s.value}>
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {loading ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-44 rounded-xl" />
                        ))}
                    </div>
                ) : staff.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title="No staff found"
                        description={
                            search || status !== "ALL"
                                ? "Try changing the search or filter."
                                : "Add your first staff member to get started."
                        }
                    />
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {staff.map((s) => (
                            <StaffCard
                                key={s.id}
                                staff={s}
                                onEdit={openEdit}
                                onResetPassword={setResetting}
                                onToggleStatus={setToggling}
                                onDelete={setDeleting}
                            />
                        ))}
                    </div>
                )}

                <Pagination meta={meta} onPageChange={setPage} />
            </div>

            <StaffFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                staff={editing}
                onSaved={refresh}
            />

            <ResetPasswordDialog staff={resetting} onOpenChange={(o) => !o && setResetting(null)} />

            <ConfirmDialog
                open={Boolean(toggling)}
                onOpenChange={(o) => !o && setToggling(null)}
                title={toggling?.status === "BLOCKED" ? "Activate staff?" : "Block staff?"}
                description={
                    toggling?.status === "BLOCKED"
                        ? `${toggling?.name} will be able to log in again.`
                        : `${toggling?.name} will be logged out immediately and won't be able to log in.`
                }
                confirmText={toggling?.status === "BLOCKED" ? "Activate" : "Block"}
                variant={toggling?.status === "BLOCKED" ? "default" : "destructive"}
                onConfirm={handleToggleStatus}
            />

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(o) => !o && setDeleting(null)}
                title="Delete staff?"
                description={`${deleting?.name} (${deleting?.email}) will be permanently deleted. This cannot be undone.`}
                confirmText="Delete"
                onConfirm={handleDelete}
            />
        </PermissionGate>
    );
};

export default StaffPage;
