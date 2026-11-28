"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FormField from "@/components/shared/FormField";
import PasswordInput from "@/components/shared/PasswordInput";
import AuthCard from "./AuthCard";
import OtpVerify from "./OtpVerify";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useAuthStore } from "@/store/auth-store";
import type { AuthUser, OtpSentResponse } from "@/types";

type Step = "credentials" | "otp";

const LoginForm = () => {
    const router = useRouter();
    const setUser = useAuthStore((s) => s.setUser);

    const [step, setStep] = useState<Step>("credentials");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [otp, setOtp] = useState("");
    const [resendAfter, setResendAfter] = useState(60);
    const [loading, setLoading] = useState(false);
    const [otpResetKey, setOtpResetKey] = useState(0);

    // ধাপ ১: email + password → OTP
    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post<OtpSentResponse>("/auth/login", { email, password });
            setResendAfter(res.data.resendAfterSeconds);
            setOtp("");
            setStep("otp");
            showToast.success(res.message);
        } catch (error) {
            showToast.error(error);
        } finally {
            setLoading(false);
        }
    };

    // ধাপ ২: OTP → cookie-তে token
    const verify = async (code: string) => {
        if (code.length !== 6 || loading) return;
        setLoading(true);
        try {
            const res = await api.post<AuthUser>("/auth/verify-otp", { email, otp: code });
            setUser(res.data);
            showToast.success(`Welcome, ${res.data.name}`);
            router.replace("/admin");
        } catch (error) {
            setOtp("");
            showToast.error(error);
            setLoading(false);
            setOtpResetKey((k) => k + 1);
        }
    };

    const handleResend = async () => {
        setLoading(true);
        try {
            const res = await api.post<OtpSentResponse>("/auth/resend-otp", {
                email,
                purpose: "LOGIN",
            });
            showToast.success(res.message);
            return res.data.resendAfterSeconds;
        } catch (error) {
            showToast.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (step === "otp") {
        return (
            <AuthCard
                title="Verify it's you"
                description={
                    <>
                        Enter the 6-digit code sent to <b className="text-foreground">{email}</b>
                    </>
                }
            >
                <form
                    className="grid gap-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        verify(otp);
                    }}
                >
                    <OtpVerify
                        value={otp}
                        onChange={setOtp}
                        onComplete={verify}
                        resendAfterSeconds={resendAfter}
                        onResend={handleResend}
                        onBack={() => setStep("credentials")}
                        disabled={loading}
                        resetKey={otpResetKey}
                    />
                    <Button type="submit" className="w-full" disabled={loading || otp.length !== 6}>
                        {loading && <Loader2 className="animate-spin" />}
                        Verify & Login
                    </Button>
                </form>
            </AuthCard>
        );
    }

    return (
        <AuthCard title="Welcome back" description="Login to your admin account">
            <form onSubmit={handleLogin} className="grid gap-4">
                <FormField label="Email" htmlFor="email">
                    <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        placeholder="admin@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </FormField>

                <FormField
                    label="Password"
                    htmlFor="password"
                    action={
                        <Link
                            href="/forgot-password"
                            className="text-xs text-muted-foreground underline-offset-4 hover:underline"
                        >
                            Forgot password?
                        </Link>
                    }
                >
                    <PasswordInput
                        id="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </FormField>

                <Button type="submit" className="w-full" disabled={loading}>
                    {loading && <Loader2 className="animate-spin" />}
                    Continue
                </Button>
            </form>
        </AuthCard>
    );
};

export default LoginForm;
