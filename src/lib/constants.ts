import {
    ClipboardList,
    FileText,
    LayoutDashboard,
    Newspaper,
    ShieldCheck,
    Trash2,
    UserCircle,
    Users,
    type LucideIcon,
} from "lucide-react";
import type { PermissionKey } from "@/types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "My Shop";

// canonical URL, sitemap, Open Graph-এর জন্য (শেষে / ছাড়া)
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

// Tracking — খালি থাকলে script লোডই হবে না
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "";
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || "";

// বিকাশ নম্বর — গ্রাহক এই নম্বরে টাকা পাঠাবে
export const BKASH_NUMBER = process.env.NEXT_PUBLIC_BKASH_NUMBER || "01XXXXXXXXX";

export interface AdminNavItem {
    label: string;
    href: string;
    icon: LucideIcon;
    // না দিলে সবাই দেখবে
    permission?: PermissionKey;
}

// নতুন module যোগ হলে এখানে menu যোগ করুন
export const ADMIN_NAV: AdminNavItem[] = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Orders", href: "/admin/classified-orders", icon: ClipboardList, permission: "CLASSIFIED_ORDER_VIEW" },
    { label: "Sample Ads", href: "/admin/sample-ads", icon: FileText, permission: "SAMPLE_AD_VIEW" },
    { label: "Newspapers", href: "/admin/newspapers", icon: Newspaper, permission: "NEWSPAPER_VIEW" },
    { label: "Recycle Bin", href: "/admin/recycle-bin", icon: Trash2, permission: "CLASSIFIED_ORDER_VIEW" },
    { label: "Staff", href: "/admin/staff", icon: Users, permission: "STAFF_VIEW" },
    { label: "Roles", href: "/admin/roles", icon: ShieldCheck, permission: "ROLE_VIEW" },
    { label: "Profile", href: "/admin/profile", icon: UserCircle },
];

// Server-side cache tag — backend /api/revalidate দিয়ে এগুলো মুছে দেয়
export const CACHE_TAGS = {
    sampleAds: "sample-ads",
    sampleAd: (slug: string) => `sample-ad:${slug}`,
} as const;

// backend-এর strongPassword নিয়মের সাথে মিল রেখে
export const PASSWORD_RULES = [
    { label: "At least 8 characters", test: (v: string) => v.length >= 8 },
    { label: "One uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
    { label: "One lowercase letter", test: (v: string) => /[a-z]/.test(v) },
    { label: "One number", test: (v: string) => /[0-9]/.test(v) },
];

export const isStrongPassword = (v: string) => PASSWORD_RULES.every((r) => r.test(v));
