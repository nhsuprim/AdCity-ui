"use client";

import { useEffect, useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import PageHeader from "@/components/shared/PageHeader";
import PermissionGate from "@/components/shared/PermissionGate";
import EmptyState from "@/components/shared/EmptyState";
import ConfirmDialog from "@/components/shared/ConfirmDialog";
import RoleCard from "@/components/admin/role/RoleCard";
import RoleFormDialog from "@/components/admin/role/RoleFormDialog";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useCan } from "@/store/auth-store";
import type { Role } from "@/types";

const RolesPage = () => {
    const can = useCan();

    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(true);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Role | null>(null);
    const [deleting, setDeleting] = useState<Role | null>(null);

    const [reloadToken, setReloadToken] = useState(0);
    const canView = can("ROLE_VIEW");

    useEffect(() => {
        if (!canView) return;
        let ignore = false;

        api.get<Role[]>("/roles")
            .then((res) => !ignore && setRoles(res.data))
            .catch((error) => !ignore && showToast.error(error))
            .finally(() => !ignore && setLoading(false));

        return () => {
            ignore = true;
        };
    }, [reloadToken, canView]);

    const refresh = () => setReloadToken((t) => t + 1);

    const openCreate = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (role: Role) => {
        setEditing(role);
        setFormOpen(true);
    };

    const handleDelete = async () => {
        if (!deleting) return;
        try {
            const res = await api.delete(`/roles/${deleting.id}`);
            showToast.success(res.message);
            refresh();
        } catch (error) {
            showToast.error(error);
            throw error;
        }
    };

    return (
        <PermissionGate permission="ROLE_VIEW">
            <div className="grid gap-5">
                <PageHeader
                    title="Roles & permissions"
                    description="Group permissions into roles, then assign roles to staff."
                    action={
                        can("ROLE_CREATE") && (
                            <Button onClick={openCreate} className="w-full sm:w-auto">
                                <Plus /> Create role
                            </Button>
                        )
                    }
                />

                {loading ? (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <Skeleton key={i} className="h-40 rounded-xl" />
                        ))}
                    </div>
                ) : roles.length === 0 ? (
                    <EmptyState
                        icon={ShieldCheck}
                        title="No roles yet"
                        description="Create a role (e.g. Order Manager) before adding staff."
                    />
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {roles.map((role) => (
                            <RoleCard key={role.id} role={role} onEdit={openEdit} onDelete={setDeleting} />
                        ))}
                    </div>
                )}
            </div>

            <RoleFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                role={editing}
                onSaved={refresh}
            />

            <ConfirmDialog
                open={Boolean(deleting)}
                onOpenChange={(o) => !o && setDeleting(null)}
                title="Delete role?"
                description={
                    deleting?._count.users
                        ? `${deleting._count.users} staff use this role. Reassign them first, otherwise deletion will fail.`
                        : `The role "${deleting?.name}" will be permanently deleted.`
                }
                confirmText="Delete"
                onConfirm={handleDelete}
            />
        </PermissionGate>
    );
};

export default RolesPage;
