"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import FormField from "@/components/shared/FormField";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { formatDateTime } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import type { AuthUser } from "@/types";

const ProfileForm = () => {
    const user = useAuthStore((s) => s.user);
    const setUser = useAuthStore((s) => s.setUser);

    const [name, setName] = useState(user?.name ?? "");
    const [phone, setPhone] = useState(user?.phone ?? "");
    const [saving, setSaving] = useState(false);

    if (!user) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await api.patch<AuthUser>("/auth/me", { name, phone: phone || null });
            setUser(res.data);
            showToast.success(res.message);
        } catch (error) {
            showToast.error(error);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Profile</CardTitle>
                <CardDescription>Your account information</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
                <div className="flex flex-wrap gap-2 text-sm">
                    <Badge>{user.type === "SUPER_ADMIN" ? "Super Admin" : user.role?.name ?? "Staff"}</Badge>
                    <span className="text-muted-foreground">Last login: {formatDateTime(user.lastLoginAt)}</span>
                </div>

                <form onSubmit={handleSubmit} className="grid gap-4">
                    <FormField label="Email" htmlFor="profile-email" hint="Email cannot be changed">
                        <Input id="profile-email" value={user.email} disabled />
                    </FormField>
                    <FormField label="Full name" htmlFor="profile-name">
                        <Input
                            id="profile-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            minLength={2}
                        />
                    </FormField>
                    <FormField label="Phone" htmlFor="profile-phone">
                        <Input
                            id="profile-phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                        />
                    </FormField>
                    <Button type="submit" className="w-full sm:w-fit" disabled={saving}>
                        {saving && <Loader2 className="animate-spin" />}
                        Save profile
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};

export default ProfileForm;
