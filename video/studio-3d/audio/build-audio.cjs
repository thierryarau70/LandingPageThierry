// Trilha original + camada independente de efeitos, sintetizadas do zero (sem samples de terceiros).
// Lê o mapa de batidas e os eventos de src/timeline.ts (compilado para dist/timeline.cjs), então som e imagem
// nunca saem de sincronia.
//
//   node audio/build-audio.cjs   → ../out/studio-3d/{musica,efeitos,mix}.wav (48 kHz, estéreo, 16 bits)
//
// Referências de atmosfera (não copiadas): eletrônica minimalista à la The xx "Intro", Bonobo "Cirrus".
// Tom: Lá menor, 120 BPM. Progressão Am9 – Fmaj7 – Cmaj9 – G6 (um compasso cada).
const path = require('node:path'), fs = require('node:fs')
const { cues, AUDIO_META, LOCKUP: LOCK } = require('../dist/timeline.cjs')
const SR = 48000, DUR = AUDIO_META.duration, N = Math.ceil(DUR * SR), BEAT = AUDIO_META.beat, BAR = BEAT * 4
const SAIDA = path.resolve(process.argv[2] ?? path.join(__dirname, '..', '..', 'out', 'studio-3d'))
const FR = AUDIO_META.freeze

const buf = () => [new Float32Array(N), new Float32Array(N)]
const M = buf(), REV = buf()
let E = buf(), EREV = buf()   // camada de efeitos ativa (trocada para gerar a versão "poucos")
let seed = 1234567
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1 }
const hz = m => 440 * 2 ** ((m - 69) / 12)
const S = t => Math.round(t * SR)
const add = (B, i, l, r = l) => { if (i >= 0 && i < N) { B[0][i] += l; B[1][i] += r } }
const panLR = (v, p = 0) => [v * Math.cos((p + 1) * Math.PI / 4) * 1.414, v * Math.sin((p + 1) * Math.PI / 4) * 1.414]
const sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }

const CH = [
  { bass: 45, pad: [60, 64, 67, 71] },   // Am9
  { bass: 41, pad: [57, 60, 64, 69] },   // Fmaj7
  { bass: 36, pad: [59, 62, 64, 67] },   // Cmaj9
  { bass: 43, pad: [55, 59, 62, 64] },   // G6
]
const chordAt = t => CH[Math.floor(t / BAR) % 4]
const groove = t => t >= 12 && t < 22
const build = t => t >= 2 && t < FR.start
const duck = t => groove(t) ? 1 - 0.6 * Math.exp(-((t % BEAT) * 11)) : 1   // sidechain do bumbo

