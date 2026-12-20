import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(),VitePWA({
        registerType:'prompt',injectRegister:false,includeAssets:['icons/icon.svg'],
        manifest:{id:'/',name:'붕어빵 마스터 3D',short_name:'붕어빵 3D',lang:'ko',start_url:'/',scope:'/',display:'standalone',background_color:'#ffedce',theme_color:'#9a512d',icons:[{src:'/icons/icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]},
        workbox:{globPatterns:['**/*.{js,css,html,svg,png,webp,jpg,ico,woff2}'],maximumFileSizeToCacheInBytes:8*1024*1024,cleanupOutdatedCaches:true,navigateFallback:'index.html',clientsClaim:false,skipWaiting:false}
      })],
      define: {
        'process.env.API_KEY': JSON.stringify(''),
        'process.env.GEMINI_API_KEY': JSON.stringify('')
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
