import { create } from "zustand";
import type { AuthUser } from "@/types";

interface AuthState {
    user: AuthUser | null;
    // /auth/me একবার চেক হয়েছে কিনা (loading দেখানোর জন্য)
    isChecked: boolean;
    setUser: (user: AuthUser | null) => void;
    clear: () => void;
}

// token কখনো store-এ রাখা হয় না — শুধু profile (token httpOnly cookie-তে)
export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isChecked: false,
    setUser: (user) => set({ user, isChecked: true }),
    clear: () => set({ user: null, isChecked: true }),
}));

// permission চেক — SUPER_ADMIN সব পারে
export const hasPermission = (user: AuthUser | null, permission?: string) => {
    if (!permission) return true;
    if (!user) return false;
    if (user.type === "SUPER_ADMIN") return true;
    return user.permissions.includes(permission);
};

export const useCan = () => {
    const user = useAuthStore((s) => s.user);
    return (permission?: string) => hasPermission(user, permission);
};
