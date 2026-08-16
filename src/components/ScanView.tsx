import { useCallback, useEffect, useRef, useState } from 'react'
import { fileToImage, preprocess, recognize } from '../lib/ocr'
import { extractServingUnit, guessProductName, parseLabel } from '../lib/parseLabel'
import { blankProduct } from '../lib/storage'
import type { Product } from '../lib/types'

type Stage = 'idle' | 'camera' | 'working' | 'error'

interface Props {
  onScanned: (draft: Product, foundFields: string[], rawText: string) => void
}

export function ScanView({ onScanned }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [stage, setStage] = useState<Stage>('idle')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
  }, [])

  useEffect(() => stopCamera, [stopCamera])

  const startCamera = useCallback(async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } },
      })
      streamRef.current = stream
      setStage('camera')
      // The <video> mounts with this state change, so attach on the next frame.
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          void videoRef.current.play()
        }
      })
    } catch {
      setStage('error')
      setError(
        'No camera available. On desktop this is normal — use “Upload a photo” instead, or type the label in by hand.',
      )
    }
  }, [])

  const handleText = useCallback(
    (text: string) => {
      const parsed = parseLabel(text)
      const draft: Product = {
        ...blankProduct(),
        name: guessProductName(text),
        servingSize: parsed.servingSize,
        servingUnit: parsed.servingSize ? extractServingUnit(parsed.servingSize) : 'serving',
        servingsPerContainer: parsed.servingsPerContainer,
        perServing: parsed.nutrition,
      }
      onScanned(draft, parsed.found, text)
      setStage('idle')
      setProgress(0)
    },
    [onScanned],
  )

  const runOcr = useCallback(
    async (source: HTMLVideoElement | HTMLImageElement) => {
      setStage('working')
      setProgress(0)
      try {
        const canvas = preprocess(source)
        const { text } = await recognize(canvas, setProgress)
        handleText(text)
      } catch (err) {
        setStage('error')
        setError(err instanceof Error ? err.message : 'Scan failed. Try again with more light.')
      }
    },
    [handleText],
  )

  const capture = useCallback(async () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    stopCamera()
    await runOcr(video)
  }, [runOcr, stopCamera])

  const onFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return
      try {
        const img = await fileToImage(file)
        await runOcr(img)
      } catch (err) {
        setStage('error')
        setError(err instanceof Error ? err.message : 'Could not read that image')
      }
    },
    [runOcr],
  )

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>Scan a nutrition label</h2>
        <p className="muted">
          Fill the frame with the Nutrition Facts panel, hold steady, and keep it flat. You will get
          a chance to correct anything before it is saved.
        </p>
      </header>

      {stage === 'camera' && (
        <div className="camera">
          <video ref={videoRef} playsInline muted />
          <div className="camera-guide" />
          <div className="camera-actions">
            <button className="btn primary big" onClick={capture}>
              Capture
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                stopCamera()
                setStage('idle')
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {stage === 'working' && (
        <div className="working">
          <div className="spinner" />
          <p>Reading the label…</p>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
          <p className="muted small">First scan downloads the OCR model — later scans are faster.</p>
        </div>
      )}

      {(stage === 'idle' || stage === 'error') && (
        <div className="scan-actions">
          <button className="btn primary big" onClick={startCamera}>
            📷 Open camera
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            🖼️ Upload a photo
          </button>
          <button
            className="btn ghost"
            onClick={() => onScanned(blankProduct(), [], '')}
          >
            ✍️ Enter by hand
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(e) => {
              void onFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </div>
      )}

      {error && <p className="error">{error}</p>}
    </section>
  )
}
