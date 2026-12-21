const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.'), port = +process.env.PORT || +process.argv[3] || 8765;
const types = { '.html': 'text/html', '.json': 'application/json', '.bin': 'application/octet-stream', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml' };
const launch = process.argv.includes('--open-city');
function openGame(url) {
  const chrome = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).map(dir => path.join(dir,'Google','Chrome','Application','chrome.exe')).find(p=>fs.existsSync(p));
  const child = require('child_process').spawn(chrome || 'rundll32.exe',
    chrome ? ['--new-window', url] : ['url.dll,FileProtocolHandler', url],
    { detached: true, stdio: 'ignore' });
  child.once('error', err => { console.error('Browser launch failed:', err.message); process.exitCode = 1; });
  child.unref();
}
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
    const deadline = setTimeout(() => req.destroy(new Error('Connection timed out')), 5000);
    req.once('close', () => clearTimeout(deadline));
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
    const portable = path.join(root,'city','Kaunas-3D.html');
    if (!fs.existsSync(portable)) { process.exitCode = 1; return; }
    console.log('Opening embedded city in Chrome:', portable);
    openGame(require('url').pathToFileURL(portable).href);
    return;
  }
  console.log('Kaunas 3D is ready at ' + url);
  console.log('Keep this window open while playing. Press Ctrl+C to stop.');
  openGame(url);
});
server.listen(port, host);
