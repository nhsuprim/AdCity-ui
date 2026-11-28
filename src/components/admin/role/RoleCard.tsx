"use client";

import { Lock, Pencil, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuthStore, useCan } from "@/store/auth-store";
import type { Role } from "@/types";

interface RoleCardProps {
    role: Role;
    onEdit: (role: Role) => void;
    onDelete: (role: Role) => void;
}

const MAX_CHIPS = 6;

const RoleCard = ({ role, onEdit, onDelete }: RoleCardProps) => {
    const can = useCan();
    const me = useAuthStore((s) => s.user);

    const isOwnRole = me?.type !== "SUPER_ADMIN" && me?.role?.id === role.id;
    const canEdit = can("ROLE_UPDATE") && !role.isSystem && !isOwnRole;
    const canDelete = can("ROLE_DELETE") && !role.isSystem;

    const extra = role.permissions.length - MAX_CHIPS;

    return (
        <Card className="gap-3 py-4">
            <CardContent className="grid gap-3 px-4">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate font-medium">
                            {role.isSystem && <Lock className="size-3.5 text-muted-foreground" />}
                            {role.name}
                        </p>
                        {role.description && (
                            <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                                {role.description}
                            </p>
                        )}
                    </div>
                    <div className="flex shrink-0 gap-1">
                        {canEdit && (
                            <Button variant="ghost" size="icon-sm" onClick={() => onEdit(role)} aria-label="Edit role">
                                <Pencil />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-destructive hover:text-destructive"
                                onClick={() => onDelete(role)}
                                aria-label="Delete role"
                            >
                                <Trash2 />
                            </Button>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {role.permissions.length === 0 ? (
                        <span className="text-xs text-muted-foreground">No permissions</span>
                    ) : (
                        <>
                            {role.permissions.slice(0, MAX_CHIPS).map((p) => (
                                <Badge key={p.id} variant="outline" className="font-normal">
                                    {p.name}
                                </Badge>
                            ))}
                            {extra > 0 && <Badge variant="secondary">+{extra} more</Badge>}
                        </>
                    )}
                </div>

                <div className="flex items-center justify-between border-t pt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                        <Users className="size-3.5" /> {role._count.users} staff
                    </span>
                    <span>{role.permissions.length} permissions</span>
                </div>
            </CardContent>
        </Card>
    );
};

export default RoleCard;
