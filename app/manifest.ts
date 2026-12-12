import type { MetadataRoute } from "next";

// Installable PWA (served at /manifest.webmanifest)
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Scola",
    short_name: "Scola",
    description: "Tutoring and mini-school platform",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4F8FB",
    theme_color: "#0EA5E9",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
