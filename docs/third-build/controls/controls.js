// A fictional design sample. No access to accounts, the real plan or saved data.
'use strict'
const el = id => document.getElementById(id)
const method = el('method')
const list = el('methods')
const choices = ['Direct deposit', 'Cash', 'Paper check', 'Payroll card', 'I’m not sure yet']
let selected = 0
let active = 0
let typed = ''
let lastKey = 0
let available = new Date(2026, 11, 18)
const first = new Date(2026, 11, 16)
const last = new Date(2027, 1, 28)
const format = (d, opts) => d.toLocaleDateString('en-US', opts)
const brief = d => format(d, { month: 'short', day: 'numeric', year: 'numeric' })

function update() {
  method.querySelector('span').textContent = choices[selected]
  el('value').textContent = available ? brief(available) : 'I’m not sure yet'
  const usable = selected < 2 && available
  const copy = usable
    ? 'Pay expected Dec 16. Pay available ' + format(available, { month: 'short', day: 'numeric' }) + '. Only “With pay” includes it.'
    : 'Pay expected Dec 16. This $120 stays out of both plans until you know when and how you can use it.'
  el('summary').textContent = copy + (el('repeat').checked ? ' Expect another payment Dec 30.' : '')
}
el('repeat').onchange = update
function highlight(index) {
  active = index
  for (const [i, option] of Array.from(list.children).entries()) {
    option.classList.toggle('active', i === active)
    option.setAttribute('aria-selected', String(i === selected))
  }
  method.setAttribute('aria-activedescendant', list.children[active].id)
  list.children[active].scrollIntoView({ block: 'nearest' })
}
function position() {
  if (list.hidden) return
  const { top, bottom } = method.getBoundingClientRect()
  const above = innerHeight - bottom < 280 && top > innerHeight - bottom
  list.classList.toggle('above', above)
  list.style.maxHeight = Math.min(290, Math.max(64, (above ? top : innerHeight - bottom) - 15)) + 'px'
}
function expand() {
  method.focus()
  list.hidden = false
  method.setAttribute('aria-expanded', 'true')
  position()
  highlight(selected)
}
function collapse(commit = false) {
  if (commit) {
    selected = active
    update()
  }
  list.hidden = true
  method.setAttribute('aria-expanded', 'false')
  method.removeAttribute('aria-activedescendant')
  typed = ''
}
choices.forEach((name, i) => {
  const item = document.createElement('div')
  item.setAttribute('role', 'option')
  item.id = 'opt' + i
  item.textContent = name
  item.onpointermove = e => { if (e.pointerType === 'mouse' && active !== i) highlight(i) }
  item.onclick = () => { active = i; collapse(true); method.focus() }
  list.append(item)
})
method.onclick = () => list.hidden ? expand() : collapse()
method.onkeydown = e => {
  if (e.ctrlKey || e.metaKey) return
  const key = e.key
  if (key === 'Tab' || key === 'Escape') {
    if (!list.hidden && key === 'Escape') e.preventDefault()
    collapse()
    return
  }
  if (key === 'Enter' || key === ' ') {
    e.preventDefault()
    if (!e.repeat) list.hidden ? expand() : collapse(true)
    return
  }
  const type = key.length === 1 && !e.altKey
  if (!type && !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return
  e.preventDefault()
  if (list.hidden) expand()
  if (type) {
    typed = (e.timeStamp - lastKey > 700 ? '' : typed) + key.toLowerCase()
    lastKey = e.timeStamp
    const index = choices.findIndex(c => c.toLowerCase().startsWith(typed))
    if (index >= 0) highlight(index)
  } else if (key === 'Home') highlight(0)
  else if (key === 'End') highlight(choices.length - 1)
  else highlight(Math.min(choices.length - 1, Math.max(0, active + (key === 'ArrowDown' ? 1 : -1))))
}
document.addEventListener('pointerdown', e => {
  if (!method.parentNode.contains(e.target)) collapse()
})
addEventListener('resize', position)
addEventListener('scroll', position, { passive: true })

const calendar = el('dates')
const days = el('days')
let cursor = first
const clamp = d => d < first ? first : d > last ? last : d
function changeMonth(step) {
  const y = cursor.getFullYear()
  const m = cursor.getMonth() + step
  const day = Math.min(cursor.getDate(), new Date(y, m + 1, 0).getDate())
  show(clamp(new Date(y, m, day)))
}
function show(date) {
  cursor = date
  const y = date.getFullYear()
  const m = date.getMonth()
  el('month').textContent = format(date, { month: 'long', year: 'numeric' })
  el('earlier').disabled = new Date(y, m, 0) < first
  el('later').disabled = new Date(y, m + 1, 1) > last
  days.replaceChildren()
  const row = () => {
    const wrap = document.createElement('div')
    wrap.className = 'week'
    days.append(wrap)
    return wrap
  }
  const header = row()
  header.setAttribute('aria-hidden', 'true')
  for (const name of ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']) {
    const label = document.createElement('span')
    label.textContent = name
    header.append(label)
  }
  const start = new Date(y, m, 1).getDay()
  const end = new Date(y, m + 1, 0).getDate()
  let week
  for (let index = 0; index < start + end; index++) {
    if (index % 7 === 0) week = row()
    const n = index - start + 1
    if (n < 1) { week.append(document.createElement('span')); continue }
    const d = new Date(y, m, n)
    const b = document.createElement('button')
    b.disabled = d < first || d > last
    b.textContent = String(n)
    b.tabIndex = n === date.getDate() ? 0 : -1
    b.setAttribute('aria-label', format(d, { dateStyle: 'full' }))
    b.setAttribute('aria-pressed', String(available?.getTime() === d.getTime()))
    b.onclick = () => { available = d; update(); calendar.close() }
    week.append(b)
  }
  days.querySelector('[tabindex="0"]').focus()
}
el('date').onclick = () => {
  calendar.showModal()
  show(available || first)
}
el('earlier').onclick = () => changeMonth(-1)
el('later').onclick = () => changeMonth(1)
el('unsure').onclick = () => { available = null; update(); calendar.close() }
days.onkeydown = e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -cursor.getDay(), End: 6 - cursor.getDay() }
  if (e.key === 'PageUp' || e.key === 'PageDown') {
    e.preventDefault()
    changeMonth(e.key === 'PageUp' ? -1 : 1)
  } else if (Object.hasOwn(offsets, e.key)) {
    e.preventDefault()
    const d = new Date(cursor)
    d.setDate(d.getDate() + offsets[e.key])
    show(clamp(d))
  }
}

