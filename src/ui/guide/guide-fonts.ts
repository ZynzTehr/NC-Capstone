// src/ui/guide/guide-fonts.ts
// Guide font loader using FontFace API (replaced by native @font-face in Phase 2).
import { useEffect } from 'react'
import { GUIDE_FILES } from './guide-assets'

type FaceSpec = {
  family: string
  path: string | undefined
  descriptors?: FontFaceDescriptors
}

const GUIDE_FACES: readonly FaceSpec[] = [
  { family: 'Anton', path: GUIDE_FILES.antonLatin, descriptors: { weight: '400', style: 'normal' } },
  { family: 'Newsreader', path: GUIDE_FILES.newsreader, descriptors: { weight: '400 600', style: 'normal' } },
  { family: 'Newsreader', path: GUIDE_FILES.newsreaderItalic, descriptors: { weight: '400 600', style: 'italic' } },
  { family: 'DM Sans', path: GUIDE_FILES.dmSans, descriptors: { weight: '400 500', style: 'normal' } },
  { family: 'DM Sans', path: GUIDE_FILES.dmSansSemibold, descriptors: { weight: '600 800', style: 'normal' } },
  { family: 'Hand', path: GUIDE_FILES.hand, descriptors: { weight: '400', style: 'normal' } },
]

let guideStarted = false

function loadFace(spec: FaceSpec): void {
  if (spec.path === undefined) return
  const face = new FontFace(spec.family, `url(${spec.path})`, spec.descriptors)
  face.load().then(
    () => {
      document.fonts.add(face)
    },
    () => {
      // Fallback system stack renders immediately if a font file cannot load.
    },
  )
}

/** Loads the closed set of local guide fonts once on mount. */
export function useGuideFonts(): void {
  useEffect(() => {
    if (typeof FontFace === 'undefined' || guideStarted) return
    guideStarted = true
    for (const spec of GUIDE_FACES) loadFace(spec)
  }, [])
}
