// Capturas do site público da GM Digital (computador: página inteira; celular: primeira tela)
const { chromium } = require('playwright')
const [out] = process.argv.slice(2)
;(async () => {
  const b = await chromium.launch()
  for (const [nome, vp, cheia] of [['site-desk', { width: 1440, height: 900 }, true], ['site-mobile', { width: 390, height: 844 }, false]]) {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2 })
    await p.goto('https://agenciagmdigital.com.br/', { waitUntil: 'networkidle', timeout: 90000 })
    for (let y = 0; y < 20000; y += 600) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(150) }
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1500)
    await p.screenshot({ path: `${out}/${nome}.png`, fullPage: cheia, type: 'png' })
  }
  await b.close()
})()
