import { SIZE_PRESETS, type PhotoItem } from '../types'
import { croppedDownloadName, downloadBlobUrl } from '../utils/downloadImage'

interface Props {
  photo: PhotoItem
  onCrop: (id: string) => void
  onDelete: (id: string) => void
  onPrint: (photo: PhotoItem) => void
}

// 缩略图框统一使用第一个（最常用）预设的比例
const BOX_SIZE = SIZE_PRESETS[0]

export default function ImageCard({ photo, onCrop, onDelete, onPrint }: Props) {
  const cropped = Boolean(photo.croppedUrl)
  const preview = photo.croppedUrl ?? photo.srcUrl

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl bg-white ring-1 ring-slate-200 dark:bg-[#161922] dark:ring-white/10">
      <div
        className="relative bg-slate-200 dark:bg-black/40"
        style={{ aspectRatio: `${BOX_SIZE.widthMm} / ${BOX_SIZE.heightMm}` }}
      >
        <img
          src={preview}
          alt={photo.name}
          className={`absolute inset-0 h-full w-full ${
            cropped ? 'object-contain' : 'object-cover'
          }`}
        />
        <div className="absolute left-1.5 top-1.5">
          {cropped ? (
            <span className="rounded bg-emerald-500/90 px-1.5 py-0.5 text-[11px] font-medium text-white">
              已裁剪 {photo.croppedSize?.widthMm}×{photo.croppedSize?.heightMm}
            </span>
          ) : (
            <span className="rounded bg-amber-500/90 px-1.5 py-0.5 text-[11px] font-medium text-white">
              未裁剪
            </span>
          )}
        </div>
        {cropped && (
          <button
            type="button"
            onClick={() => {
              if (!photo.croppedUrl || !photo.croppedSize) return
              downloadBlobUrl(
                photo.croppedUrl,
                croppedDownloadName(
                  photo.name,
                  photo.croppedSize.widthMm,
                  photo.croppedSize.heightMm,
                ),
              )
            }}
            className="absolute bottom-1.5 right-1.5 rounded bg-black/55 px-1.5 py-0.5 text-[11px] font-medium text-white opacity-0 backdrop-blur-sm transition-opacity hover:bg-black/70 group-hover:opacity-100 focus-visible:opacity-100"
          >
            下载
          </button>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-2 p-2.5">
        <p
          className="truncate text-xs text-slate-600 dark:text-slate-300"
          title={photo.name}
        >
          {photo.name}
        </p>
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => onCrop(photo.id)}
            className="rounded-md bg-indigo-500 px-2.5 py-1 text-xs font-medium text-white hover:bg-indigo-400"
          >
            {cropped ? '重裁' : '裁剪'}
          </button>
          <button
            onClick={() => onPrint(photo)}
            disabled={!cropped}
            className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
          >
            打印
          </button>
          <button
            onClick={() => onDelete(photo.id)}
            className="ml-auto rounded-md bg-slate-100 px-2.5 py-1 text-xs text-rose-500 hover:bg-rose-100 dark:bg-white/5 dark:text-rose-300 dark:hover:bg-rose-500/20"
          >
            删除
          </button>
        </div>
      </div>
    </div>
  )
}
