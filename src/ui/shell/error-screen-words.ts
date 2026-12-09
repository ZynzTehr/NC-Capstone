// src/ui/shell/error-screen-words.ts
// The heading of the app's error screen and its title (ticket 61, stage 3e, the owner's answers of 2026-12-08, ticket 35). The title
// follows the heading in the shell's `Title - Name` pattern.
export const ERROR_HEADING = 'Sorry, this screen hit a snag'

export function errorTitle(siteName: string): string {
  return `${ERROR_HEADING} - ${siteName}`
}
