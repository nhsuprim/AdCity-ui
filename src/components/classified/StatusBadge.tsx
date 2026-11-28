"use client";

import { cn } from "@/lib/utils";
import { getPaymentBadge, ORDER_STATUS, statusLabel } from "@/lib/orderStatus";
import { useLang } from "@/lib/i18n";
import type { OrderStatus, PaymentStatus } from "@/types";

const base = "inline-flex w-fit items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap";

export const OrderStatusBadge = ({ status, className }: { status: OrderStatus; className?: string }) => {
    const { lang } = useLang();
    return <span className={cn(base, ORDER_STATUS[status].className, className)}>{statusLabel(status, lang)}</span>;
};

export const PaymentBadge = ({
    status,
    trxId,
    className,
}: {
    status: PaymentStatus;
    trxId?: string | null;
    className?: string;
}) => {
    const { lang } = useLang();
    const badge = getPaymentBadge(status, trxId, lang);
    return <span className={cn(base, badge.className, className)}>{badge.label}</span>;
};
