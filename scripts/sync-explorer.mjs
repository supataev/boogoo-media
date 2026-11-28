// Copies the Mandelbrot explorer, byte for byte, from the fractol repo (branch `explorer`)
// into public/apps/mandelbrot/index.html. The explorer is developed elsewhere; never edit the copy.
//   node scripts/sync-explorer.mjs [path-to-fractol-repo]
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'

const repo = process.argv[2] || process.env.FRACTOL_REPO || '/Volumes/DISTR/PROGRAMS/ECOLE 42/fractol'
const ref = process.env.EXPLORER_REF || 'explorer'
const file = execFileSync('git', ['-C', repo, 'show', `${ref}:explorer/index.html`])
const commit = execFileSync('git', ['-C', repo, 'rev-parse', '--short', ref]).toString().trim()
mkdirSync('public/apps/mandelbrot', { recursive: true })
writeFileSync('public/apps/mandelbrot/index.html', file)
const sha = createHash('sha256').update(file).digest('hex').slice(0, 12)
writeFileSync('public/apps/mandelbrot/VERSION.txt', `fractol ${ref} @ ${commit}  sha256:${sha}  ${file.length} bytes\n`)
console.log(`explorer: ${ref} @ ${commit}, ${file.length} bytes, sha256 ${sha}`)
