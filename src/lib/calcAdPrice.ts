/**
 * শ্রেণীভুক্ত বিজ্ঞাপনের দাম — backend-এর src/app/utils/calcAdPrice.ts-এর সাথে হুবহু এক।
 * একটা বদলালে অন্যটাও বদলাবেন।
 */
export interface PriceRule {
    baseWords: number;
    basePrice: number;
    extraWordPrice: number;
    vatPercent: number | null;
    maxWords: number;
}

export const countWords = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

export const calcAdPrice = (rule: PriceRule, words: number) => {
    if (words <= 0) {
        return { words: 0, extraWords: 0, subtotal: 0, vat: 0, total: 0, isOverLimit: false };
    }

    const extraWords = Math.max(0, words - rule.baseWords);
    const subtotal = rule.basePrice + extraWords * rule.extraWordPrice;
    const vat = rule.vatPercent ? (subtotal * rule.vatPercent) / 100 : 0;
    // দশমিক এলে উপরের দিকে পূর্ণ টাকা
    const total = Math.ceil(subtotal + vat);

    return { words, extraWords, subtotal, vat, total, isOverLimit: words > rule.maxWords };
};

// বাংলা সংখ্যা: 1047 → ১,০৪৭ ; 136.5 → ১৩৬.৫
export const bn = (n: number) => n.toLocaleString("bn-BD", { maximumFractionDigits: 2 });
