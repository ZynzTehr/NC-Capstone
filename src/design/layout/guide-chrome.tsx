// src/design/layout/guide-chrome.tsx
// Context shared from Frame to full-bleed third-build spreads so each spread can place GuideHeader
// (and Wren's Ask slot) in its own layout while Frame owns the single Wren instance and shared dialogs.
import { createContext, useContext, type MouseEvent } from 'react'

export type GuideChrome = {
  setAskSlot: (node: HTMLElement | null) => void
  showWren: boolean
  openHumanHelp: (event?: MouseEvent<HTMLElement>) => void
  openSaveOptions: (event?: MouseEvent<HTMLElement>) => void
}

const DEFAULT_CHROME: GuideChrome = {
  setAskSlot: () => undefined,
  showWren: false,
  openHumanHelp: () => undefined,
  openSaveOptions: () => undefined,
}

export const GuideChromeContext = createContext<GuideChrome>(DEFAULT_CHROME)

export function useGuideChrome(): GuideChrome {
  return useContext(GuideChromeContext)
}
