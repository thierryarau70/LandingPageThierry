// node render.cjs → natal-icone-post.png (1080×1350), natal-icone-story.png (1080×1920), natal-icone-avatar.png (1080×1080)
const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const b = await chromium.launch()
  for (const [f, w, h] of [['post', 1080, 1350], ['story', 1080, 1920], ['avatar', 1080, 1080]]) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
    await p.goto('file://' + path.join(__dirname, 'index.html') + '?f=' + f)
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(300)
    await p.screenshot({ path: path.join(__dirname, `natal-icone-${f}.png`) })
    console.log('→', `natal-icone-${f}.png`)
  }
  await b.close()
})()
