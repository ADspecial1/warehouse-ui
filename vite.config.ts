import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Resolve the API base URL at config time and inject it as a compile-time global.
// Precedence mirrors the assessment contract; trailing slashes are stripped.
const rawApiBase =
  process.env.VITE_API_BASE_URL ||
  process.env.API_BASE_URL ||
  process.env.REACT_APP_API_BASE_URL ||
  "http://127.0.0.1:8000";
const apiBase = rawApiBase.replace(/\/+$/, "");

export default defineConfig({
  plugins: [react()],
  define: {
    __API_BASE_URL__: JSON.stringify(apiBase),
  },
  server: {
    host: process.env.HOST || "127.0.0.1",
    port: Number(process.env.PORT) || 5173,
    strictPort: true,
  },
  preview: {
    host: process.env.HOST || "127.0.0.1",
    port: Number(process.env.PORT) || 5173,
    strictPort: true,
  },
});
