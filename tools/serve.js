const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.'), port = +process.env.PORT || +process.argv[3] || 8765;
const types = { '.html': 'text/html', '.json': 'application/json', '.bin': 'application/octet-stream', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml' };
const launch = process.argv.includes('--open-city');
const server = http.createServer((q, r) => {
  let p;
  try { p = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); }
  catch { r.writeHead(400); return r.end(); }
  if (!p.startsWith(root + path.sep) || p.includes('\0') ||
      (launch && !p.startsWith(path.join(root, 'city') + path.sep))) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); });
});
const host = launch ? '127.0.0.1' : process.argv[4];
server.once('error', err => {
  if (!launch || err.code !== 'EADDRINUSE') throw err;
  console.log('Port ' + port + ' is occupied. Selecting a free port.');
  server.listen(0, host);
});
function check(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, res => {
      res.resume();
      res.once('error', reject);
      res.once('end', () => res.statusCode === 200 ? resolve() :
        reject(new Error(url + ' returned HTTP ' + res.statusCode)));
    });
    req.setTimeout(5000, () => req.destroy(new Error('Connection timed out')));
    req.once('error', reject);
  });
}
server.once('listening', async () => {
  const actual = server.address().port;
  if (!launch) return console.log('serving on ' + actual);
  const base = 'http://127.0.0.1:' + actual + '/city/';
  const url = base + 'index.html';
  try {
    await Promise.all(['index.html', 'index.json', 'terrain.png', 'big.json', 'bridges.json',
      'districts.json', 'overview.json', 'maproads.json'].map(name => check(base + name)));
  } catch (error) {
    console.error('Cannot load the game from ' + base, error.message);
    server.close();
    process.exitCode = 1;
    return;
  }
  console.log('Kaunas 3D is ready at ' + url);
  console.log('Keep this window open while playing. Press Ctrl+C to stop.');
  require('child_process').execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], err => {
    if (err) console.error('Open the address above in your browser.', err.message);
  });
});
server.listen(port, host);
