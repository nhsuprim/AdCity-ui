"use client";

import LanguageSwitcher from "@/components/shared/LanguageSwitcher";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import AdminNav from "./AdminNav";
import Brand from "./Brand";
import UserMenu from "./UserMenu";
import { api } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import type { AuthUser } from "@/types";

// /auth/me দিয়ে login যাচাই → না হলে /login-এ পাঠায়
const AdminShell = ({ children }: { children: React.ReactNode }) => {
    const router = useRouter();
    const user = useAuthStore((s) => s.user);
    const isChecked = useAuthStore((s) => s.isChecked);
    const setUser = useAuthStore((s) => s.setUser);
    const clear = useAuthStore((s) => s.clear);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (user) return; // login থেকে সরাসরি এলে আবার চেক লাগে না
        api.get<AuthUser>("/auth/me")
            .then((res) => setUser(res.data))
            .catch(() => clear());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (isChecked && !user) router.replace("/login");
    }, [isChecked, user, router]);

    if (!user) {
        return (
            <>
                <div className="flex min-h-dvh items-center justify-center">
                    <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
                {/* page লুকিয়ে render — Next.js-এর instant navigation যাচাই যেন page-টা দেখতে পায়।
                    user না থাকলে page-গুলো কিছু দেখায় না / API ডাকে না। */}
                <div hidden aria-hidden>
                    {children}
                </div>
            </>
        );
    }

    return (
        <div className="min-h-dvh bg-muted/30">
            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-background lg:flex">
                <div className="flex h-14 items-center border-b px-4">
                    <Brand />
                </div>
                <div className="flex-1 overflow-y-auto p-3">
                    <AdminNav />
                </div>
            </aside>

            {/* Mobile sidebar */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetContent>
                    <div className="flex h-14 items-center border-b px-4">
                        <SheetTitle render={<div />}>
                            <Brand />
                        </SheetTitle>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3">
                        <AdminNav onNavigate={() => setMobileOpen(false)} />
                    </div>
                </SheetContent>
            </Sheet>

            <div className="lg:pl-64">
                <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="lg:hidden"
                        onClick={() => setMobileOpen(true)}
                        aria-label="Open menu"
                    >
                        <Menu />
                    </Button>
                    <div className="lg:hidden">
                        <Brand />
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        <LanguageSwitcher />
                        <UserMenu />
                    </div>
                </header>

                <main className="mx-auto w-full max-w-6xl p-4 sm:p-6">{children}</main>
            </div>
        </div>
    );
};

export default AdminShell;
