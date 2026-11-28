"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import FormField from "@/components/shared/FormField";
import PasswordInput from "@/components/shared/PasswordInput";
import PasswordRules from "@/components/shared/PasswordRules";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { isStrongPassword } from "@/lib/constants";

const emptyForm = { currentPassword: "", newPassword: "", confirmPassword: "" };

const ChangePasswordForm = () => {
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const mismatch = form.confirmPassword.length > 0 && form.confirmPassword !== form.newPassword;

    const update = (key: keyof typeof form, value: string) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isStrongPassword(form.newPassword)) return showToast.error("Password is not strong enough");
        if (mismatch) return showToast.error("Passwords do not match");

        setSaving(true);
        try {
            const res = await api.patch("/auth/change-password", {
                currentPassword: form.currentPassword,
                newPassword: form.newPassword,
            });
            showToast.success(res.message);
            setForm(emptyForm);
        } catch (error) {
            showToast.error(error);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Change password</CardTitle>
                <CardDescription>
                    You&apos;ll stay logged in here; other devices will be logged out.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="grid gap-4">
                    <FormField label="Current password" htmlFor="currentPassword">
                        <PasswordInput
                            id="currentPassword"
                            autoComplete="current-password"
                            value={form.currentPassword}
                            onChange={(e) => update("currentPassword", e.target.value)}
                            required
                        />
                    </FormField>
                    <FormField
                        label="New password"
                        htmlFor="newPasswordField"
                        hint={<PasswordRules value={form.newPassword} />}
                    >
                        <PasswordInput
                            id="newPasswordField"
                            autoComplete="new-password"
                            value={form.newPassword}
                            onChange={(e) => update("newPassword", e.target.value)}
                            required
                        />
                    </FormField>
                    <FormField
                        label="Confirm new password"
                        htmlFor="confirmNewPassword"
                        error={mismatch ? "Passwords do not match" : undefined}
                    >
                        <PasswordInput
                            id="confirmNewPassword"
                            autoComplete="new-password"
                            value={form.confirmPassword}
                            onChange={(e) => update("confirmPassword", e.target.value)}
                            aria-invalid={mismatch}
                            required
                        />
                    </FormField>
                    <Button type="submit" className="w-full sm:w-fit" disabled={saving}>
                        {saving && <Loader2 className="animate-spin" />}
                        Update password
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};

export default ChangePasswordForm;
