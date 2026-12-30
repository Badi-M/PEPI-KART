// node build.mjs  ->  index.html (tek dosya, cift tikla oyna); pepi-kart.html eski linkler icin ona yollar
import { build } from 'esbuild'; import { readFileSync as read, writeFileSync as write } from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none', loader: { '.json': 'json', '.webp': 'dataurl', '.glb': 'binary', '.mp3': 'binary' } });
let h = read('src/index.html', 'utf8').replace('/*CSS*/', () => read('src/style.css', 'utf8')).replace('/*JS*/', () => r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'));
write('index.html', h); write('pepi-kart.html', '<!DOCTYPE html><meta charset="utf-8"><title>P1 2026</title><meta http-equiv="refresh" content="0;url=index.html"><a href="index.html">P1 2026</a>\n'); console.log('index.html', (h.length / 1048576).toFixed(2) + ' MB');
