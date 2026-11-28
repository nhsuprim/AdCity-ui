"use client";

import { useRouter } from "next/navigation";
import { LogOut, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useAuthStore } from "@/store/auth-store";
import { getInitials } from "@/lib/utils";

const UserMenu = () => {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const clear = useAuthStore((s) => s.clear);

    if (!user) return null;

    const handleLogout = async () => {
        try {
            await api.post("/auth/logout");
        } catch {
            // server-এ সমস্যা হলেও local থেকে logout
        }
        clear();
        showToast.success("Logged out");
        router.replace("/login");
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={<Button variant="ghost" className="h-9 gap-2 px-2" />}
            >
                <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {getInitials(user.name)}
                </span>
                <span className="hidden max-w-32 truncate text-sm sm:inline">{user.name}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56">
                <DropdownMenuLabel>
                    <p className="truncate">{user.name}</p>
                    <p className="truncate text-xs font-normal text-muted-foreground">
                        {user.type === "SUPER_ADMIN" ? "Super Admin" : user.role?.name ?? "Staff"}
                    </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push("/admin/profile")}>
                    <UserCircle /> Profile & password
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={handleLogout}>
                    <LogOut /> Logout
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default UserMenu;
