// Trilha sóbria das vinhetas (3 s), entre o som elegante e o animado, sintetizada sem samples de terceiros:
// pulso grave e abafado a 120 BPM (nos mesmos tempos em que a imagem pulsa), acordes quentes de fundo
// (Dó maj7 → Fá maj9), piano suave em notas longas, o "tin" do cristal e um impacto grave e encorpado em 2,0 s
// com um único sino, dissolvendo até o preto. Sem palmas, chimbal ou cascatas.
// Uso: node video/som-serio.mjs <saida.wav> [taca|brinde|brinde-festa|gota]
import fs from 'node:fs'
const [out, modelo = 'brinde'] = process.argv.slice(2)
const SR = 48000, TOTAL = 3, N = SR * TOTAL, L = new Float32Array(N), R = new Float32Array(N)
let seed = 41; const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1 }
const add = (i, v, pan = 0) => { if (i >= 0 && i < N) { L[i] += v * (1 - pan * .6); R[i] += v * (1 + pan * .6) } }
const hz = m => 440 * Math.pow(2, (m - 69) / 12)
const at = t => Math.floor(t * SR)
const cauda = (j, dur) => Math.min(1, (dur * SR - j) / (.25 * SR))   // fecha a nota sem estalo
const smooth = p => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p)

// pulso grave e abafado (como um coração), sem clique
const pulso = (t0, amp = .3, f1 = 52) => { let ph = 0
  for (let j = 0; j < SR * .6; j++) { const t = j / SR; ph += 2 * Math.PI * (f1 + 40 * Math.exp(-t * 25)) / SR; add(at(t0) + j, Math.sin(ph) * amp * Math.exp(-t * 6) * Math.min(1, t / .006)) } }
// acorde de fundo: harmônicos suaves, ataque lento e leve desafinação entre os lados
const acorde = (t0, dur, notas, amp = .03) => {
  for (let j = 0; j < SR * (dur + .6); j++) { const t = j / SR, e = smooth(t / .35) * (t > dur ? Math.exp(-(t - dur) * 5) : 1) * cauda(j, dur + .6)
    let l = 0, r = 0
    for (const m of notas) { const f = hz(m); for (let h = 1; h <= 5; h++) { const a = 1 / (h * h * .8 + .2); l += Math.sin(2 * Math.PI * f * h * .9985 * t) * a; r += Math.sin(2 * Math.PI * f * h * 1.0015 * t + 1) * a } }
    const i = at(t0) + j; if (i < N) { L[i] += l * amp * e; R[i] += r * amp * e } } }
// piano suave (nota de feltro)
const piano = (t0, m, amp = .07, pan = 0) => { const f = hz(m)
  for (let j = 0; j < SR * 1.4; j++) { const t = j / SR, a = Math.min(1, t / .006) * cauda(j, 1.4)
    add(at(t0) + j, (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 2.6) + .35 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t * 4.5) + .12 * Math.sin(6 * Math.PI * f * t) * Math.exp(-t * 7)) * a * amp, pan) } }
const sino = (t0, m, amp = .04, pan = 0) => { const f = hz(m)
  for (let j = 0; j < SR * 1.5; j++) { const t = j / SR, a = Math.min(1, t / .001) * cauda(j, 1.5)
    add(at(t0) + j, (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 2.5) + .3 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 5)) * a * amp, pan) } }
const cristal = (t0, f0, amp, pan = 0) => { const P = [[f0, 1, 2.2], [f0 * 2.76, .45, 3.4], [f0 * 5.4, .2, 5], [f0 * 1.003, .6, 2.4], [f0 * 8.93, .08, 7]]
  for (let j = 0; j < SR * 2.2; j++) { const t = j / SR, a = Math.min(1, t / .0015) * cauda(j, 2.2); let v = 0
    for (const [f, k, d] of P) v += Math.sin(2 * Math.PI * f * t) * k * Math.exp(-t * d)
    add(at(t0) + j, v * amp * a, pan) } }
