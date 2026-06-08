/** 裁剪图下载文件名：原名（去扩展名）+ _宽x高mm.jpg */
export function croppedDownloadName(
  originalName: string,
  widthMm: number,
  heightMm: number,
): string {
  const stem = originalName.replace(/\.[^.]+$/, '') || originalName
  return `${stem}_${widthMm}x${heightMm}mm.jpg`
}

export function downloadBlobUrl(url: string, filename: string): void {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}
