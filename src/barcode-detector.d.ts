// src/barcode-detector.d.ts
// The browser's own barcode reader, which TypeScript's DOM library does not declare (ticket 60, stage D). The camera file asks
// for it with `typeof BarcodeDetector !== 'undefined'` and no holder object, and lists `qr_code` before it trusts it.
declare class BarcodeDetector {
  constructor(options?: { formats?: string[] })
  static getSupportedFormats(): Promise<string[]>
  detect(source: ImageBitmapSource): Promise<{ rawValue: string }[]>
}
