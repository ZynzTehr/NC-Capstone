// scripts/camera-file.test.ts
// Row RM6 of ticket 60 (stage D, tier 3): the camera file keeps no picture and sends nothing. It reads src/ui/screens/continue/camera.ts
// as text, which a test under src/ui cannot do, and lists the names that would keep or send a frame.
import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vite-plus/test'

const source = readFileSync('src/ui/screens/continue/camera.ts', 'utf8')

const NAMES = [
  'MediaRecorder',
  'ImageCapture',
  'toDataURL',
  'toBlob',
  'createObjectURL',
  'FileReader',
  'Worker',
  'fetch',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'XMLHttpRequest',
  'WebSocket',
  'sendBeacon',
  'clipboard',
  'serviceWorker',
  'console',
  'convertToBlob',
  'captureStream',
  'createImageBitmap',
  'OffscreenCanvas',
  'putImageData',
  'FormData',
  'Blob',
  'history',
  'location',
  'cookie',
]

describe('RM6 the camera file keeps no picture and sends nothing', () => {
  test('none of these names is in camera.ts', () => {
    for (const name of NAMES) expect(source.includes(name), name).toBe(false)
  })
  test('it draws to one canvas, reads the pixels with getImageData, and clears the canvas and sets it to 0 by 0 when it stops', () => {
    expect(source.match(/createElement\('canvas'\)/g)).toHaveLength(1)
    expect(source).toContain('getImageData')
    expect(source).toContain('clearRect')
    expect(source).toMatch(/\.width = 0/)
    expect(source).toMatch(/\.height = 0/)
  })
  test('it asks for the camera in one place, the back one, with no sound, and uses only the media devices of navigator', () => {
    expect(source.match(/getUserMedia\(/g)).toHaveLength(1)
    expect(source).toContain("facingMode: 'environment'")
    expect(source).toContain('audio: false')
    expect(source.match(/\bnavigator\b/g)).toHaveLength(2)
    expect(source).toContain('navigator.mediaDevices === undefined')
    expect(source).toContain('navigator.mediaDevices.getUserMedia(')
  })
  test('it names jsqr in one place only, the one dynamic import, and never in a static import', () => {
    expect(source.match(/jsqr/g)).toHaveLength(1)
    expect(source).toContain("import('jsqr')")
    expect(source).not.toMatch(/from\s*['"]jsqr['"]/)
    expect(source.match(/\bimport\s*\(/g)).toHaveLength(1)
  })
  test('it reads a frame at most 8 times a second and at most 640 pixels on its long side', () => {
    expect(source).toContain('export const FRAMES_PER_SECOND = 8')
    expect(source).toContain('export const FRAME_LONG_SIDE = 640')
  })
  test('it holds the page hidden, a track that ends and a stop in one release', () => {
    expect(source).toContain("track.addEventListener('ended'")
    expect(source).toContain("'visibilitychange'")
    expect(source.match(/track\.stop\(\)/g)).toHaveLength(1)
  })
})
