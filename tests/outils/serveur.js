const http = require('http'), fs = require('fs'), path = require('path');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.json': 'application/json', '.md': 'text/plain; charset=utf-8', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
module.exports = function serve(root) {
  return new Promise(res => {
    const memoire = new Map();
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]);
      const f = path.join(root, p);
      if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
      // Audit A8 (31 décembre 2026) : chaque essai recharge tout le site ; les fichiers sont lus une seule fois sur le disque, puis servis de mémoire.
      const envoyer = d => { r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store', 'content-length': d.length }); r.end(d); };
      if (memoire.has(f)) return envoyer(memoire.get(f));
      fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end('nf'); } memoire.set(f, d); envoyer(d); });
    });
    s.listen(0, '127.0.0.1', () => res({ url: 'http://127.0.0.1:' + s.address().port, close: () => s.close() }));
  });
};
