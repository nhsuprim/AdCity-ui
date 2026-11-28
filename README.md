# UI — Admin Panel

Next.js 16 (App Router, Turbopack) · TypeScript · Tailwind CSS v4 · shadcn-style components (Base UI) · zustand · react-toastify · lucide-react

## চালানো

```bash
npm install
cp .env.example .env.local   # NEXT_PUBLIC_API_URL বসান
npm run dev                  # http://localhost:3000/login
```

## Public pages (SEO)
| Path | কী আছে |
|---|---|
| `/classified-ads` | সব শ্রেণীভুক্ত বিজ্ঞাপন (accordion), CollectionPage + Breadcrumb JSON-LD |
| `/classified-ads/[slug]` | একটা বিভাগ (যেমন `/classified-ads/বাড়ি-ভাড়া`), নিজস্ব title/description/canonical/og:image |
| `/sitemap.xml` | সব public URL — Google Search Console-এ submit করুন |
| `/robots.txt` | `/admin`, `/login`, `/api` বাদ |

- Data server-side cache হয় (`"use cache"` + `cacheTag`)। Admin কিছু বদলালে backend `/api/revalidate` ডাকে — page সাথে সাথে আপডেট।
- লুকানো/মোছা বিজ্ঞাপনের page সত্যিকারের **404 + noindex** দেয়।
- ছবি `next/image` + Cloudinary loader — Cloudinary নিজেই resize/webp করে, server-এ চাপ পড়ে না।

## Tracking (Meta Ads / GTM)
`.env.local`-এ `NEXT_PUBLIC_META_PIXEL_ID` আর/অথবা `NEXT_PUBLIC_GTM_ID` দিন — খালি থাকলে কিছুই লোড হয় না। Tracking শুধু public site-এ (admin-এর visit যায় না)।

- **PageView** — প্রতি page-এ (client navigation সহ)
- **ViewContent** — `/classified-ads` আর প্রতিটা detail page-এ (`content_name`, `content_ids`)
- নতুন event: `trackEvent("Lead", {...})` (`lib/track.ts`) — Pixel আর GTM `dataLayer` দুটোতেই একই `eventID` দিয়ে যায়, পরে Conversions API (CAPI) যোগ করলে duplicate বাদ যাবে।
- Server component-এ: `<TrackEvent event="ViewContent" params={{...}} />`

## Pages
| Path | কাজ | Permission |
|---|---|---|
| `/login` | email + password → OTP → admin | Public |
| `/forgot-password` | email → OTP + নতুন password | Public |
| `/admin` | Dashboard (staff/role সংখ্যা) | DASHBOARD_VIEW (না থাকলে শুধু স্বাগত বার্তা) |
| `/admin/staff` | Staff তৈরি, role assign, block, reset password, delete | STAFF_* |
| `/admin/roles` | Role তৈরি, permission checkbox | ROLE_* |
| `/admin/classified-ads` | শ্রেণীভুক্ত বিজ্ঞাপন post / edit / লুকানো / delete | CLASSIFIED_AD_* |
| `/admin/profile` | নিজের profile + change password | সবাই |

## Structure
```
src/
├── app/
│   ├── layout.tsx                 # root + ToastContainer
│   ├── (shop)/page.tsx            # storefront placeholder
│   └── (admin)/
│       ├── login, forgot-password
│       └── admin/ (layout = AdminShell: /auth/me যাচাই, sidebar)
│           ├── page.tsx (dashboard), staff, roles, profile
├── components/
│   ├── ui/        button, input, label, card, badge, dialog, sheet, alert-dialog,
│   │              select, checkbox, dropdown-menu, input-otp, skeleton
│   ├── shared/    ConfirmDialog, PermissionGate, PasswordInput, PasswordRules,
│   │              FormField, PageHeader, EmptyState, Pagination, ToastProvider
│   └── admin/     auth/, layout/, staff/, role/, profile/
├── hooks/         useDebounce, useCountdown
├── lib/           api.ts, constants.ts, toast.ts, utils.ts
├── store/         auth-store.ts
└── types/
```

## গুরুত্বপূর্ণ নোট
- **Token কোথাও রাখা হয় না।** `api.ts` প্রতি request-এ `credentials: "include"` পাঠায়। 401 এলে একবার `/auth/refresh-token` ডাকে (একসাথে অনেক request এলেও refresh একবারই হয়), তারপর আবার চেষ্টা করে।
- **Permission:** `useCan()("STAFF_CREATE")` দিয়ে button লুকানো হয়, `<PermissionGate permission="...">` দিয়ে পুরো page। আসল নিরাপত্তা backend-এ।
- **নতুন menu যোগ করতে** `lib/constants.ts` → `ADMIN_NAV`-এ যোগ করুন। `types/index.ts` → `PermissionKey`-এ নতুন permission দিন।
- **`components/ui`:** shadcn-এর মতো একই export নাম রাখা হয়েছে, ভেতরে Base UI (`render` prop, Select-এ `items`)। আপনার project-এ shadcn দিয়ে বানানো component আগে থেকে থাকলে সেগুলোই রাখতে পারেন।
- **`buttonVariants`** server component থেকে ব্যবহার করতে `@/components/ui/button-variants` থেকে import করুন।
