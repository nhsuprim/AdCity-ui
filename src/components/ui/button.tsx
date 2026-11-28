"use client";

import * as React from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { type VariantProps } from "class-variance-authority";
import { buttonVariants } from "./button-variants";
import { cn } from "@/lib/utils";

type ButtonProps = Omit<ButtonPrimitive.Props, "className"> &
    VariantProps<typeof buttonVariants> & { className?: string };

const Button = ({ className, variant, size, ...props }: ButtonProps) => (
    <ButtonPrimitive
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
    />
);

export { Button, buttonVariants };
