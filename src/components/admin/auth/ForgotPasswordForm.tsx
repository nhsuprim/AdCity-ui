"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/shared/FormField";
import PasswordInput from "@/components/shared/PasswordInput";
import PasswordRules from "@/components/shared/PasswordRules";
import AuthCard from "./AuthCard";
import OtpVerify from "./OtpVerify";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { isStrongPassword } from "@/lib/constants";
import type { OtpSentResponse } from "@/types";

type Step = "email" | "reset";

const ForgotPasswordForm = () => {
    const router = useRouter();

    const [step, setStep] = useState<Step>("email");
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [resendAfter, setResendAfter] = useState(60);
    const [loading, setLoading] = useState(false);
    const [otpResetKey, setOtpResetKey] = useState(0);

    const mismatch = confirmPassword.length > 0 && confirmPassword !== newPassword;

    // ধাপ ১: email → reset OTP
    const handleSendCode = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post<OtpSentResponse>("/auth/forgot-password", { email });
            setResendAfter(res.data.resendAfterSeconds);
            setStep("reset");
            showToast.success(res.message);
        } catch (error) {
            showToast.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        setLoading(true);
        try {
            const res = await api.post<OtpSentResponse>("/auth/resend-otp", {
                email,
                purpose: "RESET_PASSWORD",
            });
            showToast.success(res.message);
            return res.data.resendAfterSeconds;
        } catch (error) {
            showToast.error(error);
        } finally {
            setLoading(false);
        }
    };

    // ধাপ ২: OTP + নতুন password
    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        if (otp.length !== 6) return showToast.error("Enter the 6-digit code");
        if (!isStrongPassword(newPassword)) return showToast.error("Password is not strong enough");
        if (mismatch) return showToast.error("Passwords do not match");

        setLoading(true);
        try {
            const res = await api.post("/auth/reset-password", { email, otp, newPassword });
            showToast.success(res.message);
            router.replace("/login");
        } catch (error) {
            setOtp("");
            showToast.error(error);
            setLoading(false);
            setOtpResetKey((k) => k + 1);
        }
    };

    if (step === "reset") {
        return (
            <AuthCard
                title="Reset password"
                description={
                    <>
                        Enter the code sent to <b className="text-foreground">{email}</b> and choose a
                        new password
                    </>
                }
            >
                <form onSubmit={handleReset} className="grid gap-4">
                    <OtpVerify
                        value={otp}
                        onChange={setOtp}
                        resendAfterSeconds={resendAfter}
                        onResend={handleResend}
                        onBack={() => setStep("email")}
                        disabled={loading}
                        resetKey={otpResetKey}
                    />

                    <FormField
                        label="New password"
                        htmlFor="newPassword"
                        hint={<PasswordRules value={newPassword} />}
                    >
                        <PasswordInput
                            id="newPassword"
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                        />
                    </FormField>

                    <FormField
                        label="Confirm password"
                        htmlFor="confirmPassword"
                        error={mismatch ? "Passwords do not match" : undefined}
                    >
                        <PasswordInput
                            id="confirmPassword"
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            aria-invalid={mismatch}
                            required
                        />
                    </FormField>

                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading && <Loader2 className="animate-spin" />}
                        Reset password
                    </Button>
                </form>
            </AuthCard>
        );
    }

    return (
        <AuthCard
            title="Forgot password?"
            description="Enter your email and we'll send you a reset code"
        >
            <form onSubmit={handleSendCode} className="grid gap-4">
                <FormField label="Email" htmlFor="email">
                    <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </FormField>

                <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="animate-spin" />}
                    Send reset code
                </Button>

                <Link
                    href="/login"
                    className="text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
                >
                    Back to login
                </Link>
            </form>
        </AuthCard>
    );
};

export default ForgotPasswordForm;
