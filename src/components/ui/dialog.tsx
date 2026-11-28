"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const Dialog = (props: DialogPrimitive.Root.Props) => (
    <DialogPrimitive.Root data-slot="dialog" {...props} />
);

const DialogTrigger = (props: DialogPrimitive.Trigger.Props) => (
    <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
);

const DialogClose = (props: DialogPrimitive.Close.Props) => (
    <DialogPrimitive.Close data-slot="dialog-close" {...props} />
);

const DialogContent = ({
    className,
    children,
    showCloseButton = true,
    ...props
}: Omit<DialogPrimitive.Popup.Props, "className"> & {
    className?: string;
    showCloseButton?: boolean;
}) => (
    <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop
            data-slot="dialog-overlay"
            className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
        />
        <DialogPrimitive.Popup
            data-slot="dialog-content"
            className={cn(
                "fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border bg-background p-5 shadow-lg outline-none transition-all duration-150 sm:p-6",
                "data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
                className,
            )}
            {...props}
        >
            {children}
            {showCloseButton && (
                <DialogPrimitive.Close className="absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 [&_svg]:size-4">
                    <XIcon />
                    <span className="sr-only">Close</span>
                </DialogPrimitive.Close>
            )}
        </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
);

const DialogHeader = ({ className, ...props }: React.ComponentProps<"div">) => (
    <div className={cn("flex flex-col gap-1.5 pr-6 text-left", className)} {...props} />
);

const DialogFooter = ({ className, ...props }: React.ComponentProps<"div">) => (
    <div
        className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
        {...props}
    />
);

const DialogTitle = ({
    className,
    ...props
}: Omit<DialogPrimitive.Title.Props, "className"> & { className?: string }) => (
    <DialogPrimitive.Title
        data-slot="dialog-title"
        className={cn("text-lg leading-none font-semibold", className)}
        {...props}
    />
);

const DialogDescription = ({
    className,
    ...props
}: Omit<DialogPrimitive.Description.Props, "className"> & { className?: string }) => (
    <DialogPrimitive.Description
        data-slot="dialog-description"
        className={cn("text-sm text-muted-foreground", className)}
        {...props}
    />
);

export {
    Dialog,
    DialogTrigger,
    DialogClose,
    DialogContent,
    DialogHeader,
    DialogFooter,
    DialogTitle,
    DialogDescription,
};
