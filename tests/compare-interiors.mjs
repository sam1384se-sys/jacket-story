import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const [baseline = 'night-before', current = 'night-after'] = process.argv.slice(2)
const before = join('artifacts', baseline),
  after = join('artifacts', current)
const read = (folder) => JSON.parse(readFileSync(join(folder, 'views.json'), 'utf8'))
const a = read(before),
  b = read(after)
assert.deepEqual(a.errors, [])
assert.deepEqual(b.errors, [])
const rooms = ['cold', 'fire', 'lounge', 'window', 'kitchen', 'bedroom', 'hall', 'yard', 'chase', 'menu']
for (const name of rooms) {
  const first = a.views[name],
    last = b.views[name]
  assert.equal(first.state, last.state)
  assert.equal(first.heater, last.heater)
  for (const k of ['x', 'z', 'yaw', 'pitch'])
    assert(Math.abs(first.player[k] - last.player[k]) < 0.01, name + ' moved on ' + k)
}
function grid(names, width, output) {
  const file = join(after, output + '.ffconcat')
  writeFileSync(file, names.map((name) => "file '" + name + ".jpg'").join('\n') + '\n')
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    file,
    '-vf',
    'scale=' + width + ':-2,tile=2x' + names.length / 2 + ':padding=3',
    '-frames:v',
    '1',
    '-q:v',
    '2',
    join(after, output + '.jpg'),
  ])
}
grid(rooms, 552, 'sheet')
const source = relative(after, before).replaceAll('\\', '/')
grid(
  ['fire', 'kitchen', 'bedroom', 'hall', 'lounge', 'window', 'yard', 'chase'].flatMap((name) => [
    source + '/' + name,
    name,
  ]),
  480,
  'compare',
)
console.log('PASS', rooms.length, 'aligned views')
