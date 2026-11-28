"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import PermissionGate from "@/components/shared/PermissionGate";
import AdminOrderForm from "@/components/admin/classified-order/AdminOrderForm";
import { useLang } from "@/lib/i18n";

const page = () => {
    const { t } = useLang();
    return (
        <PermissionGate permission="CLASSIFIED_ORDER_CREATE">
            <div className="grid gap-5">
                <Link
                    href="/admin/classified-orders"
                    className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" /> {t("সব অর্ডার", "All orders")}
                </Link>
                <PageHeader
                    title={t("নতুন অর্ডার (Admin)", "New order (admin)")}
                    description={t(
                        "ফোনে বা অফিসে নেওয়া বিজ্ঞাপন নিজে যোগ করুন — শিরোনাম, মূল্য, অবস্থা সব নিজে ঠিক করা যায়।",
                        "Add ads taken by phone or at the office — set the title, price and status yourself.",
                    )}
                />
                <AdminOrderForm />
            </div>
        </PermissionGate>
    );
};

export default page;