// ---------------- MÚSICA ----------------
// pad: osciladores levemente desafinados, filtro passa-baixa que abre com a história
{
  let lpL = 0, lpR = 0
  for (let i = 0; i < N; i++) {
    const t = i / SR
    let lvl = 0.0, cut = 0.04
    if (t < 2) { lvl = 0.05 * sm(0, 1.6, t); cut = 0.02 + 0.02 * t / 2 }
    else if (t < FR.start) { lvl = 0.055; cut = 0.04 + 0.05 * (t - 2) / 8 }
    else if (t < 12) { lvl = 0; }
    else if (t < 22) { lvl = 0.05; cut = 0.12 + (t > 20 ? 0.04 : 0) }
    else { lvl = 0.07 * (1 - sm(DUR - 1.6, DUR, t)); cut = 0.035 + 0.03 * sm(LOCK - 0.1, LOCK + 0.5, t) }
    if (lvl === 0) { lpL *= 0.999; lpR *= 0.999; continue }
    const c = t >= 22 ? (t > LOCK - 0.05 ? CH[0] : { pad: [57, 60, 64, 67] }) : chordAt(t)
    const tb = t % BAR, env = groove(t) || build(t) ? Math.min(1, tb / 0.03, (BAR - tb) / 0.03 + 0.15) : 1
    let l = 0, r = 0
    for (const m of c.pad) {
      const f = hz(m)
      const sawL = 2 * ((f * 1.003 * t) % 1) - 1, sawR = 2 * ((f * 0.997 * t) % 1) - 1, s = Math.sin(2 * Math.PI * f * t)
      l += sawL * 0.5 + s; r += sawR * 0.5 + s
    }
    lpL += cut * (l - lpL); lpR += cut * (r - lpR)
    const g = lvl * env * duck(t) * 0.25
    add(M, i, lpL * g, lpR * g); add(REV, i, lpL * g * 0.6, lpR * g * 0.6)
  }
}
// pluck (arpejo em colcheias na construção; semicolcheias no groove de 18–22)
function pluck(t0, m, lvl, pan, bright = 0.5, dur = 0.35) {
  const f = hz(m), i0 = S(t0); let lp = 0
  for (let j = 0; j < SR * dur; j++) {
    const tt = j / SR, e = Math.exp(-tt * 9) * Math.min(1, tt * 800)
    const raw = (2 * ((f * tt) % 1) - 1) * 0.6 + Math.sin(2 * Math.PI * f * tt)
    lp += (0.06 + bright * 0.5 * Math.exp(-tt * 14)) * (raw - lp)
    const [a, b] = panLR(lp * lvl * e * duck(t0 + tt), pan); add(M, i0 + j, a, b); add(REV, i0 + j, a * 0.5, b * 0.5)
  }
}
for (let k = 0; k * BEAT / 2 < DUR; k++) {
  const t = k * BEAT / 2
  if (build(t)) { const c = chordAt(t), ns = [...c.pad, c.pad[1] + 12]; pluck(t, ns[[0, 2, 1, 3, 2, 4, 1, 3][k % 8]] + 12, 0.035 + 0.04 * (t - 2) / 8, k % 2 ? 0.35 : -0.35, 0.2 + 0.5 * (t - 2) / 8) }
}
for (let k = 0; k * BEAT / 4 < DUR; k++) {
  const t = k * BEAT / 4
  if (t >= 18 && t < 22) { const c = chordAt(t); pluck(t, c.pad[[0, 1, 2, 3, 2, 1, 3, 2][k % 8]] + 12, 0.03, (k % 4 - 1.5) * 0.3, 0.6, 0.22) }
}
// bumbo, palma, chimbal
function kick(t0, lvl) { const i0 = S(t0); let ph = 0; for (let j = 0; j < SR * 0.45; j++) { const tt = j / SR; ph += 2 * Math.PI * (44 + 110 * Math.exp(-tt * 28)) / SR; add(M, i0 + j, Math.tanh(Math.sin(ph) * 1.6) * lvl * Math.exp(-tt * 6.5) + (j < 60 ? noise() * lvl * 0.3 : 0)) } }
function clap(t0, lvl) { for (const d of [0, 0.009, 0.019]) { let lp = 0, prev = 0; const i0 = S(t0 + d); for (let j = 0; j < SR * 0.2; j++) { const tt = j / SR, n = noise(); lp += 0.45 * (n - lp); const bp = lp - prev; prev = lp; const v = bp * lvl * Math.exp(-tt * (d ? 70 : 18)); add(M, i0 + j, v * 0.9, v); add(REV, i0 + j, v * 0.35, v * 0.35) } } }
function hat(t0, lvl, open = false, pan = 0.2) { let prev = 0; const i0 = S(t0); for (let j = 0; j < SR * (open ? 0.22 : 0.05); j++) { const tt = j / SR, n = noise(), hp = n - prev; prev = n; const [a, b] = panLR(hp * lvl * Math.exp(-tt * (open ? 16 : 75)), pan); add(M, i0 + j, a, b) } }
for (let b = 0; b * BEAT < DUR; b++) {
  const t = b * BEAT
  if (t >= 4 && t < FR.start) kick(t, 0.22 + 0.12 * (t - 4) / 6)                // bumbo abafado na construção
  if (t >= 6 && t < FR.start) { hat(t + BEAT / 2, 0.05, false, 0.3); if (t >= 8) hat(t + BEAT / 4, 0.025, false, -0.3), hat(t + 3 * BEAT / 4, 0.025, false, -0.3) }
  if (groove(t)) {
    kick(t, 0.62)
    if (b % 2 === 1) clap(t, 0.32)
    hat(t + BEAT / 2, 0.065, t >= 20, 0.25)
    hat(t + BEAT / 4, 0.02, false, -0.35); hat(t + 3 * BEAT / 4, 0.02, false, -0.35)
  }
}
// baixo: sub + harmônicos filtrados, em colcheias no groove; nota longa no escuro
{
  let lp = 0
  for (let i = S(12); i < N; i++) {
    const t = i / SR
    let f, lvl, gate
    if (t < 22) { f = hz(chordAt(t).bass - 12 + 12); const ph = (t % (BEAT / 2)) / (BEAT / 2); gate = Math.min(1, ph / 0.02) * Math.exp(-ph * 2.2); lvl = 0.2 * duck(t) }
    else { f = hz(33); gate = 1; lvl = 0.16 * sm(22.6, 23.2, t) * (1 - sm(DUR - 1.8, DUR, t)) }
    const raw = Math.sin(2 * Math.PI * f * t) + 0.35 * (2 * ((f * t) % 1) - 1)
    lp += 0.03 * (raw - lp)
    add(M, i, lp * lvl * gate * 1.4)
  }
}
// drone grave e tensão durante a congelada (10,35–12)
for (let i = S(FR.end - 0.2); i < S(12); i++) { const t = i / SR, k = sm(FR.end - 0.2, FR.end + 0.4, t); add(M, i, Math.sin(2 * Math.PI * hz(33) * t) * 0.09 * k + Math.sin(2 * Math.PI * hz(45) * t * 1.002) * 0.02 * k) }
// sinos do "Evolua" e acorde final
function bell(t0, m, lvl, pan = 0, dur = 2.2, Bm = M, Br = REV) { const f = hz(m), i0 = S(t0); for (let j = 0; j < SR * dur; j++) { const tt = j / SR, e = Math.exp(-tt * 2.6) * Math.min(1, tt * 900); const v = (Math.sin(2 * Math.PI * f * tt + 1.8 * Math.sin(2 * Math.PI * f * 3.5 * tt) * Math.exp(-tt * 5)) + 0.25 * Math.sin(4 * Math.PI * f * tt)) * lvl * e; const [a, b] = panLR(v, pan); add(Bm, i0 + j, a, b); add(Br, i0 + j, a * 0.7, b * 0.7) } }
;[[20.0, 76], [20.5, 79], [21.0, 83], [21.25, 81], [21.5, 76]].forEach(([t, m], i) => bell(t, m, 0.045, i % 2 ? 0.4 : -0.4))
// congelada: a trilha da construção "desacelera" como fita (varispeed) e morre
{
  const a = S(FR.start), d = FR.end - FR.start, src = [M[0].slice(), M[1].slice()], srv = [REV[0].slice(), REV[1].slice()]
  for (let i = a; i < S(12); i++) {
    const t = i / SR
    for (const [B, SRC] of [[M, src], [REV, srv]]) for (let c = 0; c < 2; c++) B[c][i] = 0
    if (t >= FR.end) continue
    const k = (t - FR.start) / d, p = FR.start + d * (k - k * k / 2), x = p * SR, x0 = Math.floor(x), fr = x - x0, g = (1 - k) ** 0.7
    for (const [B, SRC] of [[M, src], [REV, srv]]) for (let c = 0; c < 2; c++) B[c][i] = (SRC[c][x0] * (1 - fr) + SRC[c][x0 + 1] * fr) * g
  }
}

