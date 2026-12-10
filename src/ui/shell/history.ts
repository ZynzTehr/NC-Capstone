// src/ui/shell/history.ts
// The only code that reads or writes the browser's entry list and its address. Every write passes the
// state and an empty title and nothing else, so the address stays the origin.
import type { ScreenId } from './screens'

export type EntryState = { app: true; screen: ScreenId; load: string }

/** Eight random bytes as 16 lowercase hex characters. */
export function makeLoadId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function entryFor(screen: ScreenId, loadId: string): EntryState {
  return { app: true, screen, load: loadId }
}

export function writeFirstEntry(loadId: string): void {
  const state = entryFor('start', loadId)
  history.replaceState(state, '', '/')
}

export function replaceEntry(screen: ScreenId, loadId: string): void {
  const state = entryFor(screen, loadId)
  history.replaceState(state, '', '/')
}

export function pushEntry(screen: ScreenId, loadId: string): void {
  const state = entryFor(screen, loadId)
  history.pushState(state, '', '/')
}

export function replaceWithStart(loadId: string): void {
  const state = entryFor('start', loadId)
  history.replaceState(state, '', '/')
}

/** Calls the listener with the state of the entry the browser stepped to. Returns the remover. */
export function onEntry(listener: (state: unknown) => void): () => void {
  const handler = () => listener(history.state as unknown)
  window.addEventListener('popstate', handler)
  return () => window.removeEventListener('popstate', handler)
}

/** Steps the browser back one entry. */
export function goBack(): void {
  history.back()
}

export function reloadPage(): void {
  location.reload()
}
