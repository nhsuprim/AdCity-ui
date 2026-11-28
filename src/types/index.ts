// ---------- API ----------

export interface ApiMeta {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
}

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    meta?: ApiMeta;
}

// ---------- Auth ----------

export type PermissionKey =
    | "DASHBOARD_VIEW"
    | "ROLE_VIEW"
    | "ROLE_CREATE"
    | "ROLE_UPDATE"
    | "ROLE_DELETE"
    | "STAFF_VIEW"
    | "STAFF_CREATE"
    | "STAFF_UPDATE"
    | "STAFF_DELETE"
    | "SAMPLE_AD_VIEW"
    | "SAMPLE_AD_CREATE"
    | "SAMPLE_AD_UPDATE"
    | "SAMPLE_AD_DELETE"
    | "NEWSPAPER_VIEW"
    | "NEWSPAPER_CREATE"
    | "NEWSPAPER_UPDATE"
    | "NEWSPAPER_DELETE"
    | "CLASSIFIED_ORDER_VIEW"
    | "CLASSIFIED_ORDER_CREATE"
    | "CLASSIFIED_ORDER_UPDATE"
    | "CLASSIFIED_ORDER_FILE_DELETE";

export type UserType = "SUPER_ADMIN" | "STAFF";
export type UserStatus = "ACTIVE" | "BLOCKED";

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
    type: UserType;
    status: UserStatus;
    lastLoginAt: string | null;
    createdAt: string;
    role: { id: string; name: string } | null;
    permissions: string[];
}

export interface OtpSentResponse {
    email: string;
    expiresInSeconds: number;
    resendAfterSeconds: number;
}

// ---------- Staff ----------

export interface Staff {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatar: string | null;
    type: UserType;
    status: UserStatus;
    lastLoginAt: string | null;
    createdAt: string;
    updatedAt: string;
    role: { id: string; name: string } | null;
}

export interface DashboardStats {
    totalStaff: number;
    activeStaff: number;
    blockedStaff: number;
    totalRoles: number;
}

// ---------- Role ----------

export interface Permission {
    id: string;
    key: string;
    name: string;
    group: string;
}

export interface PermissionGroup {
    group: string;
    permissions: Permission[];
}

export interface Role {
    id: string;
    name: string;
    description: string | null;
    isSystem: boolean;
    permissionIds: string[];
    permissions: Permission[];
    createdAt: string;
    updatedAt: string;
    _count: { users: number };
}

export interface RoleOption {
    id: string;
    name: string;
}

// ---------- Sample Ad (নমুনা বিজ্ঞাপন) ----------

export type AdLanguage = "BN" | "EN";

export interface SampleAd {
    id: string;
    title: string;
    slug: string;
    description: string;
    image: string | null;
    imagePublicId: string | null;
    language: AdLanguage;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export type PublicSampleAd = Pick<
    SampleAd,
    "id" | "title" | "slug" | "description" | "image" | "language" | "sortOrder" | "createdAt" | "updatedAt"
>;

// ---------- Newspaper ----------

export interface Newspaper {
    id: string;
    name: string;
    baseWords: number;
    basePrice: number;
    extraWordPrice: number;
    vatPercent: number | null;
    maxWords: number;
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

// Public API (/newspapers) — form-এর জন্য
export type PublicNewspaper = Pick<
    Newspaper,
    "id" | "name" | "baseWords" | "basePrice" | "extraWordPrice" | "vatPercent" | "maxWords" | "sortOrder"
>;

// ---------- Classified Order (জমা দেওয়া বিজ্ঞাপন) ----------

export type OrderStatus = "NEW" | "CONFIRMED" | "PUBLISHED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PAID";
export type OrderSource = "CUSTOMER" | "ADMIN";

// অর্ডার জমার পর backend যা ফেরত দেয়
export interface OrderCreated {
    orderNumber: string;
    phone: string;
    newspaperName: string;
    totalAmount: number;
    paymentStatus: PaymentStatus;
    emailSent: boolean;
}

// গ্রাহকের track page-এ যা দেখায়
export interface PublicOrder {
    orderNumber: string;
    newspaperName: string;
    adTitle: string;
    adText: string;
    wordCount: number;
    subtotal: number;
    vatPercent: number | null;
    vatAmount: number;
    totalAmount: number;
    name: string | null;
    publishDate: string | null;
    fileName: string | null;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    bkashTrxId: string | null;
    paymentSubmittedAt: string | null;
    paidAt: string | null;
    createdAt: string;
}

// Admin list-এর এক সারি
export interface ClassifiedOrderListItem {
    id: string;
    orderNumber: string;
    newspaperName: string;
    adTitle: string;
    name: string | null;
    phone: string;
    wordCount: number;
    totalAmount: number;
    status: OrderStatus;
    paymentStatus: PaymentStatus;
    bkashTrxId: string | null;
    publishDate: string | null;
    fileUrl: string | null;
    source: OrderSource;
    createdAt: string;
}

// Admin detail
export interface ClassifiedOrder extends PublicOrder {
    id: string;
    newspaperId: string;
    baseWords: number;
    basePrice: number;
    extraWordPrice: number;
    organization: string | null;
    phone: string;
    email: string | null;
    fileUrl: string | null;
    fileMimeType: string | null;
    adminNote: string | null;
    isCustomPrice: boolean;
    source: OrderSource;
    createdByName: string | null;
    // Recycle Bin
    fileDeletedAt: string | null;
    fileDeletedByName: string | null;
    filePurgedAt: string | null;
    filePurgeAt: string | null; // কবে স্থায়ীভাবে মুছবে (Recycle Bin-এ থাকলে)
    recycleBinDays: number; // Recycle Bin-এ কত দিন থাকে
    updatedAt: string;
}

// Recycle Bin-এর এক সারি
export interface RecycleBinItem {
    id: string;
    orderNumber: string;
    newspaperName: string;
    name: string | null;
    phone: string;
    fileName: string | null;
    fileMimeType: string | null;
    fileDeletedAt: string;
    fileDeletedByName: string | null;
    filePurgeAt: string;
}

export interface OrderStats {
    total: number;
    unpaid: number;
    awaitingVerify: number;
    paid: number;
    newOrders: number;
}
