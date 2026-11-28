"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import FormField from "@/components/shared/FormField";
import PasswordInput from "@/components/shared/PasswordInput";
import PasswordRules from "@/components/shared/PasswordRules";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { isStrongPassword } from "@/lib/constants";
import type { Staff } from "@/types";

interface ResetPasswordDialogProps {
    staff: Staff | null;
    onOpenChange: (open: boolean) => void;
}

interface ResetFormProps {
    staff: Staff;
    onClose: () => void;
    saving: boolean;
    setSaving: (v: boolean) => void;
}

// Dialog খুললে নতুন করে mount হয় — তাই password সবসময় খালি থেকে শুরু
const ResetForm = ({ staff, onClose, saving, setSaving }: ResetFormProps) => {
    const [password, setPassword] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isStrongPassword(password)) return showToast.error("Password is not strong enough");

        setSaving(true);
        try {
            const res = await api.patch(`/users/${staff.id}/reset-password`, {
                newPassword: password,
            });
            showToast.success(res.message);
            onClose();
        } catch (error) {
            showToast.error(error);
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>Reset password</DialogTitle>
                <DialogDescription>
                    Set a new password for <b className="text-foreground">{staff.name}</b>. They will be
                    logged out from all devices.
                </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="grid gap-4">
                <FormField
                    label="New password"
                    htmlFor="staff-new-password"
                    hint={<PasswordRules value={password} />}
                >
                    <PasswordInput
                        id="staff-new-password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </FormField>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={saving}>
                        {saving && <Loader2 className="animate-spin" />}
                        Reset password
                    </Button>
                </DialogFooter>
            </form>
        </>
    );
};

// Admin কোনো staff-এর password নিজে বসিয়ে দেয়
const ResetPasswordDialog = ({ staff, onOpenChange }: ResetPasswordDialogProps) => {
    const [saving, setSaving] = useState(false);

    return (
        <Dialog open={Boolean(staff)} onOpenChange={(o) => !saving && onOpenChange(o)}>
            <DialogContent>
                {staff && (
                    <ResetForm
                        key={staff.id}
                        staff={staff}
                        onClose={() => onOpenChange(false)}
                        saving={saving}
                        setSaving={setSaving}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default ResetPasswordDialog;