// ---------------- EFEITOS ----------------
const fx = {
  air(c) { let lp = 0; for (let j = 0; j < SR * c.dur; j++) { const tt = j / SR, k = Math.sin(Math.PI * tt / c.dur); lp += 0.01 * (noise() - lp); add(E, S(c.t) + j, lp * 0.5 * k, lp * 0.45 * k) } },
  whooshRev(c) { const i0 = S(c.t); let lp = 0, lp2 = 0; for (let j = 0; j < SR * c.dur; j++) { const p = j / (SR * c.dur), e = p ** 2.4 * (p > 0.96 ? (1 - p) / 0.04 : 1), cut = 0.02 + 0.3 * p; lp += cut * (noise() - lp); lp2 += cut * (lp - lp2); const [a, b] = panLR(lp2 * 0.32 * (c.v ?? 1) * e, (p - 0.5) * 0.6); add(E, i0 + j, a, b); add(EREV, i0 + j, a * 0.3, b * 0.3) } },
  whoosh(c) { const i0 = S(c.t - c.dur * 0.4); let lp = 0, lp2 = 0; for (let j = 0; j < SR * c.dur; j++) { const p = j / (SR * c.dur), e = Math.sin(Math.PI * p ** 0.8) ** 2, cut = 0.03 + 0.5 * e; lp += cut * (noise() - lp); lp2 += cut * (lp - lp2); const [a, b] = panLR(lp2 * 0.3 * (c.v ?? 1) * e, p * 1.6 - 0.8); add(E, i0 + j, a, b) } },
  ping(c) { const pairs = [[81, 88], [79, 86], [76, 83]][c.n % 3]; pairs.forEach((m, k) => { const f = hz(m), i0 = S(c.t + k * 0.075); for (let j = 0; j < SR * 0.45; j++) { const tt = j / SR, e = Math.exp(-tt * 11) * Math.min(1, tt * 1500); const v = (Math.sin(2 * Math.PI * f * tt + 0.8 * Math.sin(2 * Math.PI * f * 2 * tt) * Math.exp(-tt * 30))) * 0.075 * (c.v ?? 1) * e; const [a, b] = panLR(v, c.pan ?? 0); add(E, i0 + j, a, b); add(EREV, i0 + j, a * 0.4, b * 0.4) } }) },
  pop(c) { const f0 = 700 + ((c.n * 137) % 500), i0 = S(c.t); let ph = 0; for (let j = 0; j < SR * 0.09; j++) { const tt = j / SR; ph += 2 * Math.PI * f0 * (1 + 0.8 * Math.exp(-tt * 60)) / SR; const v = Math.sin(ph) * 0.06 * (c.v ?? 1) * Math.exp(-tt * 45) * Math.min(1, tt * 2000); const [a, b] = panLR(v, c.pan ?? 0); add(E, i0 + j, a, b) } },
  tapeStop(c) { const i0 = S(c.t); let ph = 0; for (let j = 0; j < SR * c.dur; j++) { const p = j / (SR * c.dur); ph += 2 * Math.PI * (90 * (1 - p) + 25) / SR; add(E, i0 + j, Math.sin(ph) * 0.12 * (1 - p)) } },
  tick(c) { const f = 2100 + (c.n ?? 0) * 140, i0 = S(c.t); for (let j = 0; j < SR * 0.05; j++) { const tt = j / SR; const [a, b] = panLR(Math.sin(2 * Math.PI * f * tt) * 0.06 * (c.v ?? 1) * Math.exp(-tt * 120), c.pan ?? 0); add(E, i0 + j, a, b); add(EREV, i0 + j, a * 0.3, b * 0.3) } },
  riser(c) { const i0 = S(c.t); let lp = 0; for (let j = 0; j < SR * c.dur; j++) { const p = j / (SR * c.dur), tt = j / SR, f = 180 * 2 ** (p * 2.2); lp += (0.02 + 0.2 * p) * (noise() - lp); add(E, i0 + j, (Math.sin(2 * Math.PI * f * tt) * 0.025 + lp * 0.2) * p ** 2.2 * (p > 0.97 ? (1 - p) / 0.03 : 1)) } },
  impact(c) { const i0 = S(c.t); let ph = 0, lp = 0; for (let j = 0; j < SR * 1.8; j++) { const tt = j / SR; ph += 2 * Math.PI * (32 + 60 * Math.exp(-tt * 9)) / SR; lp += 0.06 * (noise() - lp); const v = Math.tanh(Math.sin(ph) * 1.3) * 0.38 * Math.exp(-tt * 2.4) + lp * 0.35 * Math.exp(-tt * 7); add(E, i0 + j, v); add(EREV, i0 + j, lp * 0.2 * Math.exp(-tt * 4)) } },
  magnet(c) { const i0 = S(c.t); let ph = 0; for (let j = 0; j < SR * c.dur; j++) { const p = j / (SR * c.dur), tt = j / SR; ph += 2 * Math.PI * (60 + 260 * p * p) / SR; const v = (Math.sin(ph) + 0.4 * Math.sin(ph * 2.01)) * 0.05 * Math.sin(Math.PI * p); add(E, i0 + j, v * 0.9, v) } },
  snap(c) { const i0 = S(c.t); let prev = 0, ph = 0; for (let j = 0; j < SR * 0.18; j++) { const tt = j / SR, n = noise(), hp = n - prev; prev = n; ph += 2 * Math.PI * (210 + 90 * Math.exp(-tt * 50)) / SR; const v = (hp * 0.22 * Math.exp(-tt * 260) + Math.sin(ph) * 0.17 * Math.exp(-tt * 28) + Math.sin(2 * Math.PI * 3200 * tt) * 0.03 * Math.exp(-tt * 200)) * (c.v ?? 1); const [a, b] = panLR(v, c.pan ?? 0); add(E, i0 + j, a, b); add(EREV, i0 + j, a * 0.25, b * 0.25) } },
  lock(c) { [0, 0.06].forEach((d, k) => { const i0 = S(c.t + d); let prev = 0; for (let j = 0; j < SR * 0.12; j++) { const tt = j / SR, n = noise(), hp = n - prev; prev = n; add(E, i0 + j, (hp * 0.25 * Math.exp(-tt * 300) + Math.sin(2 * Math.PI * (k ? 1400 : 900) * tt) * 0.08 * Math.exp(-tt * 60)) * (c.v ?? 1)) } }) },
  click(c) { const i0 = S(c.t); let prev = 0; for (let j = 0; j < SR * 0.03; j++) { const tt = j / SR, n = noise(), hp = n - prev; prev = n; add(E, i0 + j, (hp * 0.3 * Math.exp(-tt * 800) + Math.sin(2 * Math.PI * 2500 * tt) * 0.08 * Math.exp(-tt * 380)) * (c.v ?? 1)) } },
  chime(c) { bell(c.t, 88, 0.05 * (c.v ?? 1), 0.3, 1.6, E, EREV); bell(c.t + 0.08, 93, 0.035 * (c.v ?? 1), -0.3, 1.6, E, EREV) },
  clack(c) { const i0 = S(c.t); let prev = 0, ph = 0; for (let j = 0; j < SR * 0.4; j++) { const tt = j / SR, n = noise(), hp = n - prev; prev = n; ph += 2 * Math.PI * (75 + 40 * Math.exp(-tt * 40)) / SR; const v = (hp * 0.3 * Math.exp(-tt * 180) + Math.sin(ph) * 0.22 * Math.exp(-tt * 9)) * (c.v ?? 1); const [a, b] = panLR(v, c.pan ?? 0); add(E, i0 + j, a, b); add(EREV, i0 + j, a * 0.5, b * 0.5) } },
  sub(c) { const i0 = S(c.t); let ph = 0; for (let j = 0; j < SR * 2.2; j++) { const tt = j / SR; ph += 2 * Math.PI * (30 + 30 * Math.exp(-tt * 6)) / SR; add(E, i0 + j, Math.sin(ph) * 0.34 * (c.v ?? 1) * Math.exp(-tt * 1.6) * Math.min(1, tt * 200)) } },
  sweep(c) { const i0 = S(c.t); let lp = 0, prev = 0; for (let j = 0; j < SR * c.dur; j++) { const p = j / (SR * c.dur), n = noise(); lp += (0.05 + 0.25 * Math.sin(Math.PI * p)) * (n - lp); const hp = lp - prev; prev = lp; const [a, b] = panLR(hp * 0.22 * (c.v ?? 1) * Math.sin(Math.PI * p) ** 2, p * 1.6 - 0.8); add(E, i0 + j, a, b); add(EREV, i0 + j, a * 0.4, b * 0.4) } },
  // assinatura sonora original: Mi – Lá – Mi (5ª e 8ª) em sino FM sobre um impacto sub, com cauda longa
  signature(c) {
    fx.sub({ t: c.t, v: 0.9 })
    ;[[0, 76, -0.25], [0.12, 81, 0.25], [0.24, 88, 0]].forEach(([d, m, p]) => bell(c.t + d, m, 0.07, p, 2.6, E, EREV))
    let lp = 0; for (let j = 0; j < SR * 1.2; j++) { const tt = j / SR; lp += 0.3 * (noise() - lp); add(EREV, S(c.t) + j, lp * 0.05 * Math.exp(-tt * 3)) }
  },
}
const count = {}
for (const c of cues()) { if (!fx[c.type]) throw new Error('efeito desconhecido ' + c.type); fx[c.type](c); count[c.type] = (count[c.type] || 0) + 1 }
// camada "poucos": só os efeitos que marcam a história, para ir por baixo de uma música escolhida
const POUCOS = new Set(['ping', 'impact', 'snap', 'lock', 'whoosh', 'clack', 'signature'])
const [ETUDO, EREVTUDO] = [E, EREV]
const EP = buf(), EPREV = buf()
E = EP; EREV = EPREV
for (const c of cues()) if (POUCOS.has(c.type)) fx[c.type](c)
E = ETUDO; EREV = EREVTUDO

