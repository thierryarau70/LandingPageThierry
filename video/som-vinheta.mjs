// Som da vinheta (3 s), sintetizado sem samples de terceiros: grave suave que cresce, brilho enquanto a linha desenha,
// vinho sendo servido enquanto a taça enche e um "tin" de cristal quando o título termina de entrar.
// Uso: node video/som-vinheta.mjs <saida.wav>
import fs from 'node:fs'
const [out] = process.argv.slice(2)
const SR = 48000, TOTAL = 3, N = SR * TOTAL, L = new Float32Array(N), R = new Float32Array(N)
let seed = 11; const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1 }
const add = (i, l, r = l) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r } }
const smooth = p => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p)

// grave: Ré com quinta, cresce até 1,5 s e se dissolve
for (let i = 0; i < N; i++) {
  const t = i / SR, e = smooth(t / 1.5) * (1 - smooth((t - 1.6) / 1.4))
  const v = (Math.sin(2 * Math.PI * 73.4 * t) + .5 * Math.sin(2 * Math.PI * 110 * t) + .25 * Math.sin(2 * Math.PI * 146.8 * t + Math.sin(t * 3))) * .09 * e
  add(i, v * .95, v)
}
// brilho: ruído agudo e filtrado que acompanha a linha dourada (0,15–1,05 s)
{ let a = 0, b = 0
  for (let i = Math.floor(.1 * SR); i < 1.2 * SR; i++) {
    const t = i / SR, p = (t - .1) / 1.1, e = Math.sin(Math.PI * p) ** 2
    const n = noise(); a += .35 * (n - a); const hp = n - a; b += .5 * (hp - b)
    add(i, b * .05 * e * (1 - p * .6), b * .05 * e * (.4 + p * .6))
  } }
// vinho servido (0,9–1,65 s): ruído em banda média com borbulhas irregulares
{ let lp = 0, lp2 = 0, prev = 0
  for (let i = Math.floor(.9 * SR); i < 1.7 * SR; i++) {
    const t = i / SR, p = (t - .9) / .8, e = smooth(p / .12) * (1 - smooth((p - .6) / .4))
    const gl = .6 + .4 * Math.sin(2 * Math.PI * (14 + 8 * p) * t + Math.sin(t * 37) * 2)
    const cut = .08 + .06 * gl
    const n = noise(); lp += cut * (n - lp); lp2 += cut * (lp - lp2); const bp = lp2 - prev; prev = lp2
    add(i, bp * 2.2 * e * gl, bp * 2.0 * e * gl)
  } }
// "tin" de cristal em 1,55 s: parciais inarmônicos com decaimentos diferentes
{ const t0 = 1.55, P = [[2093, 1, 2.2], [2093 * 2.76, .45, 3.4], [2093 * 5.4, .2, 5], [2093 * 1.003, .6, 2.4], [2093 * 8.93, .08, 7]]
  for (let j = 0; j < SR * 1.45; j++) {
    const t = j / SR, att = Math.min(1, t / .002); let v = 0
    for (const [f, a, d] of P) v += Math.sin(2 * Math.PI * f * t) * a * Math.exp(-t * d)
    add(Math.floor(t0 * SR) + j, v * .07 * att, v * .07 * att * (1 + .15 * Math.sin(t * 6)))
  } }

// fade nas pontas (termina em silêncio junto com o preto), limitador suave e WAV 16 bits estéreo
const buf = Buffer.alloc(44 + N * 4)
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22)
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40)
for (let i = 0; i < N; i++) {
  const t = i / SR, f = Math.min(1, t / .05, (TOTAL - t) / .35)
  buf.writeInt16LE(Math.round(Math.tanh(L[i] * f * 1.4) * 30000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * f * 1.4) * 30000), 46 + i * 4)
}
fs.writeFileSync(out, buf)
console.log(`som: ${out}`)
