import type { PhotoItem } from '../types'

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

function makeItem(name: string, blob: Blob): PhotoItem {
  return { id: uid(), name, srcUrl: URL.createObjectURL(blob) }
}

/**
 * 通过文件头（ISOBMFF ftyp box 的 major brand）判断是否 HEIC/HEIF。
 * 这样不必为了检测就加载庞大的 libheif wasm。
 */
async function isHeicBySignature(file: File): Promise<boolean> {
  try {
    const buf = new Uint8Array(await file.slice(0, 16).arrayBuffer())
    // 第 4~8 字节应为 'ftyp'
    const ftyp = String.fromCharCode(buf[4], buf[5], buf[6], buf[7])
    if (ftyp !== 'ftyp') return false
    const brand = String.fromCharCode(buf[8], buf[9], buf[10], buf[11])
    const HEIC_BRANDS = [
      'heic',
      'heix',
      'heim',
      'heis',
      'hevc',
      'hevx',
      'hevm',
      'hevs',
      'mif1',
      'msf1',
    ]
    return HEIC_BRANDS.includes(brand)
  } catch {
    return /\.(heic|heif)$/i.test(file.name)
  }
}

export interface LoadResult {
  photos: PhotoItem[]
  /** 转码/读取失败的文件名 */
  failed: string[]
  /** 被跳过的非图片文件名 */
  skipped: string[]
}

/**
 * 处理单个文件：HEIC/HEIF 转码为 JPEG，其余图片直接使用。
 * 返回 null 表示非图片（跳过）。失败会抛出异常。
 */
async function processFile(file: File): Promise<PhotoItem | null> {
  if (await isHeicBySignature(file)) {
    // 按需动态加载 heic-to（含 libheif wasm），避免拖慢首屏
    const { heicTo } = await import('heic-to')
    const blob = await heicTo({ blob: file, type: 'image/jpeg', quality: 0.95 })
    return makeItem(file.name, blob)
  }

  if (/^image\//i.test(file.type)) return makeItem(file.name, file)

  return null
}

/** 批量加载文件，HEIC 自动转码 */
export async function loadFiles(files: FileList | File[]): Promise<LoadResult> {
  const photos: PhotoItem[] = []
  const failed: string[] = []
  const skipped: string[] = []

  await Promise.all(
    Array.from(files).map(async (file) => {
      try {
        const item = await processFile(file)
        if (item) photos.push(item)
        else skipped.push(file.name)
      } catch (e) {
        console.error('图片加载/转码失败:', file.name, e)
        failed.push(file.name)
      }
    }),
  )

  return { photos, failed, skipped }
}
