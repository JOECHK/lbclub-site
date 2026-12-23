import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 相对路径：既支持 GitHub Pages 的 /lbclub-site/ 子路径，也支持以后绑定自定义域名
export default defineConfig({
  plugins: [vue()],
  base: './',
})