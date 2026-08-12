import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const targetBackend = env.VITE_BACKEND_URL || "http://localhost:5000";

  return {
    plugins: [react(), tailwindcss()],
    assetsInclude: ["**/*.lottie"],
    server: {
      proxy: {
        "/api": {
          target: targetBackend,
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      target: "esnext",
      minify: "esbuild",
      cssCodeSplit: true,
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (id.includes("primereact") || id.includes("primeicons")) {
                return "vendor-primereact";
              }
              if (id.includes("@monaco-editor") || id.includes("monaco-editor")) {
                return "vendor-monaco";
              }
              if (id.includes("reactflow") || id.includes("dagre")) {
                return "vendor-reactflow";
              }
              if (id.includes("xlsx") || id.includes("html2pdf")) {
                return "vendor-documents";
              }
              if (id.includes("framer-motion")) {
                return "vendor-motion";
              }
              if (id.includes("lucide-react")) {
                return "vendor-icons";
              }
              if (id.includes("@tanstack") || id.includes("react-router-dom")) {
                return "vendor-core";
              }
            }
          },
        },
      },
    },
  };
});
