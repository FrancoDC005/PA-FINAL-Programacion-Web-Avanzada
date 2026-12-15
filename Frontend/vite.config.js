import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
    host: true,
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    rollupOptions: {
      output: {
        // Separar el proveedor de iconos del codigo de la aplicacion
        // mejora la cache del navegador entre despliegues.
        codeSplitting: {
          groups: [
            {
              name: "iconos",
              test: /node_modules[\\/]lucide-react/,
            },
          ],
        },
      },
    },
  },
});
