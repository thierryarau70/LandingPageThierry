// Som da vinheta (3 s), sintetizado sem samples de terceiros: grave suave que cresce, brilho enquanto a linha desenha,
// vinho sendo servido enquanto a taça enche e um "tin" de cristal quando o título termina de entrar.
// Uso: node video/som-vinheta.mjs <saida.wav> [taca|brinde|gota]
//      brinde: ar das taças se aproximando, "tin" duplo do brinde em 0,85 s, grave e um brilho que se dissolve.
//      gota: brilho enquanto o contorno desenha, "ploc" da gota em 1,05 s, vinho enchendo as letras e um "tin" suave no reflexo.
import fs from 'node:fs'
const [out, modelo = 'taca'] = process.argv.slice(2)
const SR = 48000, TOTAL = 3, N = SR * TOTAL, L = new Float32Array(N), R = new Float32Array(N)
let seed = 11; const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1 }
const add = (i, l, r = l) => { if (i >= 0 && i < N) { L[i] += l; R[i] += r } }
const smooth = p => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p)

// cristal: parciais inarmônicos com decaimentos diferentes (f0 muda o tom, pan o lado)
const cristal = (t0, f0, amp, pan = 0) => {
  const P = [[f0, 1, 2.2], [f0 * 2.76, .45, 3.4], [f0 * 5.4, .2, 5], [f0 * 1.003, .6, 2.4], [f0 * 8.93, .08, 7]]
  for (let j = 0; j < SR * 1.8; j++) {
    const t = j / SR, att = Math.min(1, t / .0015); let v = 0
    for (const [f, a, d] of P) v += Math.sin(2 * Math.PI * f * t) * a * Math.exp(-t * d)
    add(Math.floor(t0 * SR) + j, v * amp * att * (1 - pan), v * amp * att * (1 + pan))
  }
}
if (modelo === 'brinde') {
  // ar: as taças cortando o ar dos lados para o centro (0,1–0,85 s)
  { let a = 0, b = 0
    for (let i = Math.floor(.1 * SR); i < .9 * SR; i++) {
      const t = i / SR, p = (t - .1) / .78, e = Math.pow(Math.sin(Math.PI * Math.min(1, p) * .5), 3) * (p < 1 ? 1 : 0)
      const cut = .01 + .12 * p * p, n = noise(); a += cut * (n - a); b += cut * (a - b)
      add(i, b * .55 * e, b * .55 * e)
    } }
  // o brinde: duas taças em tons próximos, com 6 ms de diferença
  cristal(.85, 2217, .075, -.25)
  cristal(.856, 2349, .06, .25)
  // corpo do toque: um "toc" grave e curto de vidro
  for (let j = 0; j < SR * .06; j++) { const t = j / SR; add(Math.floor(.85 * SR) + j, Math.sin(2 * Math.PI * 420 * t) * .12 * Math.exp(-t * 90)) }
  // grave que abre depois do brinde
  for (let i = Math.floor(.8 * SR); i < N; i++) {
    const t = i / SR, e = smooth((t - .8) / .35) * (1 - smooth((t - 1.6) / 1.4))
    const v = (Math.sin(2 * Math.PI * 73.4 * t) + .5 * Math.sin(2 * Math.PI * 110 * t) + .3 * Math.sin(2 * Math.PI * 220 * t + Math.sin(t * 2.3))) * .085 * e
    add(i, v * .95, v)
  }
  // brilho agudo que se dissolve junto com o título
  { let a = 0, b = 0
    for (let i = Math.floor(.86 * SR); i < 2.6 * SR; i++) {
      const t = i / SR, e = Math.exp(-(t - .86) * 2.2) * smooth((t - .86) / .05)
      const n = noise(); a += .35 * (n - a); const hp = n - a; b += .5 * (hp - b)
      add(i, b * .03 * e * (1 + .5 * Math.sin(t * 9)), b * .03 * e * (1 - .5 * Math.sin(t * 9)))
    } }
} else if (modelo === 'gota') {
  // brilho enquanto o contorno dourado desenha (0,3–1,15 s)
  { let a = 0, b = 0
    for (let i = Math.floor(.25 * SR); i < 1.2 * SR; i++) {
      const t = i / SR, p = (t - .25) / .95, e = Math.sin(Math.PI * p) ** 2
      const n = noise(); a += .35 * (n - a); const hp = n - a; b += .5 * (hp - b)
      add(i, b * .045 * e * (1 - p * .5), b * .045 * e * (.5 + p * .5))
    } }
  // "ploc" da gota: seno que sobe rápido de tom, mais um respingo curto
  { const i0 = Math.floor(1.05 * SR); let ph = 0
    for (let j = 0; j < SR * .12; j++) { const t = j / SR, f = 520 + 1100 * (1 - Math.exp(-t * 45)); ph += 2 * Math.PI * f / SR; add(i0 + j, Math.sin(ph) * .22 * Math.exp(-t * 38) * Math.min(1, t / .001)) }
    let lp = 0; for (let j = 0; j < SR * .09; j++) { const t = j / SR, n = noise(); lp += .3 * (n - lp); add(i0 + j, (n - lp) * .06 * Math.exp(-t * 50), (n - lp) * .05 * Math.exp(-t * 45)) } }
  // vinho enchendo as letras (1,05–2,0 s)
  { let lp = 0, lp2 = 0, prev = 0
    for (let i = Math.floor(1.05 * SR); i < 2.05 * SR; i++) {
      const t = i / SR, p = (t - 1.05) / 1.0, e = smooth(p / .1) * (1 - smooth((p - .55) / .45))
      const gl = .6 + .4 * Math.sin(2 * Math.PI * (12 + 6 * p) * t + Math.sin(t * 31) * 2), cut = .07 + .05 * gl
      const n = noise(); lp += cut * (n - lp); lp2 += cut * (lp - lp2); const bp = lp2 - prev; prev = lp2
      add(i, bp * 1.6 * e * gl, bp * 1.5 * e * gl)
    } }
  // grave que cresce com o vinho
  for (let i = 0; i < N; i++) {
    const t = i / SR, e = smooth((t - .2) / 1.6) * (1 - smooth((t - 1.9) / 1.1))
    const v = (Math.sin(2 * Math.PI * 73.4 * t) + .5 * Math.sin(2 * Math.PI * 110 * t) + .25 * Math.sin(2 * Math.PI * 146.8 * t + Math.sin(t * 3))) * .085 * e
    add(i, v * .95, v)
  }
  // "tin" suave quando o reflexo atravessa a palavra
  cristal(2.05, 3136, .035, .2)
} else {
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
}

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
