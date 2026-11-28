import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { SITE_NAME } from "@/lib/constants";

const Brand = () => (
    <Link href="/admin" className="flex items-center gap-2 font-semibold">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-4" />
        </div>
        <span className="truncate">{SITE_NAME}</span>
    </Link>
);

export default Brand;