let swipe = null
let suppress = false
document.addEventListener('pointerdown', e => {
  suppress = false
  swipe = null
  if (!e.isPrimary || !['touch', 'pen'].includes(e.pointerType) || !days.contains(e.target)) return
  if (e.clientX <= 24 || e.clientX >= innerWidth - 24) return
  swipe = { x: e.clientX, y: e.clientY, id: e.pointerId }
}, true)
document.addEventListener('pointercancel', () => { swipe = null })
document.addEventListener('pointerup', e => {
  if (!swipe || swipe.id !== e.pointerId || !calendar.open) return
  const dx = e.clientX - swipe.x
  const dy = e.clientY - swipe.y
  swipe = null
  if (Math.abs(dx) < 48 || Math.abs(dx) <= 1.5 * Math.abs(dy)) return
  suppress = true
  if (!(dx < 0 ? el('later') : el('earlier')).disabled) changeMonth(dx < 0 ? 1 : -1)
}, true)
calendar.addEventListener('click', e => {
  if (suppress && e.detail) {
    e.stopImmediatePropagation()
    e.preventDefault()
    suppress = false
  }
}, true)
function openDevices() {
  el('devices').showModal()
}
el('choose').onclick = openDevices
el('deviceNote').setAttribute('role', 'status')
function chooseDevice(choice) {
  el('reviewConsent').hidden = choice !== 'own'
  el('agree').checked = false
  el('proceed').disabled = true
  for (const id of ['own', 'shared']) el(id).setAttribute('aria-pressed', String(choice === id))
}
chooseDevice(null)
el('own').onclick = () => {
  chooseDevice('own')
  el('deviceNote').textContent = 'You can save an encrypted copy in this browser or keep a return code on paper. Choosing your device alone does not save anything.'
}
el('shared').onclick = () => {
  chooseDevice('shared')
  el('deviceNote').textContent = 'On a shared device, write down what you need. If you print, collect every page. Clear your plan before you go. This preview doesn’t print.'
}
el('reviewConsent').onclick = () => {
  if (el('own').getAttribute('aria-pressed') !== 'true') return
  el('devices').close()
  el('consentBody').hidden = false
  el('consentResult').hidden = true
  el('agree').checked = false
  el('proceed').disabled = true
  el('consent').showModal()
}
el('agree').onchange = () => { el('proceed').disabled = !el('agree').checked }
el('proceed').onclick = () => {
  if (!el('agree').checked || el('own').getAttribute('aria-pressed') !== 'true') return
  el('consentBody').hidden = true
  el('consentResult').hidden = false
  el('sample').focus()
}
el('consent').onclose = () => {
  el('agree').checked = false
  el('proceed').disabled = true
  el('choose').focus()
}
el('leave').onclick = () => el('warning').showModal()
el('copyFirst').onclick = () => { el('warning').close(); openDevices() }
el('discard').onclick = () => {
  selected = 0
  available = new Date(2026, 11, 18)
  el('repeat').checked = false
  chooseDevice(null)
  el('deviceNote').textContent = 'Choose a device to see your options. Nothing is saved unless you choose to save it.'
  update()
  el('warning').close()
  method.focus()
}
document.querySelectorAll('[data-close]').forEach(b => {
  b.onclick = () => b.closest('dialog').close()
})
update()
