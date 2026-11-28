import { ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SITE_NAME } from "@/lib/constants";

interface AuthCardProps {
    title: string;
    description?: React.ReactNode;
    children: React.ReactNode;
}

const AuthCard = ({ title, description, children }: AuthCardProps) => (
    <div className="flex min-h-dvh items-center justify-center bg-muted/40 px-4 py-10">
        <div className="w-full max-w-sm">
            <div className="mb-6 flex items-center justify-center gap-2 font-semibold">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <ShieldCheck className="size-4" />
                </div>
                {SITE_NAME} Admin
            </div>
            <Card>
                <CardHeader className="text-center">
                    <CardTitle className="text-xl">{title}</CardTitle>
                    {description && <CardDescription>{description}</CardDescription>}
                </CardHeader>
                <CardContent>{children}</CardContent>
            </Card>
        </div>
    </div>
);

export default AuthCard;
