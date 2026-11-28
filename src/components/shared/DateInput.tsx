"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// তারিখের ঘর — ঘরের যেকোনো জায়গায় click করলেই ক্যালেন্ডার খোলে
// (browser নিজে শুধু ছোট icon-এ click করলে খোলে)
const DateInput = ({ className, onClick, onKeyDown, ...props }: Omit<React.ComponentProps<"input">, "type">) => {
    const openPicker = (input: HTMLInputElement) => {
        if (input.disabled || input.readOnly) return;
        try {
            input.showPicker?.();
        } catch {
            // পুরনো browser-এ showPicker না থাকলে স্বাভাবিক আচরণ
        }
    };

    return (
        <Input
            type="date"
            className={cn("cursor-pointer", className)}
            onClick={(e) => {
                openPicker(e.currentTarget);
                onClick?.(e);
            }}
            onKeyDown={(e) => {
                // Enter / Space চাপলেও খোলে
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openPicker(e.currentTarget);
                }
                onKeyDown?.(e);
            }}
            {...props}
        />
    );
};

export default DateInput;
