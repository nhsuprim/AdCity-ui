"use client";

import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLang, type Lang } from "@/lib/i18n";

const OPTIONS: { value: Lang; label: string }[] = [
    { value: "mix", label: "বাংলা" },
    { value: "en", label: "English" },
];

// উপরের ভাষা বদলের বাটন — বাংলা (default, মেশানো) / English
const LanguageSwitcher = ({ className }: { className?: string }) => {
    const { lang, setLang } = useLang();

    return (
        <div
            role="radiogroup"
            aria-label="Language / ভাষা"
            className={cn("inline-flex items-center gap-1 rounded-full border bg-background p-0.5 text-xs", className)}
        >
            <Languages className="ml-1.5 size-3.5 text-muted-foreground" aria-hidden />
            {OPTIONS.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={lang === o.value}
                    onClick={() => setLang(o.value)}
                    className={cn(
                        "min-h-7 cursor-pointer rounded-full px-3 font-medium transition-colors",
                        lang === o.value
                            ? "bg-brand text-brand-foreground"
                            : "text-muted-foreground hover:text-foreground",
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
};

export default LanguageSwitcher;
