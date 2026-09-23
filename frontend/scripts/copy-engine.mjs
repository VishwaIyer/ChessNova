// Copies the Stockfish engine from node_modules into public/engine so the app serves it itself
// (no third-party CDN at runtime). Runs automatically before `npm run dev` and `npm run build`.
//
// We ship the "lite single-threaded" build: about 7 MB, works in every modern browser and needs no
// special cross-origin headers. Stockfish is GPL-3.0: the licence file is copied alongside the engine and
// the app links to the engine's source code (see the About section of the app).
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'node_modules', 'stockfish')
const target = join(root, 'public', 'engine')

const files = [
  ['bin/stockfish-18-lite-single.js', 'stockfish.js'],
  ['bin/stockfish-18-lite-single.wasm', 'stockfish.wasm'],
  ['Copying.txt', 'STOCKFISH-LICENSE.txt'],
]

if (!existsSync(source)) {
  console.error('stockfish package not found; run npm install first')
  process.exit(1)
}
mkdirSync(target, { recursive: true })
for (const [from, to] of files) {
  copyFileSync(join(source, from), join(target, to))
}
console.log('Stockfish engine copied to public/engine')
