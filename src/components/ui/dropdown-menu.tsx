"use client";

import * as React from "react";
import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { cn } from "@/lib/utils";

const DropdownMenu = (props: MenuPrimitive.Root.Props) => (
    <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />
);

const DropdownMenuTrigger = (props: MenuPrimitive.Trigger.Props) => (
    <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
);

const DropdownMenuContent = ({
    className,
    align = "end",
    sideOffset = 4,
    ...props
}: Omit<MenuPrimitive.Popup.Props, "className"> & {
    className?: string;
    align?: MenuPrimitive.Positioner.Props["align"];
    sideOffset?: number;
}) => (
    <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner className="z-50 outline-none" align={align} sideOffset={sideOffset}>
            <MenuPrimitive.Popup
                data-slot="dropdown-menu-content"
                className={cn(
                    "min-w-40 overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md outline-none transition-[opacity,transform] duration-100 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
                    className,
                )}
                {...props}
            />
        </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
);

const DropdownMenuItem = ({
    className,
    variant = "default",
    ...props
}: Omit<MenuPrimitive.Item.Props, "className"> & {
    className?: string;
    variant?: "default" | "destructive";
}) => (
    <MenuPrimitive.Item
        data-slot="dropdown-menu-item"
        className={cn(
            "relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0",
            variant === "destructive" &&
                "text-destructive data-[highlighted]:bg-destructive/10 data-[highlighted]:text-destructive",
            className,
        )}
        {...props}
    />
);

const DropdownMenuSeparator = ({ className, ...props }: React.ComponentProps<"div">) => (
    <div role="separator" className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />
);

const DropdownMenuLabel = ({ className, ...props }: React.ComponentProps<"div">) => (
    <div className={cn("px-2 py-1.5 text-sm font-medium", className)} {...props} />
);

export {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuLabel,
};
