import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/bumplog/",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "BumpLog",
        short_name: "BumpLog",
        description:
          "Pregnancy tracker for appointments, tests, prescriptions, reminders, notes, and expenses.",
        theme_color: "#211d1a",
        background_color: "#f5f1e9",
        display: "standalone",
        start_url: "/bumplog/",
        scope: "/bumplog/",
        icons: [
          {
            src: "/bumplog/pwa-app-icon.svg",
            sizes: "192x192",
            type: "image/svg+xml",
          },
          {
            src: "/bumplog/pwa-app-icon.svg",
            sizes: "512x512",
            type: "image/svg+xml",
          },
          {
            src: "/bumplog/pwa-app-icon.svg",
            sizes: "512x512",
            type: "image/svg+xml",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
});
