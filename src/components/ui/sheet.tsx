"use client";

import * as React from "react";
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const Sheet = (props: SheetPrimitive.Root.Props) => <SheetPrimitive.Root data-slot="sheet" {...props} />;

const SheetTrigger = (props: SheetPrimitive.Trigger.Props) => (
    <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
);

const SheetClose = (props: SheetPrimitive.Close.Props) => (
    <SheetPrimitive.Close data-slot="sheet-close" {...props} />
);

// বাম দিক থেকে আসা panel (mobile sidebar-এর জন্য)
const SheetContent = ({
    className,
    children,
    ...props
}: Omit<SheetPrimitive.Popup.Props, "className"> & { className?: string }) => (
    <SheetPrimitive.Portal>
        <SheetPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <SheetPrimitive.Popup
            data-slot="sheet-content"
            className={cn(
                "fixed inset-y-0 left-0 z-50 flex h-full w-72 max-w-[85vw] flex-col border-r bg-background shadow-lg outline-none transition-transform duration-200",
                "data-[ending-style]:-translate-x-full data-[starting-style]:-translate-x-full",
                className,
            )}
            {...props}
        >
            {children}
            <SheetPrimitive.Close className="absolute top-4 right-4 rounded-xs opacity-70 hover:opacity-100 [&_svg]:size-4">
                <XIcon />
                <span className="sr-only">Close</span>
            </SheetPrimitive.Close>
        </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
);

const SheetTitle = ({
    className,
    ...props
}: Omit<SheetPrimitive.Title.Props, "className"> & { className?: string }) => (
    <SheetPrimitive.Title className={cn("font-semibold", className)} {...props} />
);

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetTitle };
