"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useAuthStore, hasPermission } from "@/store/auth-store";
import type { PermissionGroup, Role } from "@/types";

interface RoleFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    role?: Role | null;
    onSaved: () => void;
}

interface RoleFormProps {
    role?: Role | null;
    onClose: () => void;
    onSaved: () => void;
    saving: boolean;
    setSaving: (v: boolean) => void;
}

// Dialog খুললে প্রতিবার নতুন করে mount হয় — initial state সরাসরি props থেকে
const RoleForm = ({ role, onClose, onSaved, saving, setSaving }: RoleFormProps) => {
    const isEdit = Boolean(role);
    const me = useAuthStore((s) => s.user);

    const [name, setName] = useState(role?.name ?? "");
    const [description, setDescription] = useState(role?.description ?? "");
    const [selected, setSelected] = useState<Set<string>>(
        () => new Set(role?.permissions.map((p) => p.id) ?? []),
    );
    const [groups, setGroups] = useState<PermissionGroup[]>([]);
    const [loadingGroups, setLoadingGroups] = useState(true);

    useEffect(() => {
        api.get<PermissionGroup[]>("/roles/permissions")
            .then((res) => setGroups(res.data))
            .catch((error) => showToast.error(error))
            .finally(() => setLoadingGroups(false));
    }, []);

    // নিজের নেই এমন permission দেওয়া যাবে না (backend-ও আটকায়)
    const canGrant = (key: string) => hasPermission(me, key);

    const toggle = (id: string, checked: boolean) => {
        setSelected((prev) => {
            const next = new Set(prev);
            if (checked) next.add(id);
            else next.delete(id);
            return next;
        });
    };

    const toggleGroup = (group: PermissionGroup, checked: boolean) => {
        setSelected((prev) => {
            const next = new Set(prev);
            group.permissions
                .filter((p) => canGrant(p.key))
                .forEach((p) => (checked ? next.add(p.id) : next.delete(p.id)));
            return next;
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const body = {
                name,
                description: description || (isEdit ? null : undefined),
                permissionIds: Array.from(selected),
            };
            const res = isEdit && role
                ? await api.patch(`/roles/${role.id}`, body)
                : await api.post("/roles", body);

            showToast.success(res.message);
            onClose();
            onSaved();
        } catch (error) {
            showToast.error(error);
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
                <DialogHeader>
                    <DialogTitle>{isEdit ? "Edit role" : "Create role"}</DialogTitle>
                    <DialogDescription>
                        Choose what staff with this role can see and do.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="grid gap-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField label="Role name" htmlFor="role-name" required>
                            <Input
                                id="role-name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Order Manager"
                                required
                                minLength={2}
                            />
                        </FormField>
                        <FormField label="Description" htmlFor="role-description">
                            <Input
                                id="role-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Optional"
                            />
                        </FormField>
                    </div>

                    <div className="grid gap-3">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">Permissions</p>
                            <p className="text-xs text-muted-foreground">{selected.size} selected</p>
                        </div>

                        {loadingGroups ? (
                            <div className="flex justify-center py-6">
                                <Loader2 className="size-5 animate-spin text-muted-foreground" />
                            </div>
                        ) : (
                            <div className="grid gap-3 sm:grid-cols-2">
                                {groups.map((group) => {
                                    const grantable = group.permissions.filter((p) => canGrant(p.key));
                                    const checkedCount = grantable.filter((p) => selected.has(p.id)).length;
                                    const allChecked = grantable.length > 0 && checkedCount === grantable.length;

                                    return (
                                        <div key={group.group} className="rounded-lg border p-3">
                                            <label className="mb-2 flex items-center gap-2 border-b pb-2 text-sm font-semibold">
                                                <Checkbox
                                                    checked={allChecked}
                                                    indeterminate={checkedCount > 0 && !allChecked}
                                                    onCheckedChange={(c) => toggleGroup(group, c)}
                                                    disabled={grantable.length === 0}
                                                />
                                                {group.group}
                                            </label>
                                            <div className="grid gap-2">
                                                {group.permissions.map((p) => (
                                                    <label
                                                        key={p.id}
                                                        className="flex items-center gap-2 text-sm"
                                                    >
                                                        <Checkbox
                                                            checked={selected.has(p.id)}
                                                            onCheckedChange={(c) => toggle(p.id, c)}
                                                            disabled={!canGrant(p.key)}
                                                        />
                                                        <span className={canGrant(p.key) ? "" : "text-muted-foreground"}>
                                                            {p.name}
                                                        </span>
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={saving}>
                            {saving && <Loader2 className="animate-spin" />}
                            {isEdit ? "Save changes" : "Create role"}
                        </Button>
                    </DialogFooter>
                </form>
        </>
    );
};

const RoleFormDialog = ({ open, onOpenChange, role, onSaved }: RoleFormDialogProps) => {
    const [saving, setSaving] = useState(false);

    return (
        <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
            <DialogContent className="max-w-2xl">
                <RoleForm
                    key={role?.id ?? "new"}
                    role={role}
                    onClose={() => onOpenChange(false)}
                    onSaved={onSaved}
                    saving={saving}
                    setSaving={setSaving}
                />
            </DialogContent>
        </Dialog>
    );
};

export default RoleFormDialog;
