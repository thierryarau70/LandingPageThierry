// Trilha animada das vinhetas (3 s), sintetizada sem samples de terceiros: batida a 120 BPM (bumbo, palmas, chimbal),
// baixo, melodia de marimba subindo, virada com subida de ruído e um acorde final de impacto em 2,0 s que se
// dissolve até o preto. Por cima, efeitos sincronizados com cada modelo:
//   taca:   brilho de sininhos enquanto a linha desenha e bolhas enquanto o vinho enche
//   brinde: ar das taças entrando pelos lados e o "TIN" forte do brinde em 0,85 s com faíscas
//   gota:   assobio da gota caindo, "ploc" em 1,05 s e bolhas enquanto as letras se enchem
//   brinde-festa: o brinde mais o estouro do confete, faíscas que cintilam e uma cascata de sininhos no impacto
// Uso: node video/som-animado.mjs <saida.wav> [taca|brinde|brinde-festa|gota]
import fs from 'node:fs'
const [out, modelo = 'taca'] = process.argv.slice(2)
const SR = 48000, TOTAL = 3, N = SR * TOTAL, L = new Float32Array(N), R = new Float32Array(N)
let seed = 23; const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1 }
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan * .7); R[i] += v * (1 + pan * .7) } }
const hz = m => 440 * Math.pow(2, (m - 69) / 12)
const at = t => Math.floor(t * SR)
const B = .5                                            // uma batida a 120 BPM

// ---------- instrumentos ----------
const bumbo = (t0, amp = .55) => { let ph = 0
  for (let j = 0; j < SR * .45; j++) { const t = j / SR; ph += 2 * Math.PI * (46 + 115 * Math.exp(-t * 32)) / SR; add(at(t0) + j, (Math.sin(ph) * Math.exp(-t * 7) + (j < 60 ? noise() * .3 : 0)) * amp) } }
const palma = (t0, amp = .22) => { let hp = 0, lp = 0
  for (let j = 0; j < SR * .25; j++) {
    const t = j / SR, n = noise(); hp += .2 * (n - hp); lp += .45 * ((n - hp) - lp)
    const e = (t < .012 ? Math.exp(-((t % .006) * 400)) : 0) + Math.exp(-(t - .012) * 14) * (t >= .012 ? 1 : 0)
    add(at(t0) + j, lp * e * amp, (j % 2 ? .15 : -.15))
  } }
const chimbal = (t0, amp = .05, dec = 70, pan = .3) => { let prev = 0
  for (let j = 0; j < SR * .12; j++) { const t = j / SR, n = noise(), h = n - prev; prev = n; add(at(t0) + j, h * amp * Math.exp(-t * dec), pan) } }
const baixo = (t0, m, dur = .22, amp = .22) => { const f = hz(m)
  for (let j = 0; j < SR * (dur + .08); j++) { const t = j / SR, e = Math.min(1, t / .004) * Math.exp(-t * 5) * (t > dur ? Math.exp(-(t - dur) * 60) : 1)
    add(at(t0) + j, (Math.sin(2 * Math.PI * f * t) + .35 * Math.sin(4 * Math.PI * f * t) + .12 * Math.sin(6 * Math.PI * f * t)) * e * amp) } }
const marimba = (t0, m, amp = .12, pan = 0) => { const f = hz(m)
  for (let j = 0; j < SR * .7; j++) { const t = j / SR, a = Math.min(1, t / .002)
    add(at(t0) + j, (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 7) + .4 * Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t * 28) + .12 * Math.sin(2 * Math.PI * f * 10 * t) * Math.exp(-t * 70)) * a * amp, pan) } }
const sino = (t0, m, amp = .06, pan = 0, dec = 4) => { const f = hz(m)
  for (let j = 0; j < SR * 1.2; j++) { const t = j / SR, a = Math.min(1, t / .001)
    add(at(t0) + j, (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * dec) + .35 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * dec * 2.2)) * a * amp, pan) } }
const cristal = (t0, f0, amp, pan = 0) => { const P = [[f0, 1, 2.2], [f0 * 2.76, .45, 3.4], [f0 * 5.4, .2, 5], [f0 * 1.003, .6, 2.4], [f0 * 8.93, .08, 7]]
  for (let j = 0; j < SR * 1.6; j++) { const t = j / SR, a = Math.min(1, t / .0015); let v = 0
    for (const [f, k, d] of P) v += Math.sin(2 * Math.PI * f * t) * k * Math.exp(-t * d)
    add(at(t0) + j, v * amp * a, pan) } }
const prato = (t0, amp = .09) => { let p1 = 0, p2 = 0
  for (let j = 0; j < SR * 1.2; j++) { const t = j / SR, a = noise(), b = noise(), h1 = a - p1, h2 = b - p2; p1 = a; p2 = b
    const e = Math.exp(-t * 3.2) * Math.min(1, t / .003); L[at(t0) + j] += h1 * e * amp; R[at(t0) + j] += h2 * e * amp } }
const sopro = (t0, dur, amp, pan0 = 0, pan1 = 0) => { let a = 0, b = 0      // whoosh: ruído com filtro abrindo
  for (let j = 0; j < SR * dur; j++) { const p = j / (SR * dur), e = Math.sin(Math.PI * Math.pow(p, .7)) ** 2, cut = .015 + .2 * e
    const n = noise(); a += cut * (n - a); b += cut * (a - b); add(at(t0) + j, b * amp * e, pan0 + (pan1 - pan0) * p) } }
