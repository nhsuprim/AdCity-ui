"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Base UI Select: Root-এ `items` দিলে SelectValue নিজেই label দেখায়
const Select = SelectPrimitive.Root;

const SelectValue = ({
    className,
    ...props
}: Omit<SelectPrimitive.Value.Props, "className"> & { className?: string }) => (
    <SelectPrimitive.Value data-slot="select-value" className={cn("truncate", className)} {...props} />
);

const SelectTrigger = ({
    className,
    children,
    ...props
}: Omit<SelectPrimitive.Trigger.Props, "className"> & { className?: string }) => (
    <SelectPrimitive.Trigger
        data-slot="select-trigger"
        className={cn(
            "flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-muted-foreground",
            className,
        )}
        {...props}
    >
        {children}
        <SelectPrimitive.Icon>
            <ChevronDownIcon className="size-4 opacity-50" />
        </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
);

const SelectContent = ({
    className,
    children,
    ...props
}: Omit<SelectPrimitive.Popup.Props, "className"> & { className?: string }) => (
    <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
            sideOffset={4}
            alignItemWithTrigger={false}
            className="z-50 outline-none"
        >
            <SelectPrimitive.Popup
                data-slot="select-content"
                className={cn(
                    "max-h-(--available-height) min-w-(--anchor-width) overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md transition-[opacity,transform] duration-100 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
                    className,
                )}
                {...props}
            >
                <SelectPrimitive.List>{children}</SelectPrimitive.List>
            </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
);

const SelectItem = ({
    className,
    children,
    ...props
}: Omit<SelectPrimitive.Item.Props, "className"> & { className?: string }) => (
    <SelectPrimitive.Item
        data-slot="select-item"
        className={cn(
            "relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground",
            className,
        )}
        {...props}
    >
        <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
        <SelectPrimitive.ItemIndicator className="absolute right-2 flex size-3.5 items-center justify-center">
            <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
);

export { Select, SelectValue, SelectTrigger, SelectContent, SelectItem };
