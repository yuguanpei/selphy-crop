const STYLE_ID = 'print-page-size'

/** 注入与裁剪尺寸一致的 @page 纸张大小（mm） */
export function applyPrintPageSize(widthMm: number, heightMm: number): void {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null
  if (!style) {
    style = document.createElement('style')
    style.id = STYLE_ID
    document.head.appendChild(style)
  }
  style.textContent = `@media print { @page { size: ${widthMm}mm ${heightMm}mm; margin: 0; } }`
}

export function clearPrintPageSize(): void {
  document.getElementById(STYLE_ID)?.remove()
}
