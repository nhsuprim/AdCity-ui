"use client";

import { Eye, EyeOff, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCan } from "@/store/auth-store";
import { useLang } from "@/lib/i18n";
import type { Newspaper } from "@/types";

interface NewspaperCardProps {
    newspaper: Newspaper;
    onEdit: (n: Newspaper) => void;
    onToggleStatus: (n: Newspaper) => void;
    onDelete: (n: Newspaper) => void;
}

const NewspaperCard = ({ newspaper, onEdit, onToggleStatus, onDelete }: NewspaperCardProps) => {
    const can = useCan();
    const { t, num } = useLang();
    const canUpdate = can("NEWSPAPER_UPDATE");
    const canDelete = can("NEWSPAPER_DELETE");

    const rows = [
        {
            label: t(`প্রথম ${num(newspaper.baseWords)} শব্দ`, `First ${num(newspaper.baseWords)} words`),
            value: `${num(newspaper.basePrice)} ${t("টাকা", "Tk")}`,
        },
        {
            label: t("পরবর্তী প্রতি শব্দ", "Each extra word"),
            value: `${num(newspaper.extraWordPrice)} ${t("টাকা", "Tk")}`,
        },
        { label: t("ভ্যাট", "VAT"), value: newspaper.vatPercent ? `${num(newspaper.vatPercent)}%` : t("নেই", "None") },
        { label: t("সর্বোচ্চ শব্দ", "Maximum words"), value: num(newspaper.maxWords) },
    ];

    return (
        <Card className="gap-3 py-4">
            <CardContent className="grid gap-3 px-4">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="truncate font-semibold">{newspaper.name}</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                            <Badge variant={newspaper.isActive ? "default" : "secondary"}>
                                {newspaper.isActive ? "Active" : "Hidden"}
                            </Badge>
                            <Badge variant="outline">
                                {t("ক্রম", "Order")} #{newspaper.sortOrder}
                            </Badge>
                        </div>
                    </div>

                    {(canUpdate || canDelete) && (
                        <DropdownMenu>
                            <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Actions" />}>
                                <MoreVertical />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                {canUpdate && (
                                    <>
                                        <DropdownMenuItem onClick={() => onEdit(newspaper)}>
                                            <Pencil /> Edit
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => onToggleStatus(newspaper)}>
                                            {newspaper.isActive ? <EyeOff /> : <Eye />}
                                            {newspaper.isActive ? "Hide from form" : "Show in form"}
                                        </DropdownMenuItem>
                                    </>
                                )}
                                {canDelete && (
                                    <>
                                        {canUpdate && <DropdownMenuSeparator />}
                                        <DropdownMenuItem variant="destructive" onClick={() => onDelete(newspaper)}>
                                            <Trash2 /> Delete
                                        </DropdownMenuItem>
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>

                <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-md bg-muted/50 p-3 text-sm">
                    {rows.map((r) => (
                        <div key={r.label} className="contents">
                            <dt className="text-muted-foreground">{r.label}</dt>
                            <dd className="text-right font-medium">{r.value}</dd>
                        </div>
                    ))}
                </dl>
            </CardContent>
        </Card>
    );
};

export default NewspaperCard;
