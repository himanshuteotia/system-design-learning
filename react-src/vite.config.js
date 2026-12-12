import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Relative asset paths so the built app works at /react/ on Vercel and from a local static server.
  base: "./",
  // The built app lives next to the other sections (devops/, nodejs/, …) as plain static files.
  build: { outDir: "../react", emptyOutDir: true },
  // host: true lets other devices on your Wi-Fi (like your phone) open the dev server.
  server: { port: 5173, host: true },
});
