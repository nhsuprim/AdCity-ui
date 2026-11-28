"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV } from "@/lib/constants";
import { useCan } from "@/store/auth-store";
import { cn } from "@/lib/utils";

// permission অনুযায়ী menu — যার permission নেই সে menu দেখবেই না
const AdminNav = ({ onNavigate }: { onNavigate?: () => void }) => {
    const pathname = usePathname();
    const can = useCan();

    const isActive = (href: string) =>
        href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

    return (
        <nav className="grid gap-1">
            {ADMIN_NAV.filter((item) => can(item.permission)).map((item) => {
                const Icon = item.icon;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                            isActive(item.href) && "bg-accent text-foreground",
                        )}
                    >
                        <Icon className="size-4" />
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );
};

export default AdminNav;
