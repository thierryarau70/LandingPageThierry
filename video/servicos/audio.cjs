// Áudio do vídeo de serviços: trilha sintetizada a 120 batidas por minuto (sem samples de terceiros) e efeitos
// sonoros em cada animação, digitação e clique. Os instantes dos efeitos saem da própria página (window.SONS, que o
// index.html calcula a partir dos atributos data-b, data-digita, data-traco, do cursor…), então mudou a cena, o som
// acompanha.
//
//   node audio.cjs --formato horizontal     → ../out/servicos/musica-horizontal.wav, efeitos-horizontal.wav, mix-horizontal.wav
//   node audio.cjs --formato vertical
//
// "musica" é só a trilha, "efeitos" só os efeitos (para pôr por baixo de outra música) e "mix" os dois juntos.
const { chromium } = require('playwright')
const path = require('node:path')
const fs = require('node:fs')

const arg = (nome) => { const i = process.argv.indexOf(`--${nome}`); return i === -1 ? null : process.argv[i + 1] }
const FORMATO = arg('formato') ?? 'horizontal'
// --efeitos poucos (padrão): só os que marcam momentos — whoosh nas trocas de seção, impacto do logo, clique e sino.
// --efeitos todos: também teclas, ticks, traços, pops e impactos dos títulos.
const POUCOS = (arg('efeitos') ?? 'poucos') === 'poucos'
const SAIDA = path.resolve(arg('saida') ?? path.join(__dirname, '..', 'out', 'servicos'))

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1920, height: 1920 } })
  await pagina.goto('file://' + path.join(__dirname, 'index.html') + '?formato=' + FORMATO)
  await pagina.evaluate(() => document.fonts.ready)
  await pagina.evaluate(() => window.setTime(0))
  const { sons, duracao, bpm, cenas } = await pagina.evaluate(() => ({ sons: window.SONS, duracao: window.DURACAO, bpm: window.BPM, cenas: window.CENAS_TEMPOS }))
  await navegador.close()

  const SR = 44100, N = Math.ceil(duracao * SR), BATIDA = 60 / bpm, COMPASSO = BATIDA * 4
  const M = [new Float32Array(N), new Float32Array(N)]   // música
  const E = [new Float32Array(N), new Float32Array(N)]   // efeitos
  let semente = 7
  const ruido = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 2147483648 - 1 }
  const acaso = () => (ruido() + 1) / 2
  const hz = m => 440 * Math.pow(2, (m - 69) / 12)
  const soma = (B, i, l, r = l) => { if (i >= 0 && i < N) { B[0][i] += l; B[1][i] += r } }
  const amostra = t => Math.floor(t * SR)

  // ---------- partes da trilha ----------
  const fimIntro = cenas[1].ini
  const pausas = cenas.filter(c => c.musica === 'pausa').map(c => [c.ini, c.fim])
  const final = cenas.find(c => c.musica === 'final') ?? cenas.at(-1)
  const emPausa = t => pausas.some(([a, b]) => t >= a && t < b)
  const batidaOn = t => t >= fimIntro && !emPausa(t) && t < final.fim - BATIDA * 2
  const viradas = [fimIntro, ...pausas.map(p => p[1]), ...cenas.filter(c => c.conceito).map(c => c.ini), final.ini]

  // Dó – Sol – Lá menor – Fá, um compasso cada
  const ACORDES = [[60, 64, 67], [59, 62, 67], [60, 64, 69], [60, 65, 69]]
  const BAIXOS = [36, 31, 33, 29]
  const acorde = t => ACORDES[Math.floor(t / COMPASSO) % 4]
  const abafa = t => (batidaOn(t) ? 1 - 0.55 * Math.exp(-((t % BATIDA) * 10)) : 1)   // sidechain do bumbo

  // pad
  for (let i = 0; i < N; i++) {
    const t = i / SR, ct = t % COMPASSO
    const env = Math.min(1, ct / 0.12, (COMPASSO - ct) / 0.06)
    let v = 0
    for (const m of acorde(t)) {
      const f = hz(m)
      for (let h = 1; h <= 5; h++) v += (Math.sin(2 * Math.PI * f * h * t) + Math.sin(2 * Math.PI * f * h * 1.004 * t)) / (h * 2)
    }
    const nivel = t < fimIntro ? 0.011 : emPausa(t) ? 0.014 : t >= final.fim - BATIDA * 2 ? 0.012 : 0.008
    const g = v * nivel * env * abafa(t)
    soma(M, i, g * (0.92 + 0.08 * Math.sin(t * 1.7)), g * (0.92 + 0.08 * Math.cos(t * 1.7)))
  }
  // arpejo em semicolcheias
  for (let k = 0; k * BATIDA / 4 < duracao - BATIDA * 1.5; k++) {
    const t0 = k * BATIDA / 4, notas = acorde(t0), m = notas[[0, 1, 2, 1][k % 4]] + 12 + (k % 8 >= 4 ? 12 : 0)
    const f = hz(m), i0 = amostra(t0)
    const nivel = t0 < fimIntro ? 0.02 + 0.03 * (t0 / fimIntro) : emPausa(t0) ? 0.045 : 0.03
    const pan = k % 2 ? 0.75 : 1.25
    for (let j = 0; j < SR * 0.2; j++) { const tt = j / SR, e = Math.exp(-tt * 18) * Math.min(1, tt * 500); const v = (Math.sin(2 * Math.PI * f * tt) + 0.35 * Math.sin(4 * Math.PI * f * tt)) * nivel * e * abafa(t0 + tt); soma(M, i0 + j, v * pan, v * (2 - pan)) }
  }
  // bumbo, palma, chimbal e baixo
  for (let b = 0; b * BATIDA < duracao; b++) {
    const t0 = b * BATIDA
    if (!batidaOn(t0)) continue
    const i0 = amostra(t0); let fase = 0
    for (let j = 0; j < SR * 0.4; j++) { const tt = j / SR; fase += 2 * Math.PI * (48 + 100 * Math.exp(-tt * 30)) / SR; soma(M, i0 + j, Math.sin(fase) * 0.42 * Math.exp(-tt * 7)) }
    if (b % 2 === 1) for (const atraso of [0, 0.011, 0.022]) {
      let lp = 0, ant = 0
      for (let j = 0; j < SR * 0.18; j++) { const tt = j / SR, n = ruido(); lp += 0.35 * (n - lp); const bp = lp - ant; ant = lp; soma(M, amostra(t0 + atraso) + j, bp * 0.28 * Math.exp(-tt * (atraso ? 60 : 22))) }
    }
    for (const sub of [0.5, 0.25, 0.75]) {
      let ant = 0; const forte = sub === 0.5
      for (let j = 0; j < SR * 0.05; j++) { const n = ruido(), hp = n - ant; ant = n; const e = Math.exp(-j / SR * (forte ? 55 : 90)); soma(M, amostra(t0 + sub * BATIDA) + j, hp * (forte ? 0.045 : 0.016) * e * 0.8, hp * (forte ? 0.045 : 0.016) * e) }
    }
    for (const sub of [0.5]) {
      const f = hz(BAIXOS[Math.floor(t0 / COMPASSO) % 4]), i1 = amostra(t0 + sub * BATIDA)
      for (let j = 0; j < SR * 0.24; j++) { const tt = j / SR, e = Math.exp(-tt * 7) * Math.min(1, tt * 300); let v = 0; for (let h = 1; h <= 4; h++) v += Math.sin(2 * Math.PI * f * h * tt) / h; soma(M, i1 + j, v * 0.11 * e) }
    }
  }
  // subida antes de cada volta da batida e impacto na volta
  for (const tv of viradas) {
    const longa = tv === fimIntro || pausas.some(p => Math.abs(p[1] - tv) < 0.01)
    if (longa) for (let j = 0; j < SR * BATIDA * 3; j++) { const tt = j / SR, p = tt / (BATIDA * 3), f = 300 + 1400 * p * p; soma(M, amostra(tv - BATIDA * 3) + j, Math.sin(2 * Math.PI * f * tt) * 0.02 * p * p + ruido() * 0.05 * p * p * p) }
    let fase = 0, ant = 0
    for (let j = 0; j < SR * 1.4; j++) {
      const tt = j / SR; fase += 2 * Math.PI * (36 + 70 * Math.exp(-tt * 9)) / SR
      const n = ruido(), hp = n - ant; ant = n
      soma(M, amostra(tv) + j, Math.sin(fase) * (longa ? 0.3 : 0.16) * Math.exp(-tt * 3.2) + hp * 0.05 * Math.exp(-tt * 2.6))
    }
  }

  // ---------- efeitos ----------
  const nota = { 0: 72, 1: 74, 2: 76, 3: 79, 4: 81 }
  const EFEITOS = {
    whoosh(t, s) {
      const dur = s.forte ? 0.8 : 0.55, amp = s.forte ? 0.2 : 0.13, i0 = amostra(t - dur * 0.65); let lp = 0, lp2 = 0
      for (let j = 0; j < SR * dur; j++) { const p = j / (SR * dur), e = Math.sin(Math.PI * Math.pow(p, 0.75)) ** 2, c = 0.02 + 0.55 * e; const n = ruido(); lp += c * (n - lp); lp2 += c * (lp - lp2); const pan = p * 2 - 1; soma(E, i0 + j, lp2 * amp * e * (1 - pan * 0.6), lp2 * amp * e * (1 + pan * 0.6)) }
    },
    pop(t) {
      const f0 = 480 * (0.9 + 0.25 * acaso()), i0 = amostra(t); let fase = 0
      for (let j = 0; j < SR * 0.16; j++) { const tt = j / SR; fase += 2 * Math.PI * f0 * (1 + 1.3 * Math.exp(-tt * 40)) / SR; soma(E, i0 + j, Math.sin(fase) * 0.2 * Math.exp(-tt * 26) * Math.min(1, tt * 700) + (j < 160 ? ruido() * 0.04 : 0)) }
    },
    swish(t) {
      const i0 = amostra(t - 0.03); let ant = 0, lp = 0
      for (let j = 0; j < SR * 0.15; j++) { const p = j / (SR * 0.15), n = ruido(), hp = n - ant; ant = n; lp += 0.5 * (hp - lp); soma(E, i0 + j, lp * 0.07 * Math.sin(Math.PI * p) ** 2) }
    },
    tick(t) {
      const f = 1700 + 400 * acaso(), i0 = amostra(t)
      for (let j = 0; j < SR * 0.04; j++) { const tt = j / SR; soma(E, i0 + j, Math.sin(2 * Math.PI * f * tt) * 0.07 * Math.exp(-tt * 110)) }
    },
    tecla(t) {
      const i0 = amostra(t), a = 0.75 + 0.5 * acaso(); let ant = 0
      for (let j = 0; j < SR * 0.05; j++) { const tt = j / SR, n = ruido(), hp = n - ant; ant = n; soma(E, i0 + j, (hp * 0.1 * Math.exp(-tt * 260) + Math.sin(2 * Math.PI * 170 * tt) * 0.045 * Math.exp(-tt * 70)) * a) }
    },
    clique(t) {
      for (const [atraso, amp] of [[0, 0.32], [0.075, 0.18]]) {
        const i0 = amostra(t + atraso); let ant = 0
        for (let j = 0; j < SR * 0.025; j++) { const tt = j / SR, n = ruido(), hp = n - ant; ant = n; soma(E, i0 + j, (hp * 0.6 * Math.exp(-tt * 900) + Math.sin(2 * Math.PI * 2600 * tt) * Math.exp(-tt * 420)) * amp) }
      }
    },
    ding(t) {
      for (const [m, atraso] of [[88, 0], [95, 0.09]]) {
        const f = hz(m), i0 = amostra(t + atraso)
        for (let j = 0; j < SR * 1.1; j++) { const tt = j / SR, e = Math.exp(-tt * 4.5) * Math.min(1, tt * 500); soma(E, i0 + j, (Math.sin(2 * Math.PI * f * tt) + 0.25 * Math.sin(4 * Math.PI * f * tt) + 0.08 * Math.sin(6 * Math.PI * f * tt)) * 0.075 * e) }
      }
    },
    notif(t) {
      for (const [m, atraso] of [[81, 0], [88, 0.1]]) {
        const f = hz(m), i0 = amostra(t + atraso)
        for (let j = 0; j < SR * 0.5; j++) { const tt = j / SR, e = Math.exp(-tt * 9) * Math.min(1, tt * 600); soma(E, i0 + j, (Math.sin(2 * Math.PI * f * tt) + 0.2 * Math.sin(8 * Math.PI * f * tt) * Math.exp(-tt * 30)) * 0.12 * e) }
      }
    },
    blip(t, s) {
      const k = s.nota ?? 3, f = hz(nota[k % 5] + 12 * Math.floor(k / 5)), i0 = amostra(t), pan = 0.6 + 0.8 * acaso()
      for (let j = 0; j < SR * 0.14; j++) { const tt = j / SR, e = Math.exp(-tt * 24) * Math.min(1, tt * 600), v = (Math.sin(2 * Math.PI * f * tt) + 0.3 * Math.sin(6 * Math.PI * f * tt)) * 0.07 * e; soma(E, i0 + j, v * pan, v * (2 - pan)) }
    },
    traco(t, s) {
      const dur = Math.max(0.25, s.dur), amp = s.forte ? 0.1 : 0.05, i0 = amostra(t); let lp = 0, ant = 0
      for (let j = 0; j < SR * dur; j++) { const p = j / (SR * dur), c = 0.04 + 0.4 * p, n = ruido(), hp = n - ant; ant = n; lp += c * (hp - lp); soma(E, i0 + j, lp * amp * Math.sin(Math.PI * Math.min(1, p * 1.15)) ** 2) }
    },
    reverso(t, s) {
      const dur = s.dur || 1.5, i0 = amostra(t); let ant = 0
      for (let j = 0; j < SR * dur; j++) { const p = j / (SR * dur), n = ruido(), hp = n - ant; ant = n; soma(E, i0 + j, hp * 0.16 * Math.pow(p, 3) * (p > 0.97 ? (1 - p) / 0.03 : 1)) }
    },
    pancada(t) {                       // título que sobe: batida grave e seca, com um estalo
      const i0 = amostra(t); let fase = 0, ant = 0
      for (let j = 0; j < SR * 0.35; j++) { const tt = j / SR; fase += 2 * Math.PI * (55 + 120 * Math.exp(-tt * 35)) / SR; const n = ruido(), hp = n - ant; ant = n; soma(E, i0 + j, Math.sin(fase) * 0.34 * Math.exp(-tt * 11) + hp * 0.12 * Math.exp(-tt * 70)) }
    },
    boom(t) {
      const i0 = amostra(t); let fase = 0, lp = 0
      for (let j = 0; j < SR * 1.6; j++) { const tt = j / SR; fase += 2 * Math.PI * (34 + 50 * Math.exp(-tt * 8)) / SR; lp += 0.08 * (ruido() - lp); soma(E, i0 + j, Math.sin(fase) * 0.42 * Math.exp(-tt * 2.6) + lp * 0.5 * Math.exp(-tt * 10)) }
      EFEITOS.ding(t + 0.02)
    },
  }
  const contagem = {}
  const manter = s => !POUCOS || (s.tipo === 'whoosh' && s.forte) || ['clique', 'boom', 'ding'].includes(s.tipo)
  for (const s of sons.filter(manter)) {
    if (!EFEITOS[s.tipo]) { console.warn('Efeito desconhecido:', s.tipo); continue }
    EFEITOS[s.tipo](s.t, s)
    contagem[s.tipo] = (contagem[s.tipo] || 0) + 1
  }

  // ---------- arquivos ----------
  function gravar(nome, fontes) {
    const buf = Buffer.alloc(44 + N * 4)
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22)
    buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40)
    for (let i = 0; i < N; i++) {
      const t = i / SR, f = Math.min(1, t / 0.05, (duracao - t) / 1.2)
      for (let c = 0; c < 2; c++) {
        let v = 0
        for (const [B, g] of fontes) v += B[c][i] * g
        buf.writeInt16LE(Math.round(Math.tanh(v * 1.35 * f) * 30000), 44 + i * 4 + c * 2)
      }
    }
    const arquivo = path.join(SAIDA, `${nome}-${FORMATO}.wav`)
    fs.writeFileSync(arquivo, buf)
    return arquivo
  }
  fs.mkdirSync(SAIDA, { recursive: true })
  gravar('musica', [[M, 1]])
  gravar('efeitos', [[E, 1]])
  const mix = gravar('mix', [[M, 0.85], [E, 1.7]])
  console.log(`${mix}: ${duracao.toFixed(2)} s, ${bpm} batidas por minuto, ${sons.length} efeitos`, contagem)
})()
