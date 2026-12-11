// Fotografa o "estúdio" (index.html desta pasta) quadro a quadro e junta com o som do filme.
//
//   node estudio/render.cjs                    → ../out/studio-3d/thierry-studio-estudio-reels.mp4
//   node estudio/render.cjs --quadros 3,12,25  → só fotos desses instantes + folha.jpg (em --saida)
//
// Os dados mostrados na interface saem do próprio filme: cenas, eventos de som e tempos (src/config.ts e
// src/timeline.ts), o código de src/timeline.ts e a onda da trilha do vídeo final.
const { chromium } = require('playwright')
const esbuild = require('esbuild')
const { spawn, spawnSync } = require('node:child_process')
const Module = require('node:module')
const path = require('node:path')
const fs = require('node:fs')

const arg = (nome, padrao) => { const i = process.argv.indexOf(`--${nome}`); return i === -1 ? padrao : process.argv[i + 1] }
const RAIZ = path.resolve(__dirname, '..')
const OUT = path.resolve(RAIZ, '../out/studio-3d')
const FILME = path.join(OUT, 'thierry-studio-from-chaos-to-control-reels-kerala.mp4')

// config + timeline do filme, compilados na hora
const pacote = esbuild.buildSync({ stdin: { contents: "export * from './src/config'; export * from './src/timeline'", resolveDir: RAIZ, loader: 'ts' },
  bundle: true, format: 'cjs', platform: 'node', write: false, logLevel: 'error' }).outputFiles[0].text
const m = new Module('filme'); m._compile(pacote, path.join(RAIZ, 'filme.cjs'))
const F = m.exports, COPY = F.COPY

