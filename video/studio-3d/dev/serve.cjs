// Servidor estático mínimo + receptor de quadros (POST /frame → callback). Usado pelos scripts de render.
const http = require('http'), fs = require('fs'), path = require('path')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' }
module.exports = function serve(root, onFrame) {
  return new Promise(res => {
    const srv = http.createServer((q, s) => {
      if (q.method === 'POST') { const parts = []; q.on('data', d => parts.push(d)); q.on('end', async () => { await onFrame(Buffer.concat(parts), q.url); s.end('ok') }); return }
      const f = path.join(root, decodeURIComponent(q.url.split('?')[0]))
      fs.readFile(f, (e, d) => { if (e) { s.statusCode = 404; return s.end() } s.setHeader('Content-Type', TYPES[path.extname(f)] || 'application/octet-stream'); s.end(d) })
    }).listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port }))
  })
}
