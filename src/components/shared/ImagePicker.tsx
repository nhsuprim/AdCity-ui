"use client";

import { useEffect, useMemo, useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ImagePickerProps {
    // নতুন বাছাই করা file
    file: File | null;
    onFileChange: (file: File | null) => void;
    // edit-এর সময় আগের ছবি (মুছে দিলে null)
    existingUrl?: string | null;
    onRemoveExisting?: () => void;
    maxSizeMB?: number;
}

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

const ImagePicker = ({
    file,
    onFileChange,
    existingUrl,
    onRemoveExisting,
    maxSizeMB = 5,
}: ImagePickerProps) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

    // memory leak এড়াতে পুরনো preview URL মুছে দিই
    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const shownUrl = previewUrl ?? existingUrl ?? null;

    const handleSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selected = e.target.files?.[0];
        e.target.value = ""; // একই file আবার বাছাই করা যায়
        if (!selected) return;

        if (selected.size > maxSizeMB * 1024 * 1024) {
            alert(`Image must be under ${maxSizeMB}MB`);
            return;
        }
        onFileChange(selected);
    };

    const handleRemove = () => {
        if (file) onFileChange(null);
        else onRemoveExisting?.();
    };

    return (
        <div className="grid gap-2">
            <input ref={inputRef} type="file" accept={ACCEPT} hidden onChange={handleSelect} />

            {shownUrl ? (
                <div className="relative overflow-hidden rounded-md border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={shownUrl} alt="Preview" className="max-h-56 w-full object-contain bg-muted" />
                    <div className="absolute top-2 right-2 flex gap-1">
                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => inputRef.current?.click()}
                        >
                            Change
                        </Button>
                        <Button
                            type="button"
                            size="icon-sm"
                            variant="destructive"
                            onClick={handleRemove}
                            aria-label="Remove image"
                        >
                            <X />
                        </Button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-1 rounded-md border border-dashed px-4 py-6 text-sm text-muted-foreground transition-colors hover:bg-accent"
                >
                    <ImagePlus className="size-6" />
                    Click to upload image
                    <span className="text-xs">JPG, PNG, WEBP · max {maxSizeMB}MB</span>
                </button>
            )}
        </div>
    );
};

export default ImagePicker;
