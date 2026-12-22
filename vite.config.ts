import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "pharmedu-health-check",
      configureServer(server) {
        server.middlewares.use("/api/health", (_req, res) => {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              status: "ok",
              service: "PHARMEdu API",
              timestamp: new Date().toISOString(),
            })
          );
        });
      },
    },
  ],
});
