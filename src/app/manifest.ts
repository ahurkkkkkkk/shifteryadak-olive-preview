// Author: @mabae / ahura
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "شیفتر یدک | مرجع قطعات یدکی و تجهیزات موتورسیکلت",
    short_name: "شیفتر یدک",
    description:
      "خرید آنلاین قطعات یدکی اصلی، لوازم مصرفی و تجهیزات موتورسیکلت با جستجوی هوشمند تصویری و جدول تناسب مدل موتور.",
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "fa-IR",
    background_color: "#0f172a",
    theme_color: "#2563eb",
    icons: [
      {
        src: "/favicon-48x48.png?v=20261118-1",
        sizes: "48x48",
        type: "image/png",
      },
      {
        src: "/favicon-96x96.png?v=20261118-1",
        sizes: "96x96",
        type: "image/png",
      },
      {
        src: "/icon-192.png?v=20261118-1",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png?v=20261118-1",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
