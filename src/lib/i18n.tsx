"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

/**
 * ভাষা:
 * - "mix" (default) — এখন যেমন আছে: বাংলা + ইংরেজি মেশানো
 * - "en"            — সব ইংরেজিতে
 *
 * ব্যবহার:  const { t, num } = useLang();
 *           t("বিজ্ঞাপন জমা দিন", "Submit ad")   → ভাষা অনুযায়ী একটা
 *           num(1047)                          → "১,০৪৭" / "1,047"
 *
 * বাছাই করা ভাষা browser-এ মনে থাকে (localStorage + cookie)।
 */
export type Lang = "mix" | "en";

const STORAGE_KEY = "lang";
const listeners = new Set<() => void>();

const readLang = (): Lang => {
    try {
        return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "mix";
    } catch {
        return "mix";
    }
};

export const setLang = (lang: Lang) => {
    try {
        localStorage.setItem(STORAGE_KEY, lang);
    } catch {
        // storage বন্ধ থাকলে শুধু এই page-এ বদলাবে
        memoryLang = lang;
    }
    document.cookie = `${STORAGE_KEY}=${lang}; path=/; max-age=31536000; samesite=lax`;
    listeners.forEach((l) => l());
};

let memoryLang: Lang | null = null;

const subscribe = (cb: () => void) => {
    listeners.add(cb);
    // অন্য tab-এ বদলালে এখানেও
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && cb();
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(cb);
        window.removeEventListener("storage", onStorage);
    };
};

const getSnapshot = (): Lang => memoryLang ?? readLang();
// server-এ সবসময় default — browser-এ এসে বাছাই করা ভাষায় বদলায়
const getServerSnapshot = (): Lang => "mix";

export const formatNumber = (n: number, lang: Lang) =>
    n.toLocaleString(lang === "en" ? "en-US" : "bn-BD", { maximumFractionDigits: 2 });

export const useLang = () => {
    const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const isEn = lang === "en";

    const t = useCallback((mix: string, en: string) => (isEn ? en : mix), [isEn]);
    const num = useCallback((n: number) => formatNumber(n, lang), [lang]);

    return { lang, isEn, t, num, setLang };
};

// <html lang="..."> ঠিক রাখে (screen reader / browser translate-এর জন্য)
export const HtmlLang = () => {
    const { isEn } = useLang();
    useEffect(() => {
        document.documentElement.lang = isEn ? "en" : "bn";
    }, [isEn]);
    return null;
};

// Server component-এর ভেতরে ছোট লেখার জন্য:  <T bn="হোম" en="Home" />
export const T = ({ bn, en }: { bn: string; en: string }) => {
    const { t } = useLang();
    return <>{t(bn, en)}</>;
};
