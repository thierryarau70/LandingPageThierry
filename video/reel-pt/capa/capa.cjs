// node capa.cjs  -> gera capa-a.jpg e capa-b.jpg (1080×1920) em ../../out/reel-pt/
const { chromium } = require('playwright'), path = require('path')
;(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } })
  for (const [q, n] of [['', 'a'], ['?b', 'b']]) {
    await p.goto('file://' + path.join(__dirname, 'capa.html') + q); await p.evaluate(() => window.ready)
    await p.screenshot({ path: path.join(__dirname, `../../out/reel-pt/thierry-studio-reel-capa-${n}.jpg`), type: 'jpeg', quality: 95 })
  }
  await b.close()
})()
