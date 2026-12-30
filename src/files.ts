import * as T from 'three'

// The console package has no server behind it. There every model, picture and
// song comes along inside scripts, and `apps/ps4/game.mjs` leaves them here.
const packed = (globalThis as { __PACKED__?: Record<string, string> }).__PACKED__
/** Where a file of the public folder really is. */
export const file = (path: string) => packed?.[path.replace(/^\.\//, '')] ?? path
/** Songs that a private package may carry (SONGS=DIR in the build scripts of apps/). They are not in the repository. */
export const carried = (path: string) => !!packed?.[path] || (!!import.meta.env?.VITE_SONGS && /^songs\/(den|lab)\.ogg$/.test(path))
if (packed) T.DefaultLoadingManager.setURLModifier(file)
