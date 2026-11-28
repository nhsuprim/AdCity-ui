import { API_URL } from "./constants";
import type { ApiResponse } from "@/types";
import { useAuthStore } from "@/store/auth-store";

export interface ApiErrorDetail {
    path: string;
    message: string;
}

export class ApiError extends Error {
    status: number;
    errors?: ApiErrorDetail[];

    constructor(status: number, message: string, errors?: ApiErrorDetail[]) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.errors = errors;
    }
}

type QueryValue = string | number | boolean | undefined | null;

interface RequestOptions {
    method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
    body?: unknown;
    query?: Record<string, QueryValue>;
    headers?: HeadersInit;
    // Server component-এ ISR / tag cache-এর জন্য
    tags?: string[];
    revalidate?: number | false;
    cache?: RequestCache;
    // refresh token চেষ্টা না করতে (যেমন login page-এ /auth/me)
    skipRefresh?: boolean;
}

// এই path-গুলোতে 401 এলে refresh চেষ্টা হবে না
const NO_REFRESH_PATHS = [
    "/auth/login",
    "/auth/verify-otp",
    "/auth/resend-otp",
    "/auth/refresh-token",
    "/auth/forgot-password",
    "/auth/reset-password",
    "/auth/logout",
];

const buildUrl = (path: string, query?: Record<string, QueryValue>) => {
    const url = new URL(`${API_URL}${path}`);
    if (query) {
        Object.entries(query).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                url.searchParams.set(key, String(value));
            }
        });
    }
    return url.toString();
};

// একসাথে অনেক request 401 পেলে refresh একবারই হবে
let refreshPromise: Promise<boolean> | null = null;

const refreshSession = () => {
    if (!refreshPromise) {
        refreshPromise = fetch(`${API_URL}/auth/refresh-token`, {
            method: "POST",
            credentials: "include",
        })
            .then((res) => res.ok)
            .catch(() => false)
            .finally(() => {
                refreshPromise = null;
            });
    }
    return refreshPromise;
};

const request = async <T>(
    path: string,
    options: RequestOptions = {},
    isRetry = false,
): Promise<ApiResponse<T>> => {
    const { method = "GET", body, query, headers, tags, revalidate, cache, skipRefresh } =
        options;

    const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

    const res = await fetch(buildUrl(path, query), {
        method,
        credentials: "include", // browser নিজেই httpOnly cookie জুড়ে দেয়
        headers: {
            ...(body !== undefined && !isFormData ? { "Content-Type": "application/json" } : {}),
            ...headers,
        },
        body:
            body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
        cache,
        ...(tags || revalidate !== undefined ? { next: { tags, revalidate } } : {}),
    });

    // access token শেষ → একবার refresh করে আবার চেষ্টা
    if (
        res.status === 401 &&
        !isRetry &&
        !skipRefresh &&
        !NO_REFRESH_PATHS.includes(path) &&
        typeof window !== "undefined"
    ) {
        const refreshed = await refreshSession();
        if (refreshed) return request<T>(path, options, true);

        // refresh-ও ব্যর্থ → logout অবস্থা (admin layout redirect করবে)
        useAuthStore.getState().clear();
    }

    let json: ApiResponse<T> & { errors?: ApiErrorDetail[] };
    try {
        json = await res.json();
    } catch {
        throw new ApiError(res.status, "Unexpected server response");
    }

    if (!res.ok || !json.success) {
        throw new ApiError(res.status, json.message || "Something went wrong", json.errors);
    }

    return json;
};

export const api = {
    get: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
        request<T>(path, { ...options, method: "GET" }),
    post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
        request<T>(path, { ...options, method: "POST", body }),
    patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
        request<T>(path, { ...options, method: "PATCH", body }),
    put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, "method" | "body">) =>
        request<T>(path, { ...options, method: "PUT", body }),
    delete: <T>(path: string, options?: Omit<RequestOptions, "method" | "body">) =>
        request<T>(path, { ...options, method: "DELETE" }),
};
