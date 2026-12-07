// Package the same handwritten ES modules into an import-free inline module.
// Chrome permits inline modules on file://, but blocks their file imports.
import {readFileSync,writeFileSync} from 'node:fs';
const sources=['logic','render','audio','app'];
const code=sources.map(name=>readFileSync(new URL(`../game/src/${name}.js`,import.meta.url),'utf8').replace(/^import .*?;\n/gm,'').replace(/^export /gm,'')).join('\n');
const html=`<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#101a1b"><meta name="description" content="Five-a-side football under the amber lights of a railway depot. Draw your route. Break their line."><title>SWITCHYARD FC — The Night Shift</title><link rel="icon" href="data:,"><link rel="stylesheet" href="./style.css"></head>
<body><canvas width="1600" height="1000" tabindex="0" aria-label="Switchyard FC soccer pitch. WASD move, left mouse pass or tackle, right mouse hold and release to shoot, Space run or press, Shift sprint, E switch, P pause."></canvas><p id="score" class="accessible" aria-live="off">DEPOT 0–0 SIGNAL</p><button id="action" type="button" hidden>Kick off</button><script type="module">
${code}</script></body></html>\n`;
writeFileSync(new URL('../game/index.html',import.meta.url),html);
console.log(`Wrote offline page: ${Buffer.byteLength(html)} bytes`);
