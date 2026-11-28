"use client";

import * as React from "react";
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import { cn } from "@/lib/utils";
import { Button } from "./button";

const AlertDialog = (props: AlertDialogPrimitive.Root.Props) => (
    <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
);

const AlertDialogTrigger = (props: AlertDialogPrimitive.Trigger.Props) => (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
);

const AlertDialogContent = ({
    className,
    ...props
}: Omit<AlertDialogPrimitive.Popup.Props, "className"> & { className?: string }) => (
    <AlertDialogPrimitive.Portal>
        <AlertDialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <AlertDialogPrimitive.Popup
            data-slot="alert-dialog-content"
            className={cn(
                "fixed top-1/2 left-1/2 z-50 grid w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border bg-background p-5 shadow-lg outline-none transition-all duration-150 sm:p-6",
                "data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
                className,
            )}
            {...props}
        />
    </AlertDialogPrimitive.Portal>
);

const AlertDialogHeader = ({ className, ...props }: React.ComponentProps<"div">) => (
    <div className={cn("flex flex-col gap-2 text-left", className)} {...props} />
);

const AlertDialogFooter = ({ className, ...props }: React.ComponentProps<"div">) => (
    <div
        className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
        {...props}
    />
);

const AlertDialogTitle = ({
    className,
    ...props
}: Omit<AlertDialogPrimitive.Title.Props, "className"> & { className?: string }) => (
    <AlertDialogPrimitive.Title className={cn("text-lg font-semibold", className)} {...props} />
);

const AlertDialogDescription = ({
    className,
    ...props
}: Omit<AlertDialogPrimitive.Description.Props, "className"> & { className?: string }) => (
    <AlertDialogPrimitive.Description
        className={cn("text-sm text-muted-foreground", className)}
        {...props}
    />
);

// Cancel = Close + outline button
const AlertDialogCancel = ({
    className,
    children = "Cancel",
    ...props
}: Omit<AlertDialogPrimitive.Close.Props, "className"> & { className?: string }) => (
    <AlertDialogPrimitive.Close
        render={<Button variant="outline" className={className} />}
        {...props}
    >
        {children}
    </AlertDialogPrimitive.Close>
);

export {
    AlertDialog,
    AlertDialogTrigger,
    AlertDialogContent,
    AlertDialogHeader,
    AlertDialogFooter,
    AlertDialogTitle,
    AlertDialogDescription,
    AlertDialogCancel,
};
