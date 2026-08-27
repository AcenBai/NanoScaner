import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    watch: {
      // Shared servers often exhaust fs.inotify.max_user_watches (ENOSPC).
      // Polling avoids creating inotify watchers.
      usePolling: true,
      interval: 1000,
      ignored: ["**/node_modules/**", "**/.git/**"]
    },
    proxy: {
      "/health": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        timeout: 600000,
        proxyTimeout: 600000
      },
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        timeout: 600000,
        proxyTimeout: 600000
      }
    }
  }
});
