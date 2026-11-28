"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ApiMeta } from "@/types";

interface PaginationProps {
    meta?: ApiMeta;
    onPageChange: (page: number) => void;
}

const Pagination = ({ meta, onPageChange }: PaginationProps) => {
    if (!meta || !meta.totalPages || meta.totalPages <= 1) return null;

    const { page, totalPages, total } = meta;

    return (
        <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages} · {total} total
            </p>
            <div className="flex gap-2">
                <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => onPageChange(page - 1)}
                >
                    <ChevronLeft /> Prev
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => onPageChange(page + 1)}
                >
                    Next <ChevronRight />
                </Button>
            </div>
        </div>
    );
};

export default Pagination;
