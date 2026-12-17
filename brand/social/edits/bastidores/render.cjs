// Gera as duas peças: node render.cjs → bastidores-post.png (1080×1350) e bastidores-story.png (1080×1920)
const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const b = await chromium.launch()
  for (const [f, w, h] of [['post', 1080, 1350], ['story', 1080, 1920]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
    await p.goto('file://' + path.join(__dirname, 'index.html') + '?f=' + f)
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(300)
    await p.screenshot({ path: path.join(__dirname, `bastidores-${f}.png`) })
    console.log('→', `bastidores-${f}.png`)
  }
  await b.close()
})()
