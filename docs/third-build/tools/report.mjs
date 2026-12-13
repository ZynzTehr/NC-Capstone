// Make a local contact sheet using only known PNG captures. No browser or network needed to generate it.
import { fileURLToPath } from 'node:url'
import { existsSync, lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { join } from 'node:path'

const base = fileURLToPath(new URL('../../../artifacts/third-build/', import.meta.url))
const root = join(base, 'expected')
const names = [...readFileSync(new URL('capture.spec.mjs', import.meta.url), 'utf8').matchAll(/snap\(page,\s*'(\d\d-[a-z-]+)'\)/g)].map(m => m[1])
assert.equal(new Set(names).size, 29)
function valid(path, size) {
  if (!existsSync(path)) return false
  assert(lstatSync(path).isFile())
  const png = readFileSync(path)
  assert.equal(png.readUInt32BE(0), 0x89504e47)
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20), size, 'Wrong viewport in '+path)
  return true
}
const rows = []
const sizes = ['375x812','1280x720']
if (process.argv.includes('--extended')) sizes.push('320x740','768x1024','1024x768')
for (const browser of ['chromium','webkit']) {
  for (const size of sizes) {
    for (const name of names) {
      const path = browser+'/'+size+'/'+name+'.png'
      assert(valid(join(root,path),size), 'Missing reference '+path+'. Run the reference capture suite first.')
      rows.push({ browser, size, name, path, candidate: valid(join(base,'candidate',path),size) })
    }
  }
}
const paired = rows.filter(r => r.candidate).length
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' file:; form-action 'none'; base-uri 'none'">
<title>Pocketstead · Compare the guide</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f1e6;color:#102a45;font:16px/1.5 system-ui,sans-serif}header{padding:1.2em 4%;background:#102a45;color:#fffaf0}h1{font:normal 2em Georgia,serif;margin:0}p{margin:.3em 0}
nav,main{padding:1em 4%}nav{display:flex;gap:.9em;align-items:end;flex-wrap:wrap;border-bottom:1px solid #102a4530}
label{display:grid;gap:.2em;font-size:14px;font-weight:600}select,button{min-height:44px;padding:.6em .9em;font:inherit;color:inherit;background:white;border:1px solid #102a4555;border-radius:6px}
button{cursor:pointer}button:focus-visible,select:focus-visible{outline:3px solid #154494}select:disabled{opacity:.65}
main{overflow:auto}.show{width:max-content;display:grid;grid-template-columns:auto auto;gap:1.2em}.show img{display:block;width:auto;height:auto}.layer{position:relative}.layer img+img{position:absolute;top:0;left:0}.diff{mix-blend-mode:difference}
small{font-size:14px;color:#f5cf81}figure{margin:0}figcaption{margin:0 0 .5em;font-weight:700}#info{margin:0 0 1em}#fade{width:180px;min-height:42px}
</style>
<header><h1>Compare the guide</h1><p>Fictional plan · Dec 13, 2026 · Actual size</p><small>${paired} of ${rows.length} frames have a candidate. A pair still needs review.</small></header>
<nav aria-label="Capture controls">
<label>Browser<select id="browser"></select></label>
<label>Size<select id="size"></select></label>
<label>Screen<select id="screen"></select></label>
<button id="prev">Previous</button><button id="next">Next</button>
<label>View<select id="view"><option>Side by side</option><option>Overlay</option><option>Difference</option></select></label>
<label id="mix">Candidate opacity<input id="fade" type="range" value="50"></label>
</nav>
<main><p id="info" role="status"></p><div class="show"></div></main>
<script>
const rows=${JSON.stringify(rows)}
const get=id=>document.getElementById(id)
const box=document.querySelector('.show')
function choices(id,key) {
  for(const name of new Set(rows.map(r=>r[key]))) get(id).add(new Option(name.replaceAll('-',' '),name))
}
choices('browser','browser')
choices('size','size')
choices('screen','name')
function render(){
  const row=rows.find(r=>r.browser===get('browser').value&&r.size===get('size').value&&r.name===get('screen').value)
  const view=get('view')
  view.disabled=!row.candidate
  const mode=row.candidate?view.selectedIndex:0
  get('mix').style.display=mode===1?'grid':'none'
  get('info').textContent=!row.candidate?'Reference only. No matching app capture yet.':mode===2?'Black pixels match. Lighter areas differ. Review every difference.':'Keep the same state, viewport, browser and scroll position.'
  function framed(title){
    const f=document.createElement('figure')
    const caption=document.createElement('figcaption')
    caption.textContent=title
    const layer=document.createElement('div')
    layer.className='layer'
    f.append(caption,layer)
    box.append(f)
    return layer
  }
  function picture(side){
    const el=new Image()
    el.src=side+'/'+row.path
    el.alt=side+' '+row.name
    return el
  }
  box.replaceChildren()
  const ref=framed(mode?view.value:'Reference')
  ref.append(picture('expected'))
  if(!row.candidate)return
  const app=picture('candidate')
  if(mode===1)app.style.opacity=get('fade').value/100
  if(mode===2)app.className='diff'
  ;(mode?ref:framed('Candidate')).append(app)
}
function advance(n){
 const field=get('screen')
 field.selectedIndex=(field.selectedIndex+n+field.options.length)%field.options.length
 render()
}
get('prev').onclick=()=>advance(-1)
get('next').onclick=()=>advance(1)
for(const control of document.querySelectorAll('select'))control.onchange=render
get('fade').oninput=()=>{const app=box.querySelector('img+img');if(app)app.style.opacity=get('fade').value/100}
render()
</script></html>`
writeFileSync(join(base,'review.html'),html)
console.log('artifacts/third-build/review.html · '+paired+' of '+rows.length+' paired')
if (process.argv.includes('--require-all') && paired !== rows.length) process.exitCode = 1
