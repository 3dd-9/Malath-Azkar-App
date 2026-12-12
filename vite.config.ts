import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "path";
import { defineConfig } from "vite";
import { vitePluginManusRuntime } from "vite-plugin-manus-runtime";


const siteUrlHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const siteUrl = (process.env.VITE_SITE_URL || (siteUrlHost ? `https://${siteUrlHost}` : "")).replace(/\/+$/, "");

const plugins = [
  react(),
  tailwindcss(),
  jsxLocPlugin(),
  vitePluginManusRuntime(),
  {
    name: "malath-deployment-html",
    transformIndexHtml: {
      order: "pre" as const,
      handler(html: string) {
        let output = siteUrl ? html.replaceAll("__SITE_URL__", siteUrl) : html;
        if (!process.env.VITE_ANALYTICS_ENDPOINT || !process.env.VITE_ANALYTICS_WEBSITE_ID) {
          output = output.replace(/\s*<script\s+defer\s+src="%VITE_ANALYTICS_ENDPOINT%\/umami"\s+data-website-id="%VITE_ANALYTICS_WEBSITE_ID%"><\/script>/, "");
        }
        return output;
      },
    },
  },
];

export default defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    host: true,
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1",
    ],
    proxy: {
      "/api": "http://127.0.0.1:8787",
      "/healthz": "http://127.0.0.1:8787",
      "/robots.txt": "http://127.0.0.1:8787",
      "/sitemap.xml": "http://127.0.0.1:8787",
    },
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
