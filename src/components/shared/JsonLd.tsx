// Google-এর structured data (rich result) — server-side HTML-এ বসে
const JsonLd = ({ data }: { data: Record<string, unknown> }) => (
    <script
        type="application/ld+json"
        // "<" escape করা যাতে description-এর লেখা script ভাঙতে না পারে
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
);

export default JsonLd;
