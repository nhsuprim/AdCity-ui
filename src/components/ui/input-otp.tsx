"use client";

import * as React from "react";
import { OTPField } from "@base-ui/react/otp-field";
import { cn } from "@/lib/utils";

interface InputOTPProps {
    value: string;
    onChange: (value: string) => void;
    onComplete?: (value: string) => void;
    length?: number;
    disabled?: boolean;
    autoFocus?: boolean;
}

// ৬ ঘরের OTP input — paste সাপোর্ট সহ (Base UI OTPField)
const InputOTP = ({
    value,
    onChange,
    onComplete,
    length = 6,
    disabled,
    autoFocus,
}: InputOTPProps) => (
    <OTPField.Root
        length={length}
        value={value}
        onValueChange={(v) => onChange(v)}
        onValueComplete={(v) => onComplete?.(v)}
        validationType="numeric"
        disabled={disabled}
        className="flex justify-center gap-2"
    >
        {Array.from({ length }).map((_, i) => (
            <OTPField.Input
                key={i}
                autoFocus={autoFocus && i === 0}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                className={cn(
                    "size-11 rounded-md border border-input bg-transparent text-center text-lg font-semibold shadow-xs outline-none transition-[color,box-shadow] sm:size-12",
                    "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50",
                )}
            />
        ))}
    </OTPField.Root>
);

export { InputOTP };
