import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    strictPort: true,
    host: 'localhost',
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 3001,
      clientPort: 3001,
    },
    proxy: {
      '/api': {
        target: 'http://localhost:5007',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5007',
        changeOrigin: true,
      },
    },
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@mui/material',
      '@emotion/react',
      '@emotion/styled',
      'axios',
      'chart.js',
      'react-chartjs-2',
      '@reduxjs/toolkit',
      'react-redux',
      'react-hook-form',
      'notistack',
      'socket.io-client',
      'dayjs',
    ],
  },

  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
