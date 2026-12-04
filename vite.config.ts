import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The site is served from https://ghibolariuandrei97-del.github.io/xmod-website/ (GitHub Pages project site).
// SITE_BASE lets a fork or a custom domain change it without touching the code.
export default defineConfig({
  base: process.env.SITE_BASE ?? "/xmod-website/",
  plugins: [react()],
  build: { target: "es2019", cssCodeSplit: false },
});
