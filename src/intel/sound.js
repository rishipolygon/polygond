// Small UI sounds made with the Web Audio API: no files to load.
// On by default; the account menu turns them off ('pi-sound' = 'off').
const KEY = 'pi-sound'
let ctx = null

export const soundOn = () => {
  try { return localStorage.getItem(KEY) !== 'off' } catch { return false }
}
export const setSound = (on) => { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private mode */ } }

function ac() {
  if (typeof window === 'undefined') return null
  const A = window.AudioContext || window.webkitAudioContext
  if (!A) return null
  if (!ctx) ctx = new A()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function note(a, freq, start, dur, gain = 0.06, type = 'sine') {
  const o = a.createOscillator(), g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, start)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(gain, start + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  o.connect(g).connect(a.destination)
  o.start(start); o.stop(start + dur + 0.05)
}

// Sign-in: a soft rising sweep, then two bright notes.
export function playLaunch() {
  if (!soundOn()) return
  const a = ac(); if (!a) return
  const t = a.currentTime
  const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter()
  o.type = 'sawtooth'; f.type = 'lowpass'; f.Q.value = 6
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(440, t + 0.5)
  f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.5)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.025, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6)
  o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + 0.65)
  note(a, 659.25, t + 0.42, 0.5, 0.05)
  note(a, 987.77, t + 0.56, 0.7, 0.045)
}

// A light tick for small actions (topic picked, menu opened).
export function playTick() {
  if (!soundOn()) return
  const a = ac(); if (!a) return
  note(a, 1320, a.currentTime, 0.08, 0.025, 'triangle')
}

// A very soft blip when the pointer moves onto a button or card.
// Browsers keep audio locked until the first click, so this is quiet until then.
let lastHover = 0
export function playHover() {
  if (!soundOn() || !ctx || ctx.state !== 'running') return
  const now = performance.now(); if (now - lastHover < 70) return
  lastHover = now
  note(ctx, 2093, ctx.currentTime, 0.05, 0.008, 'sine')
}

// A short two-step click for buttons and links.
export function playPress() {
  if (!soundOn()) return
  const a = ac(); if (!a) return
  const t = a.currentTime
  note(a, 880, t, 0.07, 0.03, 'triangle')
  note(a, 1320, t + 0.045, 0.1, 0.022, 'triangle')
}

// A bright rising chord for the main call to action (sign up, sign in).
export function playOpen() {
  if (!soundOn()) return
  const a = ac(); if (!a) return
  const t = a.currentTime
  ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(a, f, t + i * 0.055, 0.45, 0.03))
}

// Attach hover and click sounds to every link, button and card inside root.
// Returns a cleanup function.
export function bindUiSounds(root) {
  if (!root) return () => {}
  const SEL = 'a, button, [role="button"], .au-card, .ix-feat-card, .ix-chip'
  const fine = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover)').matches
  let cur = null
  const over = (e) => {
    const el = e.target.closest?.(SEL)
    if (el === cur) return
    cur = el
    if (el && root.contains(el) && fine) playHover()
  }
  const down = (e) => {
    const el = e.target.closest?.(SEL)
    if (!el || !root.contains(el)) { ac(); return }
    if (el.dataset.sound === 'open') playOpen()
    else if (el.matches('a, button, [role="button"]')) playPress()
    else ac()
  }
  root.addEventListener('pointerover', over)
  root.addEventListener('pointerdown', down)
  return () => { root.removeEventListener('pointerover', over); root.removeEventListener('pointerdown', down) }
}
