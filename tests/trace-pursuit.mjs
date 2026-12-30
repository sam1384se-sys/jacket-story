// Standalone diagnostic map from two Playwright traces, never bundled in the game.
import { readFileSync, writeFileSync } from 'node:fs'
import { walls, furniture, doors } from '../src/sim.ts'

const dir = 'artifacts/pursuit/'
const trace = JSON.parse(readFileSync(dir + 'browser.json', 'utf8'))
if (!trace.ok) throw Error('Run npm run test:pursuit first')
const rect = (b) =>
  '<rect x="' + (b.x - b.w / 2) + '" y="' + (b.z - b.d / 2) + '" width="' + b.w + '" height="' + b.d + '"/>'
const data = trace.runs.map((r) =>
  r.frames.map((f) => [
    f.time,
    f.mode,
    f.player.x,
    f.player.z,
    f.enemy.x,
    f.enemy.z,
    f.enemy.yaw,
    f.sight,
    f.hidden,
    f.memory?.x,
    f.memory?.z,
    f.travel[0],
    f.state,
    f.subtitle,
  ]),
)
const doc = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Inspector pursuit · Browser replay</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;background:#0b1521;color:#e5e9f1;max-width:950px;padding:24px;font:15px/1.5 system-ui,sans-serif}
header,footer,.row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px}
h1{font-size:23px;margin:0}small{color:#98b3ca}select,button{background:#193149;border:1px solid #40617d;border-radius:6px;color:inherit;padding:9px;font:inherit}
main{border:1px solid #344d62;border-radius:10px;margin:18px 0;overflow:hidden;background:#101e2c}
svg{display:block;width:100%;max-height:57vh}svg text{fill:#7894ac;font:500 .27px system-ui;letter-spacing:.03px;text-anchor:middle}
.row{padding:10px 16px}#msg{min-height:44px;background:#172b3f;color:#ffd691;font:18px/1.5 Tahoma,sans-serif;text-align:center;padding:8px}
input{flex:1;accent-color:#ffc06d}#status{font-size:15px;font-weight:650}#time{font-variant-numeric:tabular-nums}button{cursor:pointer;min-width:78px}
#key{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;font-weight:600;margin-top:12px}
</style>
<header><div><h1>Inspector pursuit</h1><small>Jacket or Run · Recorded in Chromium</small></div>
<select id="choose" aria-label="Run"><option>Kitchen chase</option><option>Bedroom wardrobe</option></select></header>
<main><div class="row"><span id="status"></span><span id="sight"></span><span id="time"></span></div>
<svg viewBox="-5.5 -6.17 16 10.7" aria-label="Recorded paths in the house">
<rect x="-5" y="-4" width="15" height="8" fill="#192d3e"/>
<g fill="#4a6478">${walls.map(rect).join('')}</g>
<g fill="#30495d" stroke="#597386" stroke-width=".023">${furniture.map(rect).join('')}</g>
<g fill="#b49667">${rect(doors[1])}<g id="exit">${rect(doors[0])}</g></g>
<text x="-3.3" y="-4.63">COURTYARD</text><text x="0" y=".35">LOUNGE</text><text x="4.25" y="3.52">HALL</text>
<text x="7.5" y="-2.7">KITCHEN</text><text x="6.8" y="1.02">BEDROOM</text>
<g stroke-width=".064" stroke-linecap="round" stroke-linejoin="round" fill="none">
<polyline id="route" stroke="#67e0dd"/><polyline id="hunt" stroke="#ff986f"/>
<line id="ray" stroke="#ffcd84" stroke-dasharray=".1 .08"/>
</g>
<circle id="mem" r=".26" fill="none" stroke="#fcdc6f" stroke-width=".047"/>
<circle id="person" r=".17" fill="#67e0dd" stroke="#061218" stroke-width=".042"/>
<g id="enemy"><circle r=".21" fill="#ff986f" stroke="#2f211b" stroke-width=".04"/><path d="M-.1 .22L0 .42 .1 .22Z" fill="#ff986f"/></g>
</svg>
<div id="msg" dir="rtl" lang="fa"></div></main>
<footer><button id="toggle">Play</button><input id="frame" aria-label="Frame" type="range" min="0" value="0"></footer>
<div id="key"><span style="color:#67e0dd">Player</span><span style="color:#ff986f">Inspector</span><span style="color:#fcdc6f">Last known position</span><span style="color:#ffcd84">Sight confirmed by the game</span></div>
<p><small>Use the slider to inspect turns and changes of state. Each sample spans two physics ticks. The map shows collision footprints and the recorded positions. The courtyard is cropped at the entry lane.</small></p>
<script>
const runs=${JSON.stringify(data, (_, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))}, $=id=>document.getElementById(id)
let frames,clock=0,stamp=0,playing=false
function at(el,x,y){el.setAttribute('cx',x);el.setAttribute('cy',y)}
function draw(i){
 const [t,state,x,z,u,v,a,visible,hidden,m,n,opening,outcome,line]=frames[i]
 $('frame').value=i
 $('status').textContent=outcome==='playing'?state:outcome.toUpperCase()
 $('time').textContent=t.toFixed(2)+' s'
 $('sight').textContent=hidden?'Hidden in wardrobe':visible?'In sight':'Out of sight'
 $('msg').textContent=line?'«'+line+'»':''
 $('exit').setAttribute('transform','translate('+(-opening*1.455)+' 0)')
 at($('person'),x,z);at($('mem'),m,n)
 $('mem').style.display=m==null?'none':''
 $('enemy').style.display=/DORMANT|ALERTED/.test(state)?'none':''
 $('enemy').setAttribute('transform','translate('+u+' '+v+') rotate('+(-a*180/Math.PI)+')')
 const ray=$('ray')
 ray.style.display=visible?'':'none'
 for(const [k,val] of Object.entries({x1:x,y1:z,x2:u,y2:v}))ray.setAttribute(k,val)
 const samples=frames.slice(0,i+1)
 $('route').setAttribute('points',samples.map(f=>f[2]+','+f[3]).join(' '))
 $('hunt').setAttribute('points',samples.filter(f=>!/DORMANT|ALERTED/.test(f[1])).map(f=>f[4]+','+f[5]).join(' '))
}
function play(on){playing=on;$('toggle').textContent=on?'Pause':'Play';stamp=performance.now()}
function pick(){
 play(false);frames=runs[$('choose').selectedIndex];$('frame').max=frames.length-1
 clock=frames.findIndex(f=>$('choose').selectedIndex?f[1]==='SEARCHING'&&f[0]>11:f[1]==='INVESTIGATING'&&f[0]>9)
 draw(Math.max(0,clock))
}
$('frame').oninput=()=>{play(false);clock=+$('frame').value;draw(clock)}
$('choose').onchange=pick
$('toggle').onclick=()=>{if(clock>=frames.length-1)clock=0;play(!playing)}
function tick(t){if(playing){clock=Math.min(frames.length-1,clock+Math.max(0,t-stamp)*.03);stamp=t;draw(Math.floor(clock));if(clock>=frames.length-1)play(false)}requestAnimationFrame(tick)}
pick();requestAnimationFrame(tick)
</script></html>`
writeFileSync(dir + 'replay.html', doc)
