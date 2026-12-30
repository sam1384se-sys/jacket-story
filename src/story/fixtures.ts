// What stands along the streets, from tools/quarter.py. Each has its back to a
// wall, clear of doors, windows, finds and hiding places. The last number is a
// quarter turn. The places were searched for once and are then left alone.
export const fixtures: readonly (readonly [name: string, x: number, z: number, turn: number])[] = [
  ['pole', 35.77, -16.34, 2], ['pole', -17.59, -14.63, 1], ['pole', -17.63, 7.3, 1], ['pole', 21.33, -6.87, 1], ['pole', 20.57, 29.92, 3], ['pole', -32.24, -16.3, 2],
  ['pole', -9.89, 19.67, 2], ['pole', -14.4, -30.68, 3], ['pole', 36.43, 22.91, 1], ['pole', 25.27, -31.43, 2], ['phonebooth', 21.78, -13.59, 1], ['phonebooth', 25.87, 31.77, 0],
  ['phonebooth', -17.27, 13.28, 1], ['cart', -5.88, -16.71, 2], ['cart', 21.78, 21.28, 2], ['cart', -20.32, 4.32, 2], ['cabinet', -25.67, -4.62, 0], ['cabinet', -3.58, -9.98, 1],
  ['cabinet', 32.6, -31.4, 2], ['cabinet', -28.84, 16.4, 0], ['cabinet', 3.61, 27.81, 3], ['cabinet', 21.39, -10.16, 1], ['postbox', -32.59, -31.45, 2], ['postbox', -34.39, 19.7, 2],
  ['postbox', 34.55, -19.63, 0], ['postbox', -14.32, -13.98, 3], ['firewood', -23.99, 4.46, 2], ['firewood', 23.38, -6.7, 3], ['firewood', -34.78, -19.45, 0], ['firewood', 6.42, 31.5, 0],
  ['firewood', 36.5, -20.91, 1], ['firewood', -11.55, -19.48, 0], ['firewood', -3.38, 10.62, 1], ['motorbike', 22.24, -31.65, 2], ['motorbike', -3.36, -6.07, 1],
  ['motorbike', 5.84, -16.57, 2], ['motorbike', -28.37, -16.65, 2], ['motorbike', -11.1, -16.54, 2], ['motorbike', 18.52, 23.83, 1], ['motorbike', 26.35, -4.48, 0],
  ['ladder', 23.47, -15.72, 3], ['ladder', -3.47, 15.76, 1], ['ladder', -17.48, -10.22, 1], ['ladder', 36.64, -30.34, 1], ['cabledrum', -14.67, 9.99, 3], ['cabledrum', -3.31, -25.94, 1],
  ['cabledrum', 30.93, -16.8, 2], ['cabledrum', -34.91, -16.81, 2], ['bricks', -30.47, -19.37, 0], ['bricks', 21.96, 31.56, 0], ['bricks', -3.38, -21.85, 1], ['bricks', -17.29, -6.23, 1],
  ['bricks', -5.69, 19.37, 2], ['planter', -14.52, 6.89, 3], ['planter', -3.58, 6.58, 1], ['planter', -32.52, 16.54, 0], ['planter', -6.49, -19.55, 0], ['planter', -19.32, -19.54, 0],
  ['planter', -36.42, -13.88, 3], ['planter', 25.5, -16.48, 2], ['planter', -19.29, -31.5, 2], ['planter', 34.37, 31.48, 0], ['hydrant', -36.33, 10.89, 3], ['hydrant', -5.98, 31.4, 0],
  ['hydrant', -29.04, -31.31, 2], ['hydrant', 19.65, -29.5, 3], ['hydrant', -36.35, 29.04, 3], ['signpost', -17.73, 10.07, 1], ['signpost', -8.08, -16.28, 2],
  ['signpost', 12.86, -16.28, 2], ['signpost', 3.73, 23.1, 3], ['signpost', 36.32, 26.42, 1], ['signpost', -36.32, -22.85, 3], ['signpost', 20.79, -4.68, 0], ['cypress', 6.97, 7.12, 2],
  ['cypress', 5.7, 14.57, 1], ['cypress', 15.21, 10.04, 3], ['cypress', 26.86, 7.03, 3], ['cypress', 15.86, 18.5, 1], ['cypress', 25.34, 17.36, 2], ['cypress', 32.94, 15.07, 2],
  ['swing', 34.92, 10.38, 0], ['slide', 15.08, 13.83, 2], ['seesaw', 5.28, 17.42, 3], ['bollards', 8.9, 9.59, 3], ['bollards', 8.46, 16.44, 1], ['bollards', 21.54, 7.17, 0],
  ['bollards', 30.36, 14.99, 0], ['sled', 14.53, 21.23, 2], ['sled', -14.76, -21.12, 3], ['sled', 26.57, -19.23, 0], ['sled', 3.26, -14.62, 3], ['cat', 21.12, -19.72, 0],
  ['cat', -17.75, 19.62, 2], ['cat', -17.71, -22.74, 1], ['cat', -36.35, -6.24, 3], ['cat', 3.64, -9.4, 3], ['cat', -18.61, -4.69, 0],
]
/** Width, depth and height of what stops a walker. The rest is stepped over. */
export const bulk: Record<string, readonly [number, number, number]> = {
  pole: [0.36, 0.36, 7], phonebooth: [1.04, 1.04, 2.4], cart: [1.9, 1, 1.2], cabinet: [1.08, 0.5, 1.5], postbox: [0.46, 0.4, 1.4], firewood: [1.9, 0.75, 1.1], motorbike: [1.9, 0.7, 1], ladder: [0.6, 0.8, 1.5],
  cabledrum: [1, 1.1, 1.1], bricks: [1.9, 0.6, 0.5], planter: [1.4, 0.6, 0.9], hydrant: [0.36, 0.36, 0.8], signpost: [0.2, 0.2, 2.6], cypress: [0.6, 0.6, 4], swing: [3, 1.5, 2.3], slide: [0.7, 3, 2.2], seesaw: [2.8, 0.4, 0.9], bollards: [2, 0.2, 0.7],
}
/** How far each keeps the drifts and heaps of snow away. */
export const girth = (name: string) => (bulk[name] ? Math.max(bulk[name][0], bulk[name][1]) / 2 : 0.3)
