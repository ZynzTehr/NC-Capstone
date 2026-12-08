// src/qrcode.d.ts
// The one function of the qrcode package that the app uses (ticket 60, stage D, question 9: no types package, a declaration in the
// app instead). Only src/ui/parts/qr-square.tsx and its test import the package.
declare module 'qrcode' {
  export type QrSegment = { data: string; mode: 'alphanumeric' | 'numeric' | 'byte' }
  export type QrOptions = { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H'; version?: number; maskPattern?: number }
  export type QrCode = {
    version: number
    segments: { mode: { id: string } }[]
    modules: { size: number; get(row: number, column: number): number }
  }
  export function create(data: string | readonly QrSegment[], options?: QrOptions): QrCode
}
