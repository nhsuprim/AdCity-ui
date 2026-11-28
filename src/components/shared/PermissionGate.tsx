"use client";

import { ShieldAlert } from "lucide-react";
import { useAuthStore, useCan } from "@/store/auth-store";
import EmptyState from "./EmptyState";

interface PermissionGateProps {
    permission?: string;
    // permission না থাকলে কী দেখাবে (না দিলে "Access denied")
    fallback?: React.ReactNode;
    children: React.ReactNode;
}

// পুরো page বা কোনো button permission দিয়ে লুকাতে
const PermissionGate = ({ permission, fallback, children }: PermissionGateProps) => {
    const can = useCan();
    const isChecked = useAuthStore((s) => s.isChecked);

    // login যাচাই শেষ হওয়ার আগে কিছুই না (ভুল করে "Access denied" দেখাবে না)
    if (!isChecked) return null;

    if (!can(permission)) {
        return fallback !== undefined ? (
            <>{fallback}</>
        ) : (
            <EmptyState
                icon={ShieldAlert}
                title="Access denied"
                description="You don't have permission to view this page. Contact your admin."
            />
        );
    }

    return <>{children}</>;
};

export default PermissionGate;
