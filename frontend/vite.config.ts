import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    include: ['plotly.js-dist-min'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('plotly.js-dist-min')) return 'vendor-plotly';
          if (id.includes('recharts')) return 'vendor-recharts';
          if (id.includes('framer-motion')) return 'vendor-motion';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (
            id.includes('@radix-ui') ||
            id.includes('@base-ui') ||
            id.includes('vaul') ||
            id.includes('cmdk') ||
            id.includes('sonner')
          ) {
            return 'vendor-ui';
          }
          if (
            id.includes('node_modules/zod/') ||
            id.includes('node_modules/zustand/') ||
            id.includes('@number-flow')
          ) {
            return 'vendor-state';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router-dom/')
          ) {
            return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
});
