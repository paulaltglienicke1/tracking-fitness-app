// Macht aus dem Expo-Web-Export einen flachen Ordner mit relativen Pfaden.
// So läuft die App unter jeder Adresse (z. B. GitHub Pages) und lässt sich als "Zum Home-Bildschirm"-App nutzen.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const src = process.argv[2] || 'dist';
const out = process.argv[3] || 'web';
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const jsDir = src + '/_expo/static/js/web';
const js = readdirSync(jsDir).filter((f) => f.endsWith('.js'));
if (js.length !== 1) throw new Error('Erwartet genau ein JS-Bundle, gefunden: ' + js.length);
// Fester Dateiname, damit ein neuer Upload die alte Datei ersetzt. Die Versionsnummer in der Adresse verhindert alte Stände im Cache.
const name = 'app.js';
const ver = js[0].replace(/^index-/, '').slice(0, 10);
copyFileSync(jsDir + '/' + js[0], out + '/' + name);
for (const f of ['favicon.ico', 'icon.png', 'manifest.json']) copyFileSync(src + '/' + f, out + '/' + f);
let h = readFileSync(src + '/index.html', 'utf8');
const head = `
<link rel="manifest" href="manifest.json">
<link rel="apple-touch-icon" href="icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Fitness">
<meta name="apple-mobile-web-app-status-bar-style" content="default">`;
h = h.replace(/<html lang="[^"]*"/, '<html lang="de"')
  .replace(/<link rel="icon" href="[^"]*"\s*\/>/, '<link rel="icon" href="favicon.ico"/>')
  .replace(/<script src="[^"]*" defer><\/script>/, `<script src="${name}?v=${ver}" defer></script>`)
  .replace('</head>', head + '\n</head>');
if (!h.includes(name)) throw new Error('Script-Tag nicht gefunden');
writeFileSync(out + '/index.html', h);
console.log('ok', out, name, ver);
