import type { Metadata } from "next";

// Admin অংশ search engine-এ index হবে না
export const metadata: Metadata = {
    robots: { index: false, follow: false },
};

const AdminGroupLayout = ({ children }: { children: React.ReactNode }) => <>{children}</>;

export default AdminGroupLayout;
