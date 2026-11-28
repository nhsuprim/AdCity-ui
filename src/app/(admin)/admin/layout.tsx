import type { Metadata } from "next";
import AdminShell from "@/components/admin/layout/AdminShell";

export const metadata: Metadata = {
    title: { default: "Admin", template: "%s | Admin" },
};

const AdminLayout = ({ children }: { children: React.ReactNode }) => <AdminShell>{children}</AdminShell>;

export default AdminLayout;
