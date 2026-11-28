"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardList, FileText, Plus, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DateInput from "@/components/shared/DateInput";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PageHeader from "@/components/shared/PageHeader";
import PermissionGate from "@/components/shared/PermissionGate";
import EmptyState from "@/components/shared/EmptyState";
import Pagination from "@/components/shared/Pagination";
import { OrderStatusBadge, PaymentBadge } from "@/components/classified/StatusBadge";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { formatBnDateTime, getOrderStatusItems } from "@/lib/orderStatus";
import { useDebounce } from "@/hooks/useDebounce";
import { useCan } from "@/store/auth-store";
import type { ApiMeta, ClassifiedOrderListItem, Newspaper, OrderStats } from "@/types";

const ALL = "ALL";

const emptyFilters = { status: ALL, payment: ALL, newspaperId: ALL, from: "", to: "" };

const page = () => {
    const router = useRouter();
    const can = useCan();
    const canView = can("CLASSIFIED_ORDER_VIEW");
    const canCreate = can("CLASSIFIED_ORDER_CREATE");

    const [orders, setOrders] = useState<ClassifiedOrderListItem[]>([]);
    const [meta, setMeta] = useState<ApiMeta>();
    const [stats, setStats] = useState<OrderStats | null>(null);
    const [newspapers, setNewspapers] = useState<{ value: string; label: string }[]>([]);
    const { t, num, lang } = useLang();

    // filter-এর লেখা ভাষা অনুযায়ী
    const STATUS_FILTER = [{ value: ALL, label: t("সব অবস্থা", "All statuses") }, ...getOrderStatusItems(lang)];
    // "AWAITING" = TrxID দিয়েছে কিন্তু এখনো PAID হয়নি
    const PAYMENT_FILTER = [
        { value: ALL, label: t("সব পেমেন্ট", "All payments") },
        { value: "UNPAID", label: t("অপরিশোধিত", "Unpaid") },
        { value: "AWAITING", label: t("যাচাই বাকি", "Awaiting verification") },
        { value: "PAID", label: t("পরিশোধিত", "Paid") },
    ];
    const newspaperItems = [{ value: ALL, label: t("সব পত্রিকা", "All newspapers") }, ...newspapers];

    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const debouncedSearch = useDebounce(search);

    // কোন filter-এর data লোড হয়েছে — filter বদলালে আপনা-আপনি loading
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const queryKey = JSON.stringify({ debouncedSearch, filters, page });
    const loading = loadedKey !== queryKey;

    const updateFilter = (key: keyof typeof emptyFilters, value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
        setPage(1);
    };

    const resetFilters = () => {
        setSearch("");
        setFilters(emptyFilters);
        setPage(1);
    };

    const hasFilter = Boolean(search) || JSON.stringify(filters) !== JSON.stringify(emptyFilters);

    // পত্রিকার list (filter-এর জন্য) আর সংখ্যা — একবার
    useEffect(() => {
        if (!canView) return;
        api.get<OrderStats>("/classified-orders/admin/stats")
            .then((res) => setStats(res.data))
            .catch(() => undefined);
        api.get<Newspaper[]>("/newspapers/admin/all")
            .then((res) =>
                setNewspapers((Array.isArray(res.data) ? res.data : []).map((n) => ({ value: n.id, label: n.name }))),
            )
            .catch(() => undefined);
    }, [canView]);

    useEffect(() => {
        if (!canView) return;
        let ignore = false;

        api.get<ClassifiedOrderListItem[]>("/classified-orders/admin", {
            query: {
                search: debouncedSearch,
                status: filters.status === ALL ? undefined : filters.status,
                paymentStatus: filters.payment === ALL || filters.payment === "AWAITING" ? undefined : filters.payment,
                trx: filters.payment === "AWAITING" ? "SUBMITTED" : undefined,
                newspaperId: filters.newspaperId === ALL ? undefined : filters.newspaperId,
                from: filters.from || undefined,
                to: filters.to || undefined,
                page,
                limit: 20,
            },
        })
            .then((res) => {
                if (ignore) return;
                setOrders(Array.isArray(res.data) ? res.data : []);
                setMeta(res.meta);
            })
            .catch((error) => !ignore && showToast.error(error))
            .finally(() => !ignore && setLoadedKey(queryKey));

        return () => {
            ignore = true;
        };
    }, [queryKey, canView]);

    // উপরের সংখ্যার কার্ড — click করলে সেই filter
    const statCards = [
        { label: t("মোট অর্ডার", "Total orders"), value: stats?.total, onClick: resetFilters },
        { label: t("নতুন", "New"), value: stats?.newOrders, onClick: () => updateFilter("status", "NEW") },
        {
            label: t("যাচাই বাকি", "Awaiting verification"),
            value: stats?.awaitingVerify,
            onClick: () => updateFilter("payment", "AWAITING"),
            highlight: true,
        },
        { label: t("অপরিশোধিত", "Unpaid"), value: stats?.unpaid, onClick: () => updateFilter("payment", "UNPAID") },
        { label: t("পরিশোধিত", "Paid"), value: stats?.paid, onClick: () => updateFilter("payment", "PAID") },
    ];

    const openOrder = (id: string) => router.push(`/admin/classified-orders/${id}`);

    return (
        <PermissionGate permission="CLASSIFIED_ORDER_VIEW">
            <div className="grid gap-5">
                <PageHeader
                    title={t("Classified অর্ডার", "Classified orders")}
                    description={t(
                        "গ্রাহকের জমা দেওয়া শ্রেণীভুক্ত বিজ্ঞাপন — click করলে বিস্তারিত।",
                        "Classified ads submitted by customers — click a row for details.",
                    )}
                    action={
                        canCreate && (
                            <Link
                                href="/admin/classified-orders/new"
                                className="inline-flex h-9 w-fit items-center gap-1.5 rounded-md bg-brand px-4 text-sm font-medium text-brand-foreground hover:bg-brand-hover"
                            >
                                <Plus className="size-4" /> {t("নতুন অর্ডার", "New order")}
                            </Link>
                        )
                    }
                />

                {/* সংখ্যা */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {statCards.map((c) => (
                        <button
                            key={c.label}
                            type="button"
                            onClick={c.onClick}
                            className={cn(
                                "rounded-lg border bg-card p-3 text-left transition-colors hover:bg-accent",
                                c.highlight && (c.value ?? 0) > 0 && "border-amber-300 bg-amber-50",
                            )}
                        >
                            <p className="text-xs text-muted-foreground">{c.label}</p>
                            {stats ? (
                                <p className="text-xl font-semibold">{num(c.value ?? 0)}</p>
                            ) : (
                                <Skeleton className="mt-1 h-6 w-10" />
                            )}
                        </button>
                    ))}
                </div>

                {/* Filter */}
                <div className="grid gap-3 rounded-lg border bg-card p-3">
                    <div className="relative">
                        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder={t(
                                "অর্ডার নম্বর, ফোন, নাম, ইমেইল বা TrxID দিয়ে খুঁজুন",
                                "Search by order number, phone, name, email or TrxID",
                            )}
                            className="pl-9"
                        />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                        <Select
                            items={STATUS_FILTER}
                            value={filters.status}
                            onValueChange={(v) => updateFilter("status", (v as string) ?? ALL)}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {STATUS_FILTER.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select
                            items={PAYMENT_FILTER}
                            value={filters.payment}
                            onValueChange={(v) => updateFilter("payment", (v as string) ?? ALL)}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {PAYMENT_FILTER.map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                        {s.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select
                            items={newspaperItems}
                            value={filters.newspaperId}
                            onValueChange={(v) => updateFilter("newspaperId", (v as string) ?? ALL)}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {newspaperItems.map((n) => (
                                    <SelectItem key={n.value} value={n.value}>
                                        {n.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto]">
                        <div className="flex items-center gap-1.5">
                            <Label htmlFor="f-from" className="shrink-0 text-xs text-muted-foreground">
                                {t("থেকে", "From")}
                            </Label>
                            <DateInput
                                id="f-from"
                                value={filters.from}
                                onChange={(e) => updateFilter("from", e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-1.5">
                            <Label htmlFor="f-to" className="shrink-0 text-xs text-muted-foreground">
                                {t("পর্যন্ত", "To")}
                            </Label>
                            <DateInput
                                id="f-to"
                                value={filters.to}
                                onChange={(e) => updateFilter("to", e.target.value)}
                            />
                        </div>
                        <Button
                            variant="outline"
                            onClick={resetFilters}
                            disabled={!hasFilter}
                            className="col-span-2 sm:col-span-1"
                        >
                            <RotateCcw /> Reset
                        </Button>
                    </div>
                </div>

                {loading ? (
                    <div className="grid gap-2">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-14 w-full" />
                        ))}
                    </div>
                ) : orders.length === 0 ? (
                    <EmptyState
                        icon={ClipboardList}
                        title={t("কোনো অর্ডার পাওয়া যায়নি", "No orders found")}
                        description={
                            hasFilter
                                ? t("Filter বদলে দেখুন।", "Try changing the filters.")
                                : t(
                                      "গ্রাহক বিজ্ঞাপন জমা দিলে এখানে দেখাবে।",
                                      "Orders appear here when customers submit ads.",
                                  )
                        }
                    />
                ) : (
                    <>
                        {/* Desktop: table */}
                        <div className="hidden overflow-x-auto rounded-lg border md:block">
                            <table className="w-full text-sm">
                                <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                                    <tr>
                                        <th className="px-3 py-2.5 font-medium">{t("অর্ডার", "Order")}</th>
                                        <th className="px-3 py-2.5 font-medium">{t("গ্রাহক", "Customer")}</th>
                                        <th className="px-3 py-2.5 font-medium">
                                            {t("পত্রিকা / শিরোনাম", "Newspaper / title")}
                                        </th>
                                        <th className="px-3 py-2.5 text-right font-medium">{t("মূল্য", "Price")}</th>
                                        <th className="px-3 py-2.5 font-medium">{t("পেমেন্ট", "Payment")}</th>
                                        <th className="px-3 py-2.5 font-medium">{t("অবস্থা", "Status")}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {orders.map((o) => (
                                        <tr
                                            key={o.id}
                                            onClick={() => openOrder(o.id)}
                                            className="cursor-pointer transition-colors hover:bg-accent/60"
                                        >
                                            <td className="px-3 py-2.5">
                                                <Link
                                                    href={`/admin/classified-orders/${o.id}`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="font-mono font-semibold hover:underline"
                                                >
                                                    {o.orderNumber}
                                                </Link>
                                                {o.source === "ADMIN" && (
                                                    <span className="ml-1.5 rounded bg-violet-100 px-1.5 py-0.5 align-middle font-sans text-[10px] font-medium text-violet-700">
                                                        Admin
                                                    </span>
                                                )}
                                                <p className="text-xs text-muted-foreground">
                                                    {formatBnDateTime(o.createdAt, lang)}
                                                </p>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <p>{o.name || "—"}</p>
                                                <p className="text-xs text-muted-foreground">{o.phone}</p>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <p>{o.newspaperName}</p>
                                                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                                    {o.adTitle} · {num(o.wordCount)} {t("শব্দ", "words")}
                                                    {o.fileUrl && (
                                                        <FileText
                                                            className="size-3"
                                                            aria-label={t("ফাইল আছে", "Has file")}
                                                        />
                                                    )}
                                                </p>
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-semibold">
                                                {num(o.totalAmount)} ৳
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <PaymentBadge status={o.paymentStatus} trxId={o.bkashTrxId} />
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <OrderStatusBadge status={o.status} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile: card */}
                        <div className="grid gap-2 md:hidden">
                            {orders.map((o) => (
                                <Link
                                    key={o.id}
                                    href={`/admin/classified-orders/${o.id}`}
                                    className="grid gap-2 rounded-lg border bg-card p-3 hover:bg-accent/60"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="font-mono font-semibold">
                                                {o.orderNumber}
                                                {o.source === "ADMIN" && (
                                                    <span className="ml-1.5 rounded bg-violet-100 px-1.5 py-0.5 align-middle font-sans text-[10px] font-medium text-violet-700">
                                                        Admin
                                                    </span>
                                                )}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatBnDateTime(o.createdAt, lang)}
                                            </p>
                                        </div>
                                        <p className="font-semibold">{num(o.totalAmount)} ৳</p>
                                    </div>
                                    <p className="text-sm">
                                        {o.newspaperName} · {o.adTitle}
                                    </p>
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs text-muted-foreground">
                                            {o.name || "—"} · {o.phone}
                                        </p>
                                        <div className="flex gap-1">
                                            <PaymentBadge status={o.paymentStatus} trxId={o.bkashTrxId} />
                                            <OrderStatusBadge status={o.status} />
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </>
                )}

                <Pagination meta={meta} onPageChange={setPage} />
            </div>
        </PermissionGate>
    );
};

export default page;
