"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ban, ShieldCheck, UserCheck, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import PageHeader from "@/components/shared/PageHeader";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useAuthStore, useCan } from "@/store/auth-store";
import type { DashboardStats } from "@/types";

const DashboardPage = () => {
    const user = useAuthStore((s) => s.user);
    const can = useCan();
    const canView = can("DASHBOARD_VIEW");

    const [stats, setStats] = useState<DashboardStats | null>(null);

    useEffect(() => {
        if (!canView) return;
        api.get<DashboardStats>("/users/stats")
            .then((res) => setStats(res.data))
            .catch((error) => showToast.error(error));
    }, [canView]);

    const cards = [
        { label: "Total staff", value: stats?.totalStaff, icon: Users, href: "/admin/staff" },
        { label: "Active staff", value: stats?.activeStaff, icon: UserCheck, href: "/admin/staff" },
        { label: "Blocked staff", value: stats?.blockedStaff, icon: Ban, href: "/admin/staff" },
        { label: "Roles", value: stats?.totalRoles, icon: ShieldCheck, href: "/admin/roles" },
    ];

    return (
        <div className="grid gap-6">
            <PageHeader
                title={`Hello, ${user?.name?.split(" ")[0] ?? ""} 👋`}
                description="Here's what's happening in your admin panel."
            />

            {canView ? (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {cards.map((c) => {
                        const Icon = c.icon;
                        return (
                            <Link key={c.label} href={c.href}>
                                <Card className="gap-2 py-4 transition-colors hover:bg-accent/50">
                                    <CardContent className="grid gap-2 px-4">
                                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                                            {c.label}
                                            <Icon className="size-4" />
                                        </div>
                                        {stats ? (
                                            <p className="text-2xl font-semibold">{c.value}</p>
                                        ) : (
                                            <Skeleton className="h-8 w-12" />
                                        )}
                                    </CardContent>
                                </Card>
                            </Link>
                        );
                    })}
                </div>
            ) : (
                <Card>
                    <CardContent className="text-sm text-muted-foreground">
                        Use the menu to open the sections you have access to.
                    </CardContent>
                </Card>
            )}
        </div>
    );
};

export default DashboardPage;
