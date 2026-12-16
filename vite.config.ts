import { defineConfig,loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({mode})=>{
 const apiBaseUrl=loadEnv(mode,process.cwd(),'VITE_').VITE_API_BASE_URL;
 return {
  plugins:[react()],
  server:{
   proxy:apiBaseUrl?{
    '/api':{
     target:apiBaseUrl,
     changeOrigin:true,
     configure(proxy){
      proxy.on('proxyReq',proxyRequest=>proxyRequest.removeHeader('origin'));
     }
    }
   }:undefined
  }
 };
});
