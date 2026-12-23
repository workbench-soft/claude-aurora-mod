// The engine's runtime has the base64 methods of ES2026, which the es2023 lib of its tsconfig lacks.
interface Uint8Array {
  toBase64(): string
}

interface Uint8ArrayConstructor {
  fromBase64(base64: string): Uint8Array
}
