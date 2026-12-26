// Gera a capa do Reels "Em breve" (PNG 1080×1920) a partir de capa.html.
//   node em-breve/capa.cjs   → ../out/studio-3d/thierry-studio-em-breve-capa.png
const { chromium } = require('playwright')
const path = require('node:path')
;(async () => {
  const nav = await chromium.launch()
  const pg = await nav.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 })
  await pg.goto('file://' + path.join(__dirname, 'capa.html'))
  await pg.evaluate(() => window.PRONTO)
  const saida = path.resolve(__dirname, '../../out/studio-3d/thierry-studio-em-breve-capa.png')
  await pg.screenshot({ path: saida })
  await nav.close()
  console.log('→ ' + saida)
})()
