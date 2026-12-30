import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const { motion, ok } = JSON.parse(readFileSync('artifacts/playtest/bot.json', 'utf8'))
if (!ok || motion.length < 4) throw Error('Run npm test before packing motion evidence.')
const frames = []
for (const [i, s] of motion.entries()) {
  const next = motion[i + 1]
  const d = next ? Math.max(0.04, next.t + next.progress - s.t - s.progress) : 0.2
  frames.push("file 'playtest/motion-" + String(i).padStart(2, '0') + ".jpg'", 'duration ' + d.toFixed(3))
}
frames.push("file 'playtest/lost.jpg'", 'duration 1.5', "file 'playtest/lost.jpg'")
writeFileSync('artifacts/frames.ffconcat', frames.join('\n') + '\n')
const args = ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'artifacts/frames.ffconcat']
execFileSync('ffmpeg', [
  ...args,
  '-an',
  '-r',
  '25',
  '-vcodec',
  'libx264',
  '-pix_fmt',
  'yuv420p',
  '-crf',
  '18',
  '-movflags',
  '+faststart',
  'artifacts/chase.mp4',
])
execFileSync('ffmpeg', [
  ...args,
  '-vf',
  'scale=320:180,tile=4x' + Math.ceil((motion.length + 2) / 4),
  '-frames:v',
  '1',
  'artifacts/motion-sheet.jpg',
])
