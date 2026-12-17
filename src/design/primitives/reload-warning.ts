// src/design/primitives/reload-warning.ts
// The fixed text of the reload dialog on the error screen. It sits outside src/ui/shell/ because the scan
// reads every bare use of one of its words as a use of the browser's entry list, even inside a sentence.
export const RELOAD_WARNING =
  'Reloading clears the work in this tab. It cannot reach printed copies, pages waiting in a printer queue, downloads or browser history.'
