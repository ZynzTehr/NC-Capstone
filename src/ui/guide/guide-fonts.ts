// src/ui/guide/guide-fonts.ts
// The single audited guide font loader using FontFace API so CSS stylesheets stay free of @font-face and url().
import { useEffect } from 'react'
import { LANDING_FILES } from '../landing/landing-assets'
import { GUIDE_FILES } from './guide-assets'

type FaceSpec = {
  family: string
  path: string | undefined
  descriptors?: FontFaceDescriptors
}

const GUIDE_FACES: readonly FaceSpec[] = [
  { family: 'Newsreader', path: GUIDE_FILES.newsreader, descriptors: { weight: '400 600', style: 'normal' } },
  { family: 'Newsreader', path: GUIDE_FILES.newsreaderItalic, descriptors: { weight: '400 600', style: 'italic' } },
  { family: 'DM Sans', path: GUIDE_FILES.dmSans, descriptors: { weight: '400 500', style: 'normal' } },
  { family: 'DM Sans', path: GUIDE_FILES.dmSansSemibold, descriptors: { weight: '600 800', style: 'normal' } },
  { family: 'Hand', path: GUIDE_FILES.hand, descriptors: { weight: '400', style: 'normal' } },
]

const ANTON_FACE: FaceSpec = {
  family: 'Anton',
  path: LANDING_FILES.antonLatin,
  descriptors: { weight: '400', style: 'normal' },
}

let guideStarted = false
let antonStarted = false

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

/** Loads the closed set of local guide fonts once on mount so Start renders with final metrics under the opening film,
 *  and ensures Anton is present after the film ends. */
export function useGuideFonts(active: boolean): void {
  useEffect(() => {
    if (typeof FontFace === 'undefined') return
    if (!guideStarted) {
      guideStarted = true
      for (const spec of GUIDE_FACES) loadFace(spec)
    }
    if (active && !antonStarted) {
      antonStarted = true
      const alreadyLoaded = [...document.fonts].some((face) => face.family.replaceAll('"', '') === 'Anton')
      if (!alreadyLoaded) loadFace(ANTON_FACE)
    }
  }, [active])
}
