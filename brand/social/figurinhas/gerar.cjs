// Gera as figurinhas de WhatsApp (PNG e WebP, 512×512, fundo transparente) a partir de figurinhas.html.
//   node brand/social/figurinhas/gerar.cjs
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const NOMES = { f1: 'simbolo', f2: 'icone', f3: 'logo', f4: 'chega-de-improviso' }
;(async () => {
  const nav = await chromium.launch()
  const pg = await nav.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 })
  await pg.goto('file://' + path.join(__dirname, 'figurinhas.html'))
  await pg.evaluate(() => window.PRONTO)
  for (const [id, nome] of Object.entries(NOMES)) {
    const png = path.join(__dirname, `thierry-studio-${nome}.png`)
    await pg.locator('#' + id).screenshot({ path: png, omitBackground: true })
    // WebP (formato das figurinhas do WhatsApp, até 100 KB)
    execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=90, method=6)', png, png.replace(/png$/, 'webp')])
  }
  await nav.close()
})()
