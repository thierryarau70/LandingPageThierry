// node render.cjs → natal-card-story.png (1080×1920) e natal-card-post.png (1080×1350)
const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const b = await chromium.launch()
  for (const [f, w, h] of [["story", 1080, 1920], ["post", 1080, 1350]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
    await p.goto('file://' + path.join(__dirname, 'index.html') + '?f=' + f)
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(300)
    await p.screenshot({ path: path.join(__dirname, `natal-card-${f}.png`) })
    console.log('→', `natal-card-${f}.png`)
  }
  await b.close()
})()
