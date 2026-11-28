"use client";

import { useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { useLang } from "@/lib/i18n";

// ---------------- সংযুক্ত ফাইল ----------------
// Cloudinary PDF-এর public link খুলতে দেয় না — তাই API থেকে ১০ মিনিটের signed link এনে খোলা

const AttachedFile = ({ orderId, fileName }: { orderId: string; fileName: string | null }) => {
    const { t } = useLang();
    const [opening, setOpening] = useState(false);

    const openFile = async () => {
        // await-এর আগেই tab খোলা — নইলে browser popup আটকে দেয়
        const tab = window.open("", "_blank");
        setOpening(true);
        try {
            const res = await api.get<{ url: string }>(`/classified-orders/admin/${orderId}/file`);
            if (tab) tab.location.href = res.data.url;
            else window.location.href = res.data.url;
        } catch (error) {
            tab?.close();
            showToast.error(error);
        } finally {
            setOpening(false);
        }
    };

    return (
        <button
            type="button"
            onClick={openFile}
            disabled={opening}
            className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm hover:bg-accent disabled:opacity-60"
        >
            {opening ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
            {fileName ?? t("সংযুক্ত ফাইল", "Attached file")}
            <Download className="size-4 text-muted-foreground" />
        </button>
    );
};

export default AttachedFile;
