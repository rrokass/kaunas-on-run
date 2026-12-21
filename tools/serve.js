const http = require('http'), fs = require('fs'), path = require('path');
const root = process.argv[2], port = +process.env.PORT || +process.argv[3] || 8765;
const types = { '.html': 'text/html', '.json': 'application/json', '.bin': 'application/octet-stream', '.js': 'text/javascript' };
http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!p.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); });
}).listen(port, () => console.log('serving on ' + port));
