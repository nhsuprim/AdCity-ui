import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FormFieldProps {
    label: string;
    htmlFor?: string;
    error?: string;
    hint?: React.ReactNode;
    required?: boolean;
    className?: string;
    action?: React.ReactNode;
    children: React.ReactNode;
}

const FormField = ({
    label,
    htmlFor,
    error,
    hint,
    required,
    className,
    action,
    children,
}: FormFieldProps) => (
    <div className={cn("grid gap-2", className)}>
        <div className="flex items-center justify-between">
            <Label htmlFor={htmlFor}>
                {label}
                {required && <span className="text-destructive">*</span>}
            </Label>
            {action}
        </div>
        {children}
        {error ? (
            <p className="text-xs text-destructive">{error}</p>
        ) : hint ? (
            <div className="text-xs text-muted-foreground">{hint}</div>
        ) : null}
    </div>
);

export default FormField;
