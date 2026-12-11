import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // In development the browser talks to Vite, which forwards /api to the FastAPI server.
  // Same origin means no CORS surprises on any machine.
  const apiTarget = env.VITE_PROXY_TARGET ?? "http://127.0.0.1:8000";

  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    server: { port: 5173, proxy: { "/api": { target: apiTarget, changeOrigin: true } } },
    preview: { port: 4173, proxy: { "/api": { target: apiTarget, changeOrigin: true } } },
    test: {
      globals: true,
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      css: false,
      coverage: { provider: "v8", include: ["src/**/*.{ts,tsx}"] },
    },
  };
});
