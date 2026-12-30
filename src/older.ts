// Two things browsers before 2022 lack. This module has to load first.
if (!Array.prototype.at)
  Object.defineProperty(Array.prototype, 'at', {
    configurable: true,
    writable: true,
    value(this: unknown[], n: number) {
      return this[n < 0 ? this.length + n : n]
    },
  })
globalThis.structuredClone ??= <T>(value: T): T => JSON.parse(JSON.stringify(value))
export {}
