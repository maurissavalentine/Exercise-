# NutriScan

Scan a nutrition label once. From then on, log it by saying what you ate.

> "I just ate a piece of Dave's bread" → 110 cal, 5g protein added to today.

## What it does

- **Scan a label.** Point the camera at a Nutrition Facts panel. OCR runs
  on-device and pulls out calories, protein, carbs, fat, fiber, sugar, sodium,
  and the serving size. You confirm the numbers before anything is saved.
- **Remembers products.** Every scan is saved with a name and any nicknames you
  give it ("daves bread", "protein shake").
- **Logs in plain English.** Type what you ate. Quantities are understood —
  "two slices", "half a bagel", "90g of oats", "a container of chobani".
- **Tallies your day.** Calories and protein against your daily goals, with the
  other macros underneath and a running history per day.

Everything is stored in the browser on your device. There is no account and no
server: photos are never uploaded, OCR runs in a web worker on the phone, and
the log lives in `localStorage`. The app talks to no third party at all — the
OCR runtime and language model are served from the app itself, so scanning works
offline.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # 53 unit tests over the parser, the matcher, and the maths
npm run build    # production bundle in dist/
```

`npm install` pulls the OCR model (~3 MB) as a dev dependency; `dev` and `build`
copy it and the wasm runtime into `public/ocr/` via
`scripts/sync-ocr-assets.mjs`. Those copies are generated and gitignored.

To use the camera you need HTTPS or `localhost` — that is a browser rule for
`getUserMedia`. On a phone, run `npm run dev -- --host` and open the printed
network URL over HTTPS, or deploy `dist/` to any static host. Add it to your
home screen and it behaves like an app.

## How the pieces fit

| File | Role |
| --- | --- |
| `src/lib/ocr.ts` | Camera frame → grayscale + contrast stretch → Tesseract |
| `scripts/sync-ocr-assets.mjs` | Vendors the OCR worker, wasm core and model |
| `src/lib/parseLabel.ts` | OCR text → nutrition numbers, serving size, name |
| `src/lib/quickLog.ts` | "I just ate a piece of Dave's bread" → product + servings |
| `src/lib/nutrition.ts` | Scaling a serving, summing a day |
| `src/lib/storage.ts` | localStorage persistence |
| `src/lib/useNutritionStore.ts` | App state: products, log, goals, daily totals |
| `src/components/` | Scan, review/edit, quick log, today, saved, goals |

### Reading a label

Nutrition panels are small print, so accuracy comes mostly from preprocessing:
the frame is upscaled, converted to grayscale, and contrast-stretched around the
image mean before OCR sees it.

The parser then works label-by-label rather than trying to understand the panel
as a whole. Two habits of real OCR output drive its design:

- **Values wrap.** "Protein" and "24g" often land on separate lines, so a value
  may sit one newline after its label — but only spaces and punctuation are
  allowed in between, so a row with an unreadable number can never steal the
  next row's value.
- **Letters become digits.** `l5O` is `150`. Digit-shaped letters are repaired
  inside numbers only; words are never touched.

Rows that nest are read most-specific-first: "Total Fat" beats a bare "Fat",
"Total Sugars" beats "Added Sugars". Anything unreadable comes back blank for
you to type in — the app never guesses a number onto your log.

### Understanding a phrase

`parseQuickLog` strips the filler ("I just ate…", "…for lunch"), reads a
quantity, and matches the rest against your saved products. Matching scores both
how much of your phrase the product covers and how much of the product your
phrase covers, so "daves bread" prefers *Dave's Killer Bread* over a product
literally named *Bread*. Ties are broken by what you log most often, and genuine
near-ties are shown as a pick-list instead of being guessed at.

A quantity in grams is converted using the gram weight in the serving size
("1 slice (45g)" means 90g is 2 servings). Countable units — slices, pieces,
scoops, bars — each count as one serving.

## Limits worth knowing

- OCR needs a flat, well-lit, in-focus panel. Glare and curved packaging are the
  usual causes of a bad read; that is why the review screen exists. In testing,
  the nutrient rows come back reliably while stray characters can still creep
  into free text like the serving size ("45g" read as "459g") — check it before
  saving.
- Only packaged foods with a label are supported. There is no food database
  behind this, so an apple has to be entered by hand once.
- Data lives in one browser on one device. Clearing site data clears the log.