// zonas da tela (coordenadas da interface 1680×1050) por onde cada cursor circula; o palco aparece repetido nas
// frentes que mexem na imagem, para elas passarem mais tempo em cima do filme
const PALCO = [450, 95, 815, 745], CENAS = [30, 85, 390, 380], PALETA_Z = [30, 430, 390, 465], ONDA_MINI = [30, 500, 390, 540]
const CODIGO_Z = [880, 100, 1640, 440], CAMADAS_Z = [870, 500, 1220, 760], REGISTRO_Z = [1260, 500, 1650, 760]
const T_CENAS = [112, 852, 1640, 874], T_TEXTO = [112, 890, 1640, 908], T_ONDA = [112, 925, 1640, 1020], TRANSPORTE = [30, 790, 400, 820]
const FRENTES = [
  { nome: 'câmera', cor: '#FF6A2B', zonas: [PALCO, PALCO, PALCO, CENAS] },
  { nome: 'luz', cor: '#F5D06F', zonas: [PALCO, PALCO, PALETA_Z] },
  { nome: 'som', cor: '#7FD1AE', zonas: [T_ONDA, ONDA_MINI, REGISTRO_Z, PALCO] },
  { nome: 'animação', cor: '#9DB4FF', zonas: [PALCO, PALCO, T_CENAS, CODIGO_Z] },
  { nome: 'tipografia', cor: '#F3F0EA', zonas: [PALCO, PALCO, CAMADAS_Z, T_TEXTO] },
  { nome: 'materiais', cor: '#C9A7FF', zonas: [PALCO, PALCO, PALETA_Z] },
  { nome: 'composição', cor: '#FF9EC4', zonas: [PALCO, PALCO, PALCO, CENAS] },
  { nome: 'ritmo', cor: '#6FD3E8', zonas: [T_CENAS, T_ONDA, PALCO, PALCO] },
  { nome: 'revisão', cor: '#B6E36B', zonas: [PALCO, PALCO, CODIGO_Z, CAMADAS_Z] },
  { nome: 'render', cor: '#FFB36B', zonas: [PALCO, TRANSPORTE, REGISTRO_Z] },
]
const fi = n => FRENTES.findIndex(f => f.nome === n)
const EVENTO = {
  air: ['som', 'ar do estúdio'], whooshRev: ['câmera', 'passagem reversa'], ping: ['som', 'notificação'], pop: ['animação', 'cartão entra'],
  tapeStop: ['som', 'fita parando'], tick: ['som', 'tique'], riser: ['som', 'subida'], impact: ['animação', 'impacto'], magnet: ['animação', 'ímã'],
  snap: ['animação', 'encaixe'], lock: ['animação', 'trava'], click: ['tipografia', 'clique'], whoosh: ['câmera', 'passagem'], chime: ['som', 'sino'],
  clack: ['animação', 'nó do fluxo'], sub: ['som', 'grave'], sweep: ['luz', 'varredura'], signature: ['tipografia', 'assinatura'],
}
const NOMES = ['despertar', 'problemas', 'sobrecarga', 'transformação', 'solução', 'revelação']
const MINIATURA = [1.0, 6.0, 11.0, 15.8, 18.8, 28.0]
const cenas = Object.values(F.SCENES).map(([a, b], i) => ({ a, b, nome: NOMES[i], quadro: MINIATURA[i] }))
const eventos = [
  ...F.cues().filter(c => EVENTO[c.type]).map(c => ({ t: c.t, frente: fi(EVENTO[c.type][0]), desc: EVENTO[c.type][1] })),
  ...cenas.map((c, i) => ({ t: c.a + 0.001, frente: fi('câmera'), desc: `cena 0${i + 1} · ${c.nome}` })),
].sort((a, b) => a.t - b.t)
const textos = [
  ...COPY.problems.map(p => ({ a: p.t, b: p.t + 0.9, texto: p.text })),
  { a: 10.42, b: 11.72, texto: 'Chega de improviso.' },
  ...COPY.verbs.map((v, i) => ({ a: [16.08, 18.2, 20.1][i], b: [17.62, 19.78, 21.72][i], texto: v + '.' })),
  { a: F.CLAIM.l1, b: F.CLAIM.out, texto: COPY.claim.join('. ') + '.' },
  { a: F.LOCKUP, b: 30, texto: 'THIERRY. STUDIO' },
]
const camadas = [
  [['Símbolo T.S', '3D'], ['Núcleo laranja', '3D'], ['Estúdio claro', 'luz'], [COPY.title, 'hud'], [COPY.coords, 'hud']],
  [...COPY.problems.map(p => [p.text, 'texto']), ['Símbolo T.S', '3D']],
  [['Chega de improviso.', 'texto'], [`Ruído · ${F.NOISE_TIMES.length} cartões`, '3D'], ['Congelada 9,8–10,35 s', 'hud'], ['Símbolo T.S', '3D']],
  [...COPY.modules.map(x => [`${x.title} ${x.sub}`, '3D']), ['Painel do sistema', '3D']],
  [...COPY.verbs.map(v => [v + '.', 'texto']), ...COPY.flow.map(x => [x, '3D']), [COPY.concept, 'hud']],
  [...COPY.claim.map(c => [c + '.', 'texto']), ['THIERRY. STUDIO', 'texto'], ...COPY.services.split(' · ').map(s => [s, 'texto']), [COPY.url, 'texto'], [COPY.handle, 'texto'], ['Metal no escuro', '3D']],
]
const TIPOS = { '3D': '#9DB4FF', texto: '#F3F0EA', luz: '#F5D06F', hud: '#A1A1A1', som: '#7FD1AE' }
const PALETA = ['carbon', 'graphite', 'concrete', 'paper', 'signal'].map(n => [F.PALETTE[n], F.PALETTE[n]])

// código de src/timeline.ts e as linhas que acendem quando cada evento acontece
const codigo = fs.readFileSync(path.join(RAIZ, 'src/timeline.ts'), 'utf8').replace(/\n$/, '').split('\n')
const linha = re => codigo.findIndex(l => re.test(l))
const destaques = [[0, /^import/], [2, /MAIN_TIMES =/], [6.5, /NOISE_TIMES =/], [9.8, /function timeScale/], [12, /ABSORB =/],
  [12.5, /SNAP_TIMES =/], [15.5, /LOCK_TIME =/], [17.8, /WHIP =/], [18.375, /FLOW_TIMES =/], [19.9, /WIDE =/], [22, /POWER_DOWN =/],
  [22.75, /CLAIM =/], [25, /LOCKUP =/], [25.6, /SERVICES_T =/], [26.2, /URL_T =/]].map(([t, re]) => ({ t, linha: linha(re) })).filter(d => d.linha >= 0)