// ---------------- reverb (Schroeder/Freeverb simplificado) ----------------
function reverb(src, dst, room = 0.84, damp = 0.3, wet = 1) {
  const combs = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map(n => Math.round(n * SR / 44100))
  const aps = [556, 441, 341, 225].map(n => Math.round(n * SR / 44100))
  for (let c = 0; c < 2; c++) {
    const x = src[c], out = new Float32Array(N), sp = c ? 23 : 0
    for (const L of combs) { const b = new Float32Array(L + sp); let idx = 0, f = 0; for (let i = 0; i < N; i++) { const y = b[idx]; f = y * (1 - damp) + f * damp; b[idx] = x[i] + f * room; out[i] += y; idx = (idx + 1) % b.length } }
    for (const L of aps) { const b = new Float32Array(L + sp); let idx = 0; for (let i = 0; i < N; i++) { const y = b[idx], v = out[i]; b[idx] = v + y * 0.5; out[i] = y - v; idx = (idx + 1) % b.length } }
    for (let i = 0; i < N; i++) dst[c][i] += out[i] * 0.045 * wet
  }
}
reverb(REV, M, 0.86, 0.35, 1)
reverb(EREV, E, 0.84, 0.3, 1)
reverb(EPREV, EP, 0.84, 0.3, 1)

// ---------------- gravação ----------------
function wav(name, srcs) {
  const b = Buffer.alloc(44 + N * 4)
  b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22)
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40)
  let peak = 0
  for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) { let v = 0; for (const [B, g] of srcs) v += B[c][i] * g; peak = Math.max(peak, Math.abs(v)) }
  const norm = 0.92 / Math.max(peak, 1e-6) > 1.6 ? 1.6 : 0.92 / peak
  for (let i = 0; i < N; i++) {
    const t = i / SR, f = Math.min(1, t / 0.01, (DUR - t) / 0.4)
    for (let c = 0; c < 2; c++) { let v = 0; for (const [B, g] of srcs) v += B[c][i] * g; b.writeInt16LE(Math.round(Math.tanh(v * norm * 1.1) / Math.tanh(1.1) * 32000 * f), 44 + i * 4 + c * 2) }
  }
  fs.writeFileSync(path.join(SAIDA, name), b)
}
fs.mkdirSync(SAIDA, { recursive: true })
wav('musica.wav', [[M, 1]]); wav('efeitos.wav', [[E, 1]]); wav('efeitos-poucos.wav', [[EP, 1]]); wav('mix.wav', [[M, 1], [E, 0.8]])
console.log('áudio pronto em', SAIDA, count)
