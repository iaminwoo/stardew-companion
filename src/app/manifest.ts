import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stardew Companion",
    short_name: "Stardew",
    description: "스타듀밸리 계절별 일정과 축제를 한눈에 확인하세요.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7efd8",
    theme_color: "#f7efd8",
    icons: [
      { src: "/images/pwa/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/images/pwa/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/images/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
