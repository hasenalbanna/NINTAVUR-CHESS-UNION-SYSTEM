import { defineConfig } from 'vite';

import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  server: {
    port: 5185,
    strictPort: true,
    host: true
  },

  preview: {
    port: 5185,
    strictPort: true,
    host: true
  },

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('three')) {
              return 'vendor-three';
            }
            if (id.includes('jspdf')) {
              return 'vendor-jspdf';
            }
            if (id.includes('html2canvas')) {
              return 'vendor-html2canvas';
            }
            if (id.includes('firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('lucide')) {
              return 'vendor-lucide';
            }
          }
        }
      }
    },
    chunkSizeWarningLimit: 1200
  },

  plugins: [cloudflare()]
});
