import type { Metadata } from "next";
import LoginForm from "@/components/admin/auth/LoginForm";

export const metadata: Metadata = { title: "Admin Login" };

const LoginPage = () => <LoginForm />;

export default LoginPage;
