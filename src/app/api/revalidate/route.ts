import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

// Backend admin কিছু বদলালে এখানে POST করে: { tags: ["sample-ads"] }
export const POST = async (req: NextRequest) => {
    const secret = req.headers.get("x-revalidate-secret");

    if (!process.env.REVALIDATE_SECRET || secret !== process.env.REVALIDATE_SECRET) {
        return NextResponse.json(
            { success: false, message: "Invalid secret", data: null },
            { status: 401 },
        );
    }

    const body = (await req.json().catch(() => null)) as { tags?: unknown } | null;
    const tags = Array.isArray(body?.tags)
        ? body.tags.filter((t): t is string => typeof t === "string" && t.length > 0)
        : [];

    if (tags.length === 0) {
        return NextResponse.json(
            { success: false, message: "tags is required", data: null },
            { status: 400 },
        );
    }

    // expire: 0 → পরের request-এই নতুন data (পুরনোটা আর দেখাবে না)
    tags.forEach((tag) => revalidateTag(tag, { expire: 0 }));

    return NextResponse.json({ success: true, message: "Revalidated", data: { tags } });
};
