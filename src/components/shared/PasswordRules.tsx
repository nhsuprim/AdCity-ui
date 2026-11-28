import { Check, X } from "lucide-react";
import { PASSWORD_RULES } from "@/lib/constants";
import { cn } from "@/lib/utils";

// নতুন password টাইপ করার সময় কোন নিয়ম পূরণ হলো দেখায়
const PasswordRules = ({ value }: { value: string }) => {
    if (!value) return null;

    return (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            {PASSWORD_RULES.map((rule) => {
                const ok = rule.test(value);
                return (
                    <li
                        key={rule.label}
                        className={cn(
                            "flex items-center gap-1",
                            ok ? "text-success" : "text-muted-foreground",
                        )}
                    >
                        {ok ? <Check className="size-3" /> : <X className="size-3" />}
                        {rule.label}
                    </li>
                );
            })}
        </ul>
    );
};

export default PasswordRules;
