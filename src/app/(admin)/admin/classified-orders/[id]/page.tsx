import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import OrderDetail from "@/components/admin/classified-order/OrderDetail";

// useParams() ব্যবহার হয় — Cache Components-এ Suspense-এর ভেতরে রাখতে হয়
const page = () => (
    <Suspense
        fallback={
            <div className="grid gap-3">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-64 w-full" />
            </div>
        }
    >
        <OrderDetail />
    </Suspense>
);

export default page;
