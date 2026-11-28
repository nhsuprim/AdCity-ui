"use client";

// shadcn (Base UI) accordion-এর মতো একই API — test-এর জন্য stand-in
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const Accordion = ({ className, ...props }: Omit<AccordionPrimitive.Root.Props, "className"> & { className?: string }) => (
    <AccordionPrimitive.Root data-slot="accordion" className={cn("flex w-full flex-col", className)} {...props} />
);

const AccordionItem = ({ className, ...props }: Omit<AccordionPrimitive.Item.Props, "className"> & { className?: string }) => (
    <AccordionPrimitive.Item data-slot="accordion-item" className={cn("not-last:border-b", className)} {...props} />
);

const AccordionTrigger = ({ className, children, ...props }: Omit<AccordionPrimitive.Trigger.Props, "className"> & { className?: string }) => (
    <AccordionPrimitive.Header className="flex">
        <AccordionPrimitive.Trigger
            data-slot="accordion-trigger"
            className={cn(
                "group/accordion-trigger flex flex-1 items-start justify-between gap-4 rounded-md py-4 text-left text-sm font-medium transition-all outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
                className,
            )}
            {...props}
        >
            {children}
            <ChevronDownIcon className="pointer-events-none size-4 shrink-0 translate-y-0.5 transition-transform duration-200 group-data-[panel-open]/accordion-trigger:rotate-180" />
        </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
);

const AccordionContent = ({ className, children, ...props }: Omit<AccordionPrimitive.Panel.Props, "className"> & { className?: string }) => (
    <AccordionPrimitive.Panel
        data-slot="accordion-content"
        className="h-(--accordion-panel-height) overflow-hidden text-sm transition-[height] ease-out data-[ending-style]:h-0 data-[starting-style]:h-0"
        {...props}
    >
        <div className={cn("pt-0 pb-4", className)}>{children}</div>
    </AccordionPrimitive.Panel>
);

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
