"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FormField from "@/components/shared/FormField";
import PasswordInput from "@/components/shared/PasswordInput";
import PasswordRules from "@/components/shared/PasswordRules";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { isStrongPassword } from "@/lib/constants";
import type { RoleOption, Staff } from "@/types";

interface StaffFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    // দিলে edit mode, না দিলে create
    staff?: Staff | null;
    onSaved: () => void;
}

const emptyForm = { name: "", email: "", phone: "", password: "", roleId: "" };

interface StaffFormProps {
    staff?: Staff | null;
    onClose: () => void;
    onSaved: () => void;
    saving: boolean;
    setSaving: (v: boolean) => void;
}

// Dialog খুললে প্রতিবার নতুন করে mount হয় — তাই initial state সরাসরি props থেকে
const StaffForm = ({ staff, onClose, onSaved, saving, setSaving }: StaffFormProps) => {
    const isEdit = Boolean(staff);
    const [form, setForm] = useState(
        staff
            ? {
                  name: staff.name,
                  email: staff.email,
                  phone: staff.phone ?? "",
                  password: "",
                  roleId: staff.role?.id ?? "",
              }
            : emptyForm,
    );
    const [roles, setRoles] = useState<RoleOption[]>([]);
    const [loadingRoles, setLoadingRoles] = useState(true);

    useEffect(() => {
        api.get<RoleOption[]>("/roles/options")
            .then((res) => setRoles(res.data))
            .catch((error) => showToast.error(error))
            .finally(() => setLoadingRoles(false));
    }, []);

    const update = (key: keyof typeof form, value: string) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.roleId) return showToast.error("Please select a role");
        if (!isEdit && !isStrongPassword(form.password)) {
            return showToast.error("Password is not strong enough");
        }

        setSaving(true);
        try {
            if (isEdit && staff) {
                const res = await api.patch(`/users/${staff.id}`, {
                    name: form.name,
                    phone: form.phone || null,
                    roleId: form.roleId,
                });
                showToast.success(res.message);
            } else {
                const res = await api.post("/users", {
                    name: form.name,
                    email: form.email,
                    phone: form.phone || undefined,
                    password: form.password,
                    roleId: form.roleId,
                });
                showToast.success(res.message);
            }
            onClose();
            onSaved();
        } catch (error) {
            showToast.error(error);
        } finally {
            setSaving(false);
        }
    };

    const roleItems = roles.map((r) => ({ value: r.id, label: r.name }));

    return (
        <>
                <DialogHeader>
                    <DialogTitle>{isEdit ? "Edit staff" : "Add new staff"}</DialogTitle>
                    <DialogDescription>
                        {isEdit
                            ? "Update details or assign a different role."
                            : "Create a login for a staff member and assign a role."}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="grid gap-4">
                    <FormField label="Full name" htmlFor="name" required>
                        <Input
                            id="name"
                            value={form.name}
                            onChange={(e) => update("name", e.target.value)}
                            required
                            minLength={2}
                        />
                    </FormField>

                    <FormField
                        label="Email"
                        htmlFor="email"
                        required={!isEdit}
                        hint={isEdit ? "Email cannot be changed" : undefined}
                    >
                        <Input
                            id="email"
                            type="email"
                            value={form.email}
                            onChange={(e) => update("email", e.target.value)}
                            disabled={isEdit}
                            required
                        />
                    </FormField>

                    <FormField label="Phone" htmlFor="phone">
                        <Input
                            id="phone"
                            type="tel"
                            value={form.phone}
                            onChange={(e) => update("phone", e.target.value)}
                            placeholder="01XXXXXXXXX"
                        />
                    </FormField>

                    <FormField label="Role" required>
                        <Select
                            items={roleItems}
                            value={form.roleId || null}
                            onValueChange={(value) => update("roleId", (value as string) ?? "")}
                            disabled={loadingRoles}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder={loadingRoles ? "Loading..." : "Select a role"} />
                            </SelectTrigger>
                            <SelectContent>
                                {roleItems.map((r) => (
                                    <SelectItem key={r.value} value={r.value}>
                                        {r.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {!loadingRoles && roles.length === 0 && (
                            <p className="text-xs text-muted-foreground">
                                No roles yet. Create a role first from the Roles page.
                            </p>
                        )}
                    </FormField>

                    {!isEdit && (
                        <FormField
                            label="Password"
                            htmlFor="password"
                            required
                            hint={<PasswordRules value={form.password} />}
                        >
                            <PasswordInput
                                id="password"
                                autoComplete="new-password"
                                value={form.password}
                                onChange={(e) => update("password", e.target.value)}
                                required
                            />
                        </FormField>
                    )}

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
                            {isEdit ? "Save changes" : "Create staff"}
                        </Button>
                    </DialogFooter>
                </form>
        </>
    );
};

const StaffFormDialog = ({ open, onOpenChange, staff, onSaved }: StaffFormDialogProps) => {
    const [saving, setSaving] = useState(false);

    return (
        <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
            <DialogContent>
                <StaffForm
                    key={staff?.id ?? "new"}
                    staff={staff}
                    onClose={() => onOpenChange(false)}
                    onSaved={onSaved}
                    saving={saving}
                    setSaving={setSaving}
                />
            </DialogContent>
        </Dialog>
    );
};

export default StaffFormDialog;
