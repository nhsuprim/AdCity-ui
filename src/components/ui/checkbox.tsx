"use client";

import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { CheckIcon, MinusIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const Checkbox = ({
    className,
    ...props
}: Omit<CheckboxPrimitive.Root.Props, "className"> & { className?: string }) => (
    <CheckboxPrimitive.Root
        data-slot="checkbox"
        className={cn(
            "peer flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input shadow-xs outline-none transition-shadow focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
            "data-[checked]:border-primary data-[checked]:bg-primary data-[checked]:text-primary-foreground",
            "data-[indeterminate]:border-primary data-[indeterminate]:bg-primary data-[indeterminate]:text-primary-foreground",
            className,
        )}
        {...props}
    >
        <CheckboxPrimitive.Indicator
            className="flex items-center justify-center text-current"
            render={(indicatorProps, state) => (
                <span {...indicatorProps}>
                    {state.indeterminate ? (
                        <MinusIcon className="size-3.5" />
                    ) : (
                        <CheckIcon className="size-3.5" />
                    )}
                </span>
            )}
        />
    </CheckboxPrimitive.Root>
);

export { Checkbox };