const bolha = (t0, f0, amp = .07, pan = 0) => { let ph = 0                  // "plop" curto que sobe de tom
  for (let j = 0; j < SR * .07; j++) { const t = j / SR, f = f0 * (1 + 1.6 * (1 - Math.exp(-t * 60))); ph += 2 * Math.PI * f / SR; add(at(t0) + j, Math.sin(ph) * amp * Math.exp(-t * 55) * Math.min(1, t / .001), pan) } }

// ---------- groove (0 a 2,0 s) ----------
for (let k = 0; k < 4; k++) bumbo(k * B)
palma(B); palma(3 * B); palma(3.75 * B, .1)
for (let k = 0; k < 16; k++) chimbal(k * B / 4, k % 2 ? .06 : .028, k % 4 === 2 ? 25 : 70, k % 2 ? .35 : -.35)
const BAIXO = [36, 36, 48, 36, 41, 41, 53, 43]           // Dó Dó Dó8 Dó | Fá Fá Fá8 Sol
BAIXO.forEach((m, k) => baixo(k * B / 2, m))
const MELODIA = [[0, 76], [.25, 79], [.5, 84], [.75, 79], [1, 81], [1.25, 84], [1.5, 89], [1.625, 88], [1.75, 86], [1.875, 91]]
MELODIA.forEach(([t, m], k) => marimba(t, m, .11, k % 2 ? .25 : -.25))
// subida antes do impacto
{ let a = 0; for (let j = 0; j < SR * .5; j++) { const p = j / (SR * .5), n = noise(); a += (.02 + .3 * p * p) * (n - a); add(at(1.5) + j, a * .22 * p * p) } }

// ---------- impacto final em 2,0 s ----------
bumbo(2, .7); baixo(2, 36, .8, .26); prato(2)
for (const m of [72, 76, 79, 84]) marimba(2, m, .085)
;[96, 100, 103, 108].forEach((m, k) => sino(2 + k * .055, m, .045, k % 2 ? .4 : -.4, 3.5))

// ---------- efeitos de cada modelo ----------
if (modelo === 'taca') {
  [84, 86, 88, 91, 93, 96, 98, 100, 103, 105, 108].forEach((m, k) => sino(.15 + k * .08, m, .03, -.6 + k * .12, 6))   // brilho da linha desenhando
  for (let k = 0; k < 14; k++) bolha(.92 + k * .05 + (k % 3) * .012, 380 + (k * 53) % 300, .08, (k % 2 ? .3 : -.3))   // vinho enchendo
  sopro(1.2, .5, .5, -.3, .3)                                                                                         // título entrando
} else if (modelo === 'brinde' || modelo === 'brinde-festa') {
  sopro(.1, .8, .9, -1, 0); sopro(.1, .8, .9, 1, 0)                                                                   // taças entrando pelos lados
  cristal(.85, 2217, .17, -.25); cristal(.856, 2349, .13, .25)                                                       // o brinde
  ;[100, 103, 105, 108].forEach((m, k) => sino(.9 + k * .045, m, .035, k % 2 ? .5 : -.5, 5))                         // faíscas
  sopro(1.0, .5, .45, .3, -.3)                                                                                        // título entrando
  if (modelo === 'brinde-festa') {
    { let lp = 0; for (let j = 0; j < SR * .25; j++) { const t = j / SR, n = noise(); lp += .25 * (n - lp); add(at(.86) + j, lp * .5 * Math.exp(-t * 22)) } }   // estouro do confete
    bumbo(.86, .35)
    ;[96, 98, 100, 103, 105, 108, 103, 110].forEach((m, k) => sino(.95 + k * .07 + (k % 3) * .015, m, .028, (k % 2 ? .6 : -.6), 6))      // faíscas cintilando
    ;[108, 105, 103, 100, 98, 96, 93, 91].forEach((m, k) => sino(2.05 + k * .045, m, .03, (k % 2 ? .5 : -.5), 5))                        // cascata no impacto
  }
} else if (modelo === 'gota') {
  [84, 88, 91, 96].forEach((m, k) => sino(.3 + k * .18, m, .03, -.4 + k * .25, 6))                                    // contorno desenhando
  { let ph = 0; for (let j = 0; j < SR * .43; j++) { const p = j / (SR * .43), f = 1900 - 1300 * p * p; ph += 2 * Math.PI * f / SR; add(at(.62) + j, Math.sin(ph) * .045 * Math.sin(Math.PI * p)) } } // gota caindo
  bolha(1.05, 300, .32); bolha(1.08, 520, .1, .3)                                                                    // ploc
  for (let k = 0; k < 12; k++) bolha(1.15 + k * .06 + (k % 3) * .01, 420 + (k * 71) % 320, .065, (k % 2 ? .35 : -.35)) // letras enchendo
}

// ---------- mixagem: fade no fim, normaliza para -1 dBFS e grava WAV 16 bits estéreo ----------
let pk = 0
for (let i = 0; i < N; i++) { const t = i / SR, f = Math.min(1, t / .01, Math.max(0, (TOTAL - t) / .4)); L[i] = Math.tanh(L[i] * 1.3 * f); R[i] = Math.tanh(R[i] * 1.3 * f); pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])) }
const g = .89 / pk
const buf = Buffer.alloc(44 + N * 4)
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22)
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40)
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4) }
fs.writeFileSync(out, buf)
console.log(`som: ${out}`)
