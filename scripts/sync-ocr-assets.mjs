/**
 * Copy the OCR runtime (worker, wasm core, English model) out of node_modules
 * and into public/ocr, so the app serves them itself.
 *
 * tesseract.js otherwise pulls these from a public CDN at scan time, which
 * makes the headline feature depend on a third party and fail offline or behind
 * a restrictive network. These files are generated, so they are gitignored and
 * refreshed by `npm run dev` / `npm run build`.
 */
import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'public', 'ocr')

function packageDir(pkg) {
  return dirname(require.resolve(`${pkg}/package.json`))
}

// The worker probes the CPU at runtime and asks for the fastest core it can
// use, so every LSTM variant has to be available — only one is ever fetched.
const CORE_VARIANTS = [
  'tesseract-core-lstm',
  'tesseract-core-simd-lstm',
  'tesseract-core-relaxedsimd-lstm',
]

const sources = [
  join(packageDir('tesseract.js'), 'dist', 'worker.min.js'),
  ...CORE_VARIANTS.flatMap((name) => [
    join(packageDir('tesseract.js-core'), `${name}.wasm.js`),
    join(packageDir('tesseract.js-core'), `${name}.wasm`),
  ]),
  join(packageDir('@tesseract.js-data/eng'), '4.0.0_best_int', 'eng.traineddata.gz'),
]

mkdirSync(outDir, { recursive: true })

let copied = 0
for (const source of sources) {
  if (!existsSync(source)) {
    console.error(`[ocr-assets] missing ${source} — run npm install`)
    process.exit(1)
  }
  const target = join(outDir, source.split('/').pop())
  // Skip files that are already in place and the same size.
  if (existsSync(target) && statSync(target).size === statSync(source).size) continue
  copyFileSync(source, target)
  copied += 1
}

console.log(
  copied === 0
    ? '[ocr-assets] public/ocr is up to date'
    : `[ocr-assets] copied ${copied} file(s) into public/ocr`,
)
