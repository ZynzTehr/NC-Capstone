// src/ui/guide/guide-assets.ts
// The single closed manifest of immutable third-build guide art and fonts under /guide/.
// Every guide image and font path is read from this object so no user input or dynamic path can trigger a request.
const PRESENT: ReadonlySet<string> = new Set(GUIDE_FILE_NAMES)

function file(name: string): string | undefined {
  return PRESENT.has(name) ? `/guide/${name}` : undefined
}

export const GUIDE_FILES = {
  // Photographic scenes (1122x1402)
  ride: file('ride.webp'),
  table: file('table.webp'),
  market: file('market.webp'),
  call: file('call.webp'),
  night: file('night.webp'),
  lamp: file('lamp.webp'),
  // Tactile materials and cover denim
  pocket: file('pocket.webp'),
  twill: file('twill.webp'),
  paper: file('paper.webp'),
  green: file('green.webp'),
  yellow: file('yellow.webp'),
  red: file('red.webp'),
  // Physical objects
  chip: file('chip.webp'),
  patch: file('patch.webp'),
  phone: file('phone.webp'),
  food: file('food.webp'),
  pencil: file('pencil.webp'),
  coin: file('coin.webp'),
  key: file('key.webp'),
  sprout: file('sprout.webp'),
  clip: file('clip.webp'),
  // Guide fonts
  antonLatin: file('anton-latin.woff2'),
  dmSans: file('dm-sans.ttf'),
  dmSansSemibold: file('dm-sans-semibold.ttf'),
  newsreader: file('newsreader.ttf'),
  newsreaderItalic: file('newsreader-italic.ttf'),
  hand: file('hand.woff2'),
} as const

export type GuideFileKey = keyof typeof GUIDE_FILES

export type GuideImageKey = Exclude<
  GuideFileKey,
  'antonLatin' | 'dmSans' | 'dmSansSemibold' | 'newsreader' | 'newsreaderItalic' | 'hand'
>

export type GuideSceneKey = 'ride' | 'table' | 'market' | 'call' | 'night' | 'lamp'

/** Closed list of all 27 files expected under public/guide/. Pinned by scripts/guide-assets.test.ts. */
export const KNOWN_GUIDE_FILE_NAMES: readonly string[] = [
  'anton-latin.woff2',
  'call.webp',
  'chip.webp',
  'clip.webp',
  'coin.webp',
  'dm-sans-semibold.ttf',
  'dm-sans.ttf',
  'food.webp',
  'green.webp',
  'hand.woff2',
  'key.webp',
  'lamp.webp',
  'market.webp',
  'newsreader-italic.ttf',
  'newsreader.ttf',
  'night.webp',
  'paper.webp',
  'patch.webp',
  'pencil.webp',
  'phone.webp',
  'pocket.webp',
  'red.webp',
  'ride.webp',
  'sprout.webp',
  'table.webp',
  'twill.webp',
  'yellow.webp',
]

/** Fixed, deterministic image order fetched once upon entering the guide, independent of chapter or user entries. */
export const GUIDE_IMAGE_KEYS: readonly GuideImageKey[] = [
  'paper',
  'twill',
  'pocket',
  'patch',
  'chip',
  'clip',
  'ride',
  'table',
  'market',
  'call',
  'night',
  'lamp',
  'green',
  'yellow',
  'red',
  'food',
  'phone',
  'pencil',
  'coin',
  'key',
  'sprout',
]
