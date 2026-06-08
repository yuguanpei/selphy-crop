import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { PhotoItem } from './types'
import { loadFiles } from './utils/loadFiles'
import { applyPrintPageSize, clearPrintPageSize } from './utils/printPageStyle'
import CropModal from './components/CropModal'
import ImageCard from './components/ImageCard'

const THEME_KEY = 'selphy-crop:theme'

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // 忽略读取错误
  }
  // 跟随系统偏好
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export default function App() {
  const [photos, setPhotos] = useState<PhotoItem[]>([])
  const [dragging, setDragging] = useState(false)
  const [importing, setImporting] = useState(false)
  const [cropId, setCropId] = useState<string | null>(null)
  const [printJob, setPrintJob] = useState<{
    src: string
    widthMm: number
    heightMm: number
  } | null>(null)
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme)
  const dragCounter = useRef(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 应用并持久化主题
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      // 忽略写入失败
    }
  }, [theme])

  const addFiles = useCallback(async (files: FileList | File[]) => {
    if (!files || (files as FileList).length === 0) return
    setImporting(true)
    try {
      const { photos: items, failed } = await loadFiles(files)
      if (items.length) setPhotos((prev) => [...prev, ...items])
      if (failed.length) {
        alert(`以下图片无法读取，可能已损坏：\n${failed.join('\n')}`)
      }
    } finally {
      setImporting(false)
    }
  }, [])

  // 全窗口拖拽监听
  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      e.preventDefault()
      if (e.dataTransfer?.types.includes('Files')) {
        dragCounter.current += 1
        setDragging(true)
      }
    }
    const onDragOver = (e: DragEvent) => e.preventDefault()
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault()
      dragCounter.current -= 1
      if (dragCounter.current <= 0) {
        dragCounter.current = 0
        setDragging(false)
      }
    }
    const onDrop = (e: DragEvent) => {
      e.preventDefault()
      dragCounter.current = 0
      setDragging(false)
      if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files)
    }

    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [addFiles])

  const handleDelete = useCallback((id: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) {
        URL.revokeObjectURL(target.srcUrl)
        if (target.croppedUrl) URL.revokeObjectURL(target.croppedUrl)
      }
      return prev.filter((p) => p.id !== id)
    })
  }, [])

  const handleConfirmCrop = useCallback(
    (croppedUrl: string, size: { widthMm: number; heightMm: number }) => {
      setPhotos((prev) =>
        prev.map((p) => {
          if (p.id !== cropId) return p
          if (p.croppedUrl) URL.revokeObjectURL(p.croppedUrl)
          return { ...p, croppedUrl, croppedSize: size }
        }),
      )
      setCropId(null)
    },
    [cropId],
  )

  const handlePrint = useCallback((photo: PhotoItem) => {
    if (!photo.croppedUrl || !photo.croppedSize) return
    setPrintJob({
      src: photo.croppedUrl,
      widthMm: photo.croppedSize.widthMm,
      heightMm: photo.croppedSize.heightMm,
    })
  }, [])

  // 有照片时，刷新/关闭页面前提示，防止误操作丢失已导入/已裁剪的工作
  useEffect(() => {
    if (photos.length === 0) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [photos.length])

  // 按裁剪物理尺寸设置打印纸张，图片就绪后触发打印
  useEffect(() => {
    if (!printJob) return
    const root = document.getElementById('print-root')
    if (!root) return

    const { widthMm, heightMm } = printJob
    applyPrintPageSize(widthMm, heightMm)
    root.style.setProperty('--print-width', `${widthMm}mm`)
    root.style.setProperty('--print-height', `${heightMm}mm`)

    const cleanup = () => {
      clearPrintPageSize()
      root.style.removeProperty('--print-width')
      root.style.removeProperty('--print-height')
      setPrintJob(null)
    }

    const triggerPrint = () => window.print()
    const img = root.querySelector('img')
    if (img?.complete) triggerPrint()
    else img?.addEventListener('load', triggerPrint, { once: true })
    img?.addEventListener(
      'error',
      () => {
        alert('图片加载失败，无法打印')
        cleanup()
      },
      { once: true },
    )

    window.addEventListener('afterprint', cleanup, { once: true })
    return () => window.removeEventListener('afterprint', cleanup)
  }, [printJob])

  const cropPhoto = photos.find((p) => p.id === cropId) ?? null
  const croppedCount = photos.filter((p) => p.croppedUrl).length

  return (
    <div className="flex h-screen flex-col">
      <header className="shrink-0 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-white/10 dark:bg-[#0b0d12]/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
              SELPHY 照片裁剪
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              拖拽导入 · 按相纸尺寸裁剪 · 下载与打印
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              共 {photos.length} 张 · 已裁剪 {croppedCount}
            </span>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400"
            >
              选择图片
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.heic,.heif"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files)
                e.target.value = ''
              }}
            />
            <button
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? '切换到浅色' : '切换到深色'}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10"
            >
              {theme === 'dark' ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col overflow-y-auto px-4 py-6">
        {photos.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-center dark:border-white/15">
            <div className="text-5xl">🖼️</div>
            <p className="mt-4 text-lg text-slate-700 dark:text-slate-200">
              把照片拖到这里
            </p>
            <p className="mt-1 text-sm text-slate-400 dark:text-slate-500">
              支持多张 · 或点击右上角「选择图片」
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {photos.map((photo) => (
              <ImageCard
                key={photo.id}
                photo={photo}
                onCrop={setCropId}
                onDelete={handleDelete}
                onPrint={handlePrint}
              />
            ))}
          </div>
        )}
      </main>

      {/* 导入/转码进度 */}
      {importing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="flex items-center gap-3 rounded-xl bg-white px-6 py-4 ring-1 ring-slate-200 dark:bg-[#161922] dark:ring-white/10">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-500 dark:border-white/20 dark:border-t-indigo-400" />
            <span className="text-sm text-slate-700 dark:text-slate-200">
              正在导入图片（HEIC 转码中…）
            </span>
          </div>
        </div>
      )}

      {/* 全窗口拖拽蒙层 */}
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-indigo-600/30 backdrop-blur-sm">
          <div className="rounded-2xl border-2 border-dashed border-white/70 px-12 py-10 text-center">
            <div className="text-4xl">⬇️</div>
            <p className="mt-3 text-xl font-medium text-white">松开即可导入照片</p>
          </div>
        </div>
      )}

      {cropPhoto && (
        <CropModal
          photo={cropPhoto}
          onCancel={() => setCropId(null)}
          onConfirm={handleConfirmCrop}
        />
      )}

      {/* 打印内容（渲染到 #root 之外，尺寸由 --print-width/height 控制） */}
      {printJob &&
        createPortal(
          <img src={printJob.src} alt="print" />,
          document.getElementById('print-root')!,
        )}
    </div>
  )
}
