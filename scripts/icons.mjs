/**
 * Generates the PWA icons from the Metavallo mark.
 * Run with: npm run icons
 */
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const MARK = `
  <g transform="translate(0 -33)">
    <path d="M102 326 H169 L209 206 L268 372 L314 262 H358" fill="none" stroke="#FFFFFF" stroke-width="33" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="388" cy="262" r="24" fill="#9BC7AB"/>
  </g>`

function iconSvg({ scale = 1 } = {}) {
  const mark = scale === 1
    ? MARK
    : `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${MARK}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="#1F7049"/>
    ${mark}
  </svg>`
}

await mkdir('public/icons', { recursive: true })

const targets = [
  { file: 'public/icons/icon-192.png', size: 192, scale: 1 },
  { file: 'public/icons/icon-512.png', size: 512, scale: 1 },
  { file: 'public/icons/maskable-512.png', size: 512, scale: 0.72 },
  { file: 'public/icons/apple-touch-icon.png', size: 180, scale: 0.92 },
]

for (const target of targets) {
  await sharp(Buffer.from(iconSvg({ scale: target.scale })))
    .resize(target.size, target.size)
    .png()
    .toFile(target.file)
  console.log(`wrote ${target.file}`)
}
