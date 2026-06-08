import { useState, useCallback, useMemo, useEffect } from 'react'
import Cropper from 'react-easy-crop'
import {
  SIZE_PRESETS,
  CUSTOM_PRESET_ID,
  PRINT_DPI,
  type PixelCrop,
  type PhotoItem,
} from '../types'
import { cropImageToSize, mmToPx, pxToDpi } from '../utils/cropImage'

interface Props {
  photo: PhotoItem
  onCancel: () => void
  onConfirm: (
    croppedUrl: string,
    size: { widthMm: number; heightMm: number },
  ) => void
}

const CUSTOM_SIZE_KEY = 'selphy-crop:customSize'
const PRESET_KEY = 'selphy-crop:presetId'

function loadCustomSize(): { w: number; h: number } {
  try {
    const raw = localStorage.getItem(CUSTOM_SIZE_KEY)
    if (raw) {
      const v = JSON.parse(raw)
      if (typeof v.w === 'number' && typeof v.h === 'number') {
        return { w: v.w, h: v.h }
      }
    }
  } catch {
    // 忽略解析错误，回退默认值
  }
  return { w: 100, h: 148 }
}

function loadPresetId(): string {
  try {
    const saved = localStorage.getItem(PRESET_KEY)
    if (
      saved &&
      (saved === CUSTOM_PRESET_ID || SIZE_PRESETS.some((p) => p.id === saved))
    ) {
      return saved
    }
  } catch {
    // 忽略读取错误
  }
  return SIZE_PRESETS[0].id
}

