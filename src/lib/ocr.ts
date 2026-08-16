import Tesseract from 'tesseract.js'

export interface OcrResult {
  text: string
  confidence: number
}

/**
 * The worker, wasm core and language model are served from this app (see
 * scripts/sync-ocr-assets.mjs) rather than tesseract.js's default CDN, so
 * scanning keeps working offline and on locked-down networks.
 */
const ASSET_PATHS = {
  workerPath: `${import.meta.env.BASE_URL}ocr/worker.min.js`,
  corePath: `${import.meta.env.BASE_URL}ocr/`,
  langPath: `${import.meta.env.BASE_URL}ocr/`,
  gzip: true,
}

/**
 * Run OCR on a captured frame. The language model is fetched once and then
 * served from the browser cache, so the first scan of a session is the slow one.
 */
export async function recognize(
  image: Blob | HTMLCanvasElement | string,
  onProgress?: (fraction: number) => void,
): Promise<OcrResult> {
  const result = await Tesseract.recognize(image, 'eng', {
    ...ASSET_PATHS,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') onProgress?.(m.progress)
      else if (m.status.startsWith('loading') || m.status.startsWith('initial')) onProgress?.(0)
    },
  })
  return { text: result.data.text, confidence: result.data.confidence ?? 0 }
}

/**
 * Nutrition panels are small black-on-white text. Upscaling and hard contrast
 * lift OCR accuracy far more than any parser tweak can.
 */
export function preprocess(source: HTMLVideoElement | HTMLImageElement): HTMLCanvasElement {
  const width = 'videoWidth' in source ? source.videoWidth : source.naturalWidth
  const height = 'videoHeight' in source ? source.videoHeight : source.naturalHeight

  const targetWidth = Math.min(1600, Math.max(width, 1000))
  const ratio = targetWidth / width
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)

  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return canvas
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)

  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const data = frame.data

  // Grayscale, then stretch contrast around the mean so print goes to black
  // and the panel background goes to white.
  let total = 0
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    data[i] = data[i + 1] = data[i + 2] = gray
    total += gray
  }
  const mean = total / (data.length / 4)
  const threshold = mean * 0.92

  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i]
    const value = gray < threshold ? Math.max(0, gray * 0.55) : Math.min(255, 40 + gray * 1.2)
    data[i] = data[i + 1] = data[i + 2] = value
  }
  ctx.putImageData(frame, 0, 0)
  return canvas
}

export function fileToImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read that image'))
    }
    img.src = url
  })
}
