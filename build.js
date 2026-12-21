// Inlines the OSM dataset into the game page -> index.html (single file)
const fs = require('fs'), path = require('path');
const data = fs.readFileSync(process.argv[2], 'utf8').replace(/</g, '\\u003c');
fs.writeFileSync(path.join(__dirname, 'index.html'), fs.readFileSync(path.join(__dirname, 'game.html'), 'utf8').replace('__KDATA__', () => data));
console.log('index.html', (fs.statSync(path.join(__dirname, 'index.html')).size / 1024 | 0) + ' KB');
