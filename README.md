# SELPHY 照片裁剪

面向 [Canon SELPHY CP1500](https://www.canon.com.cn/) 的浏览器端照片裁剪工具：拖拽导入、按相纸物理尺寸裁剪、下载与打印。纯前端运行，图片不上传服务器。

## 功能

- **导入**：全窗口拖拽或选择文件，支持多张同时导入
- **HEIC**：iPhone 照片按需转码为 JPEG，非 HEIC 文件不加载转码库
- **裁剪**：内置 CP1500 相纸预设（Postcard / L / Card），支持自定义 mm 尺寸
- **导出**：Canvas 按 300 DPI 目标导出，优先保留选区原生分辨率
- **下载**：已裁剪图片 hover 显示「下载」，文件名含尺寸（如 `IMG_001_100x148mm.jpg`）
- **打印**：按裁剪物理尺寸注入 `@page` 与图片 mm 尺寸，减少手动缩放
- **其他**：深色/浅色主题、离开页面前提示

## 相纸预设

| 预设 | 尺寸 (mm) |
|------|-----------|
| Postcard / 4R（6 寸） | 100 × 148 |
| L（≈5 寸） | 89 × 119 |
| Card（≈3 寸） | 54 × 86 |

## 技术栈

React 19 · TypeScript · Vite · Tailwind CSS · react-easy-crop · heic-to

## 开发

```bash
npm install
npm run dev
```

## 构建与部署

```bash
npm run build
```

产物在 `dist/`。`vite.config.ts` 使用相对路径 `base: './'`，可部署到任意子目录（如 GitHub Pages）。

打印时请在系统对话框中选择对应相纸（如 Postcard 100×148mm），并关闭「缩放以适应页面」。

## 许可

私有项目，仅供个人使用。
