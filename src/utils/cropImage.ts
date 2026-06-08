import type { PixelCrop } from '../types'

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}

/** mm 转像素（按指定 DPI） */
export function mmToPx(mm: number, dpi: number): number {
  return Math.round((mm / 25.4) * dpi)
}

/** 由像素数与物理尺寸反推实际 DPI */
export function pxToDpi(px: number, mm: number): number {
  return Math.round(px / (mm / 25.4))
}

export interface CropResult {
  url: string
  /** 实际输出像素 */
  pixelW: number
  pixelH: number
  /** 实际有效 DPI（按宽度计算） */
  dpi: number
}

/**
 * 将原图按选区裁剪导出。
 *
 * 关键点：以「选区原生像素」为基准 1:1 导出，绝不把高清原图降采样，
 * 从而避免清晰度损失。仅当选区原生分辨率低于目标 DPI 所需像素时，
 * 才放大到目标尺寸（此时受限于原图本身，无法更清晰）。
 */
export async function cropImageToSize(
  srcUrl: string,
  crop: PixelCrop,
  widthMm: number,
  heightMm: number,
  minDpi: number,
): Promise<CropResult> {
  const image = await loadImage(srcUrl)

  const minW = mmToPx(widthMm, minDpi)
  const ratio = heightMm / widthMm

  // 输出宽度 = 选区原生宽度与“最低 DPI 所需宽度”中的较大者
  const nativeW = Math.round(crop.width)
  const targetW = Math.max(nativeW, minW)
  const targetH = Math.round(targetW * ratio)

  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建画布上下文')

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    targetW,
    targetH,
  )

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.95),
  )
  if (!blob) throw new Error('裁剪导出失败')

  return {
    url: URL.createObjectURL(blob),
    pixelW: targetW,
    pixelH: targetH,
    dpi: pxToDpi(targetW, widthMm),
  }
}
