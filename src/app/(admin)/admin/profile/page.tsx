import type { Metadata } from "next";
import PageHeader from "@/components/shared/PageHeader";
import ProfileForm from "@/components/admin/profile/ProfileForm";
import ChangePasswordForm from "@/components/admin/profile/ChangePasswordForm";

export const metadata: Metadata = { title: "Profile" };

const ProfilePage = () => (
    <div className="grid gap-5">
        <PageHeader title="Profile & security" description="Manage your account and password." />
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
            <ProfileForm />
            <ChangePasswordForm />
        </div>
    </div>
);

export default ProfilePage;
