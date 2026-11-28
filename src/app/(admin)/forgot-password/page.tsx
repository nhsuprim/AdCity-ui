import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/admin/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot Password" };

const ForgotPasswordPage = () => <ForgotPasswordForm />;

export default ForgotPasswordPage;