export default function CropModal({ photo, onCancel, onConfirm }: Props) {
  const initialCustom = loadCustomSize()
  const [presetId, setPresetId] = useState(loadPresetId)
  const [customW, setCustomW] = useState(initialCustom.w)
  const [customH, setCustomH] = useState(initialCustom.h)
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>(
    'portrait',
  )
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [pixelCrop, setPixelCrop] = useState<PixelCrop | null>(null)
  const [busy, setBusy] = useState(false)

  // 自定义尺寸本地持久化
  useEffect(() => {
    if (customW > 0 && customH > 0) {
      try {
        localStorage.setItem(
          CUSTOM_SIZE_KEY,
          JSON.stringify({ w: customW, h: customH }),
        )
      } catch {
        // 忽略写入失败（如隐私模式）
      }
    }
  }, [customW, customH])

  // 上次选择的预设尺寸本地持久化（方向不持久化）
  useEffect(() => {
    try {
      localStorage.setItem(PRESET_KEY, presetId)
    } catch {
      // 忽略写入失败
    }
  }, [presetId])

  const size = useMemo(() => {
    let w: number
    let h: number
    if (presetId === CUSTOM_PRESET_ID) {
      w = Math.max(1, customW)
      h = Math.max(1, customH)
    } else {
      const p = SIZE_PRESETS.find((s) => s.id === presetId)!
      w = p.widthMm
      h = p.heightMm
    }
    // 预设按竖版定义（宽<高），横版则交换宽高
    const longSide = Math.max(w, h)
    const shortSide = Math.min(w, h)
    return orientation === 'landscape'
      ? { widthMm: longSide, heightMm: shortSide }
      : { widthMm: shortSide, heightMm: longSide }
  }, [presetId, customW, customH, orientation])

  const aspect = size.widthMm / size.heightMm

  const onCropComplete = useCallback((_: unknown, areaPixels: PixelCrop) => {
    setPixelCrop(areaPixels)
  }, [])

  // 实际输出分辨率与有效 DPI（按“选区原生像素 vs 300DPI 取大”的逻辑预估）
  const minW = mmToPx(size.widthMm, PRINT_DPI)
  const outW = pixelCrop ? Math.max(Math.round(pixelCrop.width), minW) : minW
  const outH = Math.round(outW * (size.heightMm / size.widthMm))
  const effDpi = pxToDpi(outW, size.widthMm)
  const lowRes = effDpi < PRINT_DPI - 5

  const handleConfirm = async () => {
    if (!pixelCrop) return
    setBusy(true)
    try {
      const result = await cropImageToSize(
        photo.srcUrl,
        pixelCrop,
        size.widthMm,
        size.heightMm,
        PRINT_DPI,
      )
      onConfirm(result.url, size)
    } catch (e) {
      console.error(e)
      alert('裁剪失败，请重试')
      setBusy(false)
    }
  }

  const orientBtn = (
    value: 'portrait' | 'landscape',
    label: string,
    rect: { w: number; h: number },
  ) => {
    const active = orientation === value
    return (
      <button
        onClick={() => setOrientation(value)}
        className={`flex flex-1 items-center justify-center gap-2 px-3 py-2 text-sm transition ${
          active
            ? 'bg-indigo-500 text-white'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
        }`}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <rect
            x={(20 - rect.w) / 2}
            y={(20 - rect.h) / 2}
            width={rect.w}
            height={rect.h}
            rx="2"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
        {label}
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 sm:p-4">
      <div className="flex h-[96vh] w-full max-w-[1400px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200 dark:bg-[#161922] dark:ring-white/10 md:flex-row">
        {/* 左侧：裁剪区（占满剩余空间） */}
        <div className="relative min-h-[300px] flex-1 bg-slate-200 dark:bg-black">
          <Cropper
            image={photo.srcUrl}
            crop={crop}
            zoom={zoom}
            aspect={aspect}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
            restrictPosition
            objectFit="contain"
          />
          <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-xs text-white/80">
            拖动移动 · 滚轮/触控板缩放
          </p>
        </div>

        {/* 右侧：控制栏 */}
        <div className="flex w-full shrink-0 flex-col border-t border-slate-200 dark:border-white/10 md:w-80 md:border-l md:border-t-0">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-white/10">
            <h2
              className="truncate text-sm font-medium text-slate-900 dark:text-white"
              title={photo.name}
            >
              裁剪 · {photo.name}
            </h2>
            <button
              onClick={onCancel}
              className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              ✕
            </button>
          </div>

          {/* 可滚动设置区 */}
          <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
                方向
              </label>
              <div className="flex overflow-hidden rounded-lg ring-1 ring-slate-200 dark:ring-white/10">
                {orientBtn('portrait', '竖版', { w: 11, h: 15 })}
                {orientBtn('landscape', '横版', { w: 15, h: 11 })}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
                目标尺寸
              </label>
              <div className="flex flex-col gap-2">
                {SIZE_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPresetId(p.id)}
                    className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                      presetId === p.id
                        ? 'bg-indigo-500 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <button
                  onClick={() => setPresetId(CUSTOM_PRESET_ID)}
                  className={`rounded-lg px-3 py-2 text-left text-sm transition ${
                    presetId === CUSTOM_PRESET_ID
                      ? 'bg-indigo-500 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10'
                  }`}
                >
                  自定义尺寸
                </button>
              </div>
            </div>

            {presetId === CUSTOM_PRESET_ID && (
              <div className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input
                  type="number"
                  min={1}
                  value={customW}
                  onChange={(e) => setCustomW(Number(e.target.value))}
                  className="w-full rounded-lg bg-slate-100 px-3 py-1.5 outline-none ring-1 ring-slate-200 focus:ring-indigo-500 dark:bg-white/5 dark:ring-white/10"
                />
                <span>×</span>
                <input
                  type="number"
                  min={1}
                  value={customH}
                  onChange={(e) => setCustomH(Number(e.target.value))}
                  className="w-full rounded-lg bg-slate-100 px-3 py-1.5 outline-none ring-1 ring-slate-200 focus:ring-indigo-500 dark:bg-white/5 dark:ring-white/10"
                />
                <span>mm</span>
              </div>
            )}

            <div className="rounded-lg bg-slate-100 p-3 text-xs dark:bg-white/5">
              <p className="text-slate-500 dark:text-slate-400">
                输出 {size.widthMm}×{size.heightMm}mm
              </p>
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                {outW}×{outH}px ·{' '}
                <span className={lowRes ? 'text-amber-400' : 'text-emerald-400'}>
                  ~{effDpi} DPI
                </span>
              </p>
              {lowRes && (
                <p className="mt-1.5 text-amber-400">
                  ⚠ 选区分辨率偏低，打印可能不够清晰（建议 ≥{PRINT_DPI}DPI，少放大或换更高清原图）
                </p>
              )}
            </div>
          </div>

          {/* 底部操作 */}
          <div className="flex gap-2 border-t border-slate-200 px-4 py-3 dark:border-white/10">
            <button
              onClick={onCancel}
              className="flex-1 rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
            >
              取消
            </button>
            <button
              onClick={handleConfirm}
              disabled={busy || !pixelCrop}
              className="flex-1 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 disabled:opacity-50"
            >
              {busy ? '处理中…' : '确认裁剪'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