const ar = (t0, dur, amp, pan0 = 0, pan1 = 0, abre = .12) => { let a = 0, b = 0
  for (let j = 0; j < SR * dur; j++) { const p = j / (SR * dur), e = Math.sin(Math.PI * Math.pow(p, .7)) ** 2, cut = .01 + abre * e
    const n = noise(); a += cut * (n - a); b += cut * (a - b); add(at(t0) + j, b * amp * e, pan0 + (pan1 - pan0) * p) } }
const brilho = (t0, dur, amp) => { let a = 0, b = 0                            // cintilar agudo e discreto
  for (let j = 0; j < SR * dur; j++) { const t = j / SR, e = Math.exp(-t * 3) * Math.min(1, t / .02), n = noise(); a += .4 * (n - a); const hp = n - a; b += .5 * (hp - b)
    add(at(t0) + j, b * amp * e * (1 + .5 * Math.sin(t * 11)), Math.sin(t * 5) * .5) } }

// ---------- base comum ----------
for (const t of [0, .5, 1, 1.5]) pulso(t, t === 0 ? .2 : .26)
acorde(0, 1.0, [48, 55, 59, 64])                        // Dó maj7
acorde(1.0, 1.0, [41, 53, 57, 60, 64, 67])              // Fá maj9
;[[0, 76, -.3], [.5, 71, .3], [1, 72, -.3], [1.5, 69, .3]].forEach(([t, m, p]) => piano(t, m, .06, p))
ar(1.45, .55, .18, 0, 0, .25)                           // respiro que prepara o impacto
// impacto em 2,0 s: grave fundo, acorde aberto, um único sino
{ let ph = 0; for (let j = 0; j < SR * 1.0; j++) { const t = j / SR; ph += 2 * Math.PI * (38 + 50 * Math.exp(-t * 14)) / SR; add(at(2) + j, Math.sin(ph) * .5 * Math.exp(-t * 2.8) * Math.min(1, t / .004)) } }
acorde(2, .55, [36, 43, 55, 60, 62, 64, 67], .028)      // Dó com nona
piano(2, 72, .06, -.2); piano(2, 79, .045, .2)
sino(2.02, 96, .035)

// ---------- momentos de cada modelo ----------
if (modelo.startsWith('brinde')) {
  ar(.1, .8, .45, -1, 0); ar(.1, .8, .45, 1, 0)        // taças entrando
  cristal(.85, 2217, .12, -.2); cristal(.856, 2349, .095, .2)
  pulso(.85, .18, 60)                                    // corpo do toque
  if (modelo === 'brinde-festa') brilho(.88, .9, .035)   // o confete e as faíscas, sem festa no som
} else if (modelo === 'taca') {
  brilho(.15, .9, .03)
  cristal(1.55, 2093, .06)
} else if (modelo === 'gota') {
  brilho(.3, .8, .03)
  { let ph = 0; for (let j = 0; j < SR * .1; j++) { const t = j / SR, f = 480 + 900 * (1 - Math.exp(-t * 40)); ph += 2 * Math.PI * f / SR; add(at(1.05) + j, Math.sin(ph) * .16 * Math.exp(-t * 35) * Math.min(1, t / .001)) } }
}

// ---------- mixagem: fade no fim, normaliza para -2 dBFS e grava WAV 16 bits estéreo ----------
let pk = 0
for (let i = 0; i < N; i++) { const t = i / SR, f = Math.min(1, t / .01, Math.max(0, (TOTAL - t) / .45)); L[i] = Math.tanh(L[i] * 1.2 * f); R[i] = Math.tanh(R[i] * 1.2 * f); pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])) }
const g = .79 / pk
const buf = Buffer.alloc(44 + N * 4)
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22)
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40)
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4) }
fs.writeFileSync(out, buf)
console.log(`som: ${out}`)
