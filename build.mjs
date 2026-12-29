// node build.mjs  ->  pepi-kart.html (tek dosya, cift tikla oyna)
import { build } from 'esbuild'; import { readFileSync as read, writeFileSync as write } from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none', loader: { '.json': 'json' } });
let h = read('src/index.html', 'utf8').replace('/*CSS*/', () => read('src/style.css', 'utf8')).replace('/*JS*/', () => r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'));
write('pepi-kart.html', h); console.log('pepi-kart.html', (h.length / 1048576).toFixed(2) + ' MB');
