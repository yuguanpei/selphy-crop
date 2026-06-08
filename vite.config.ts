import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// 使用相对路径 base，便于部署到任意二级目录（如 https://host/selphy-crop/）。
// 如需固定绝对路径，可改为 base: '/your-subdir/'。
export default defineConfig({
  base: './',
  plugins: [react()],
})
