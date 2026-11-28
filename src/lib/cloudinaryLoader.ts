"use client";

import type { ImageLoaderProps } from "next/image";

/**
 * next/image → Cloudinary নিজেই resize + webp/avif করে দেয়।
 * ফলে shared hosting-এর server-এ ছবি process করতে হয় না (দ্রুত, কম RAM)।
 * Cloudinary-র বাইরের ছবি যেমন আছে তেমন ফেরত যায়।
 */
const cloudinaryLoader = ({ src, width, quality }: ImageLoaderProps) => {
    if (!src.includes("res.cloudinary.com") || !src.includes("/upload/")) return src;

    const params = ["f_auto", "c_limit", `w_${width}`, `q_${quality || "auto"}`].join(",");
    return src.replace("/upload/", `/upload/${params}/`);
};

export default cloudinaryLoader;