// onda da trilha do vídeo final: um valor por quadro (pico, normalizado)
const bruto = spawnSync('ffmpeg', ['-v', 'error', '-i', FILME, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }).stdout
const amostras = new Float32Array(bruto.buffer, bruto.byteOffset, bruto.length / 4)
const onda = Array.from({ length: 900 }, (_, k) => { let p = 0; for (let i = k * 1600; i < (k + 1) * 1600 && i < amostras.length; i++) p = Math.max(p, Math.abs(amostras[i])); return p })
const pico = Math.max(...onda)
const DADOS = { cenas, eventos, textos, camadas, tipos: TIPOS, paleta: PALETA, frentes: FRENTES, codigo, destaques, onda: onda.map(v => Math.sqrt(v / pico)) }

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
  const erros = []
  pagina.on('pageerror', e => erros.push(e.message))
  await pagina.addInitScript(d => { window.DADOS = d }, DADOS)
  await pagina.goto('file://' + path.join(__dirname, 'index.html'))
  await pagina.evaluate(() => window.PRONTO)
  const foto = async (t, opcoes) => {
    await pagina.evaluate(s => window.setTime(s), t)
    await pagina.evaluate(() => window.ESPERA())
    return pagina.screenshot(opcoes)
  }

  if (arg('quadros')) {
    const pasta = path.resolve(arg('saida', 'quadros-teste'))
    fs.mkdirSync(pasta, { recursive: true })
    const tempos = arg('quadros').split(',').map(Number).sort((a, b) => a - b)
    for (const [i, t] of tempos.entries()) await foto(t, { path: path.join(pasta, `quadro-${String(i + 1).padStart(3, '0')}-${t.toFixed(2)}s.png`) })
    await navegador.close()
    const colunas = Math.min(tempos.length, 4), linhas = Math.ceil(tempos.length / colunas)
    spawnSync('ffmpeg', ['-y', '-v', 'error', '-pattern_type', 'glob', '-i', path.join(pasta, 'quadro-*.png'),
      '-vf', `scale=480:-1,tile=${colunas}x${linhas}`, '-frames:v', '1', path.join(pasta, 'folha.jpg')], { stdio: 'inherit' })
    console.log(`${tempos.length} quadros em ${pasta} (folha.jpg)`)
    if (erros.length) console.log('Erros na página:', erros.join(' | '))
    return
  }

  const SAIDA = path.resolve(arg('saida', path.join(OUT, 'thierry-studio-estudio-reels.mp4')))
  // som: o do vídeo final, sem retrabalho (já está em -14 LUFS)
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'png', '-i', '-', '-i', FILME,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-pix_fmt', 'yuv420p', '-r', '30',
    '-c:a', 'copy', '-shortest', '-movflags', '+faststart', SAIDA], { stdio: ['pipe', 'inherit', 'inherit'] })
  const fim = new Promise((ok, erro) => ffmpeg.on('close', c => (c === 0 ? ok() : erro(new Error(`ffmpeg saiu com ${c}`)))))
  for (let k = 0; k < 900; k++) {
    const png = await foto(k / 30, { type: 'png' })
    if (!ffmpeg.stdin.write(png)) await new Promise(r => ffmpeg.stdin.once('drain', r))
    if (k % 90 === 0) console.log(`quadro ${k}/900`)
  }
  ffmpeg.stdin.end()
  await fim
  await navegador.close()
  console.log(`Pronto: ${SAIDA}`)
  if (erros.length) { console.log('Erros na página:', erros.join(' | ')); process.exitCode = 1 }
})()
