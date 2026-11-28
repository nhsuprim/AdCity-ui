"use client";

import Image from "next/image";
import { Eye, EyeOff, ExternalLink, Image as ImageIcon, MoreVertical, Pencil, Trash2 } from "lucide-react";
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
import type { SampleAd } from "@/types";

interface SampleAdCardProps {
    sampleAd: SampleAd;
    onEdit: (ad: SampleAd) => void;
    onToggleStatus: (ad: SampleAd) => void;
    onDelete: (ad: SampleAd) => void;
}

const SampleAdCard = ({ sampleAd, onEdit, onToggleStatus, onDelete }: SampleAdCardProps) => {
    const can = useCan();
    const { t, num } = useLang();
    const canUpdate = can("SAMPLE_AD_UPDATE");
    const canDelete = can("SAMPLE_AD_DELETE");

    return (
        <Card className="gap-0 overflow-hidden py-0">
            {/* ছবি ঐচ্ছিক — না থাকলে card ছোট থাকে */}
            {sampleAd.image && (
                <div className="relative aspect-[1200/630] bg-muted">
                    <Image
                        src={sampleAd.image}
                        alt={sampleAd.title}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover"
                    />
                </div>
            )}

            <CardContent className="grid gap-2 px-4 py-4">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="truncate font-medium">{sampleAd.title}</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                            <Badge variant="outline">
                                {sampleAd.language === "BN" ? t("বাংলা", "Bangla") : "English"}
                            </Badge>
                            <Badge variant={sampleAd.isActive ? "default" : "secondary"}>
                                {sampleAd.isActive ? "Active" : "Hidden"}
                            </Badge>
                            <Badge variant="secondary">
                                {(() => {
                                    const n = sampleAd.description.split(/\r?\n/).filter((l) => l.trim()).length;
                                    return t(`${num(n)}টি নমুনা`, `${n} samples`);
                                })()}
                            </Badge>
                            <Badge variant="outline">
                                {t("ক্রম", "Order")} #{sampleAd.sortOrder}
                            </Badge>
                            {sampleAd.image && (
                                <Badge variant="outline">
                                    <ImageIcon /> {t("ছবি", "Image")}
                                </Badge>
                            )}
                        </div>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Actions" />}>
                            <MoreVertical />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            {sampleAd.isActive && (
                                <DropdownMenuItem onClick={() => window.open("/classified-ads", "_blank", "noopener")}>
                                    <ExternalLink /> {t("Site-এ দেখুন", "View on site")}
                                </DropdownMenuItem>
                            )}
                            {canUpdate && (
                                <>
                                    <DropdownMenuItem onClick={() => onEdit(sampleAd)}>
                                        <Pencil /> Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => onToggleStatus(sampleAd)}>
                                        {sampleAd.isActive ? <EyeOff /> : <Eye />}
                                        {sampleAd.isActive ? "Hide from site" : "Show on site"}
                                    </DropdownMenuItem>
                                </>
                            )}
                            {canDelete && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem variant="destructive" onClick={() => onDelete(sampleAd)}>
                                        <Trash2 /> Delete
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <p className="line-clamp-3 text-justify text-sm whitespace-pre-line text-muted-foreground">
                    {sampleAd.description}
                </p>
            </CardContent>
        </Card>
    );
};

export default SampleAdCard;
