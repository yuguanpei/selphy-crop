export interface SizePreset {
  id: string
  label: string
  /** 宽度，单位 mm */
  widthMm: number
  /** 高度，单位 mm */
  heightMm: number
}

/**
 * Canon SELPHY CP1500 实际支持的相纸/打印尺寸（单位 mm，均按竖版排列）。
 * 默认第一项为 Postcard 明信片尺寸。
 * 数据来源：Canon CP1500 官方规格（无边距打印尺寸）。
 */
export const SIZE_PRESETS: SizePreset[] = [
  { id: 'postcard', label: 'Postcard / 4R · 100×148mm（6寸）', widthMm: 100, heightMm: 148 },
  { id: 'l', label: 'L 尺寸 · 89×119mm（≈5寸）', widthMm: 89, heightMm: 119 },
  { id: 'card', label: 'Card 卡片 · 54×86mm（≈3寸）', widthMm: 54, heightMm: 86 },
]

/** 自定义尺寸的标识 */
export const CUSTOM_PRESET_ID = 'custom'

/** 打印分辨率（每英寸像素），照片打印一般用 300 DPI */
export const PRINT_DPI = 300

/** 裁剪框选区（react-easy-crop 输出的像素坐标） */
export interface PixelCrop {
  x: number
  y: number
  width: number
  height: number
}

export interface PhotoItem {
  id: string
  /** 原始文件名 */
  name: string
  /** 原图的 object URL */
  srcUrl: string
  /** 裁剪结果的 object URL，未裁剪则为 undefined */
  croppedUrl?: string
  /** 裁剪使用的尺寸（用于打印按物理尺寸排版） */
  croppedSize?: { widthMm: number; heightMm: number }
}
