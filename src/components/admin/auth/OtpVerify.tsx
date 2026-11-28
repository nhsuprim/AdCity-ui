"use client";

import { useEffect } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputOTP } from "@/components/ui/input-otp";
import { useCountdown } from "@/hooks/useCountdown";

interface OtpVerifyProps {
    value: string;
    onChange: (value: string) => void;
    onComplete?: (value: string) => void;
    resendAfterSeconds: number;
    onResend: () => Promise<number | void>;
    onBack: () => void;
    disabled?: boolean;
    // বদলালে OTP ঘর নতুন করে mount হয় → প্রথম ঘরে আবার focus
    resetKey?: number;
}

// OTP-এর ৬ ঘর + resend countdown + back
const OtpVerify = ({
    value,
    onChange,
    onComplete,
    resendAfterSeconds,
    onResend,
    onBack,
    disabled,
    resetKey = 0,
}: OtpVerifyProps) => {
    const { seconds, start, isRunning } = useCountdown(resendAfterSeconds);

    useEffect(() => {
        start(resendAfterSeconds);
    }, [resendAfterSeconds, start]);

    const handleResend = async () => {
        const next = await onResend();
        if (typeof next === "number") start(next);
    };

    return (
        <div className="grid gap-4">
            <InputOTP
                key={resetKey}
                value={value}
                onChange={onChange}
                onComplete={onComplete}
                disabled={disabled}
                autoFocus
            />

            <div className="flex items-center justify-between text-sm">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-3.5" /> Back
                </button>

                {isRunning ? (
                    <span className="text-muted-foreground">Resend in {seconds}s</span>
                ) : (
                    <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="h-auto p-0"
                        onClick={handleResend}
                        disabled={disabled}
                    >
                        {disabled && <Loader2 className="animate-spin" />}
                        Resend code
                    </Button>
                )}
            </div>
        </div>
    );
};

export default OtpVerify;
