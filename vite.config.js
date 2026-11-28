import { defineConfig } from 'vite';
export default defineConfig({base:'./',build:{target:'es2022',modulePreload:false,sourcemap:false},server:{host:'127.0.0.1'}});