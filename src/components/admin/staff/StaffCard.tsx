"use client";

import { Ban, CheckCircle2, KeyRound, Mail, MoreVertical, Pencil, Phone, Trash2 } from "lucide-react";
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
import { useAuthStore, useCan } from "@/store/auth-store";
import { formatDateTime, getInitials } from "@/lib/utils";
import type { Staff } from "@/types";

interface StaffCardProps {
    staff: Staff;
    onEdit: (staff: Staff) => void;
    onResetPassword: (staff: Staff) => void;
    onToggleStatus: (staff: Staff) => void;
    onDelete: (staff: Staff) => void;
}

// Mobile-first: table-এর বদলে card
const StaffCard = ({ staff, onEdit, onResetPassword, onToggleStatus, onDelete }: StaffCardProps) => {
    const can = useCan();
    const me = useAuthStore((s) => s.user);

    const isSuperAdmin = staff.type === "SUPER_ADMIN";
    const isSelf = me?.id === staff.id;
    const canUpdate = can("STAFF_UPDATE") && !isSuperAdmin && !isSelf;
    const canDelete = can("STAFF_DELETE") && !isSuperAdmin && !isSelf;
    const isBlocked = staff.status === "BLOCKED";

    return (
        <Card className="gap-3 py-4">
            <CardContent className="grid gap-3 px-4">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold">
                        {getInitials(staff.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                            {staff.name}
                            {isSelf && <span className="text-muted-foreground"> (you)</span>}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                            {isSuperAdmin ? (
                                <Badge>Super Admin</Badge>
                            ) : (
                                <Badge variant="secondary">{staff.role?.name ?? "No role"}</Badge>
                            )}
                            <Badge variant={isBlocked ? "destructive" : "success"}>
                                {isBlocked ? "Blocked" : "Active"}
                            </Badge>
                        </div>
                    </div>

                    {(canUpdate || canDelete) && (
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                render={<Button variant="ghost" size="icon-sm" aria-label="Actions" />}
                            >
                                <MoreVertical />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                {canUpdate && (
                                    <>
                                        <DropdownMenuItem onClick={() => onEdit(staff)}>
                                            <Pencil /> Edit / assign role
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => onResetPassword(staff)}>
                                            <KeyRound /> Reset password
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => onToggleStatus(staff)}>
                                            {isBlocked ? <CheckCircle2 /> : <Ban />}
                                            {isBlocked ? "Activate" : "Block"}
                                        </DropdownMenuItem>
                                    </>
                                )}
                                {canDelete && (
                                    <>
                                        {canUpdate && <DropdownMenuSeparator />}
                                        <DropdownMenuItem variant="destructive" onClick={() => onDelete(staff)}>
                                            <Trash2 /> Delete
                                        </DropdownMenuItem>
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>

                <div className="grid gap-1.5 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2 truncate">
                        <Mail className="size-3.5 shrink-0" /> {staff.email}
                    </p>
                    {staff.phone && (
                        <p className="flex items-center gap-2">
                            <Phone className="size-3.5 shrink-0" /> {staff.phone}
                        </p>
                    )}
                </div>

                <p className="border-t pt-2 text-xs text-muted-foreground">
                    Last login: {formatDateTime(staff.lastLoginAt)}
                </p>
            </CardContent>
        </Card>
    );
};

export default StaffCard;
