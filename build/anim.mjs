// Plockar ut stående rörelser ur Rocketbox filer till public/assets/anim.json (10 bilder/s, samma format som i de andra spelen)
import fs from 'fs'; import * as T from 'three'; import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
globalThis.window = globalThis; globalThis.document = { createElementNS: () => ({ addEventListener() { }, removeEventListener() { }, set src(v) { } }) };
const DIR = process.argv[2], L = new FBXLoader(), nm = s => s.replace(/[ _]+/g, ' '), old = JSON.parse(fs.readFileSync(process.argv[3]));
const LIST = { idle1: ['idle_neutral_01', 12], idle2: ['idle_neutral_02', 12], idle3: ['idle_neutral_03', 12], look: ['idle_look_around_01', 8], wait: ['idle_waiting_01', 14], nerv: ['idle_nervous_01', 9], nerv2: ['idle_nervous_02', 9], clap: ['claphands_01', 5], cheer: ['cheer_01', 5], cheer2: ['cheer_02', 5], laugh: ['gestic_laugh_low', 6], shrug: ['gestic_shrug_01', 5], sad: ['gestic_listen_sad_01', 8], walk: ['walk_neutral_01', 5, 20] };
const keys = Object.keys(old.m_idle_neutral_01.t), out = {};
for (const g of 'mf') for (const k in LIST) {
  const [f, max, FPS = 10] = LIST[k], b = fs.readFileSync(`${DIR}/${g}_${f}.fbx`), o = L.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''), c = o.animations.sort((a, b) => b.duration - a.duration)[0], mx = new T.AnimationMixer(o); mx.clipAction(c).play();
  const N = {}; o.traverse(x => { if (/^Bip01/.test(x.name)) N[nm(x.name)] ??= x; }); const n = Math.max(2, Math.floor(Math.min(c.duration, max) * FPS + 1e-3) + 1), t = {};
  for (const q of keys) t[q] = [];
  for (let i = 0; i < n; i++) { mx.setTime(Math.min(i / FPS, c.duration - 1e-4)); o.updateMatrixWorld(true); for (const q of keys) { const [bn, p] = q.split('|'), x = N[bn]; if (!x) { delete t[q]; continue; } if (p === 'q') t[q].push(...x.quaternion.toArray().map(v => +v.toFixed(3))); else t[q].push(...x.position.toArray().map(v => +v.toFixed(3))); } }
  { // roten i modellernas rum (meter), höften bär all vridning. Gången går på stället
    const R = new T.Quaternion(0, -Math.SQRT1_2, 0, Math.SQRT1_2), P = t['Bip01|p'], A = t['Bip01|q'], H = t['Bip01 Pelvis|q'], z1 = P.at(-1), z0 = P[2]; for (let i = 0; i < n; i++) { const w = new T.Quaternion(...A.slice(i * 4, i * 4 + 4)).multiply(new T.Quaternion(...H.slice(i * 4, i * 4 + 4))); H.splice(i * 4, 4, ...R.clone().invert().multiply(w).toArray().map(v => +v.toFixed(4))); A.splice(i * 4, 4, ...R.toArray().map(v => +v.toFixed(4))); if (k === 'walk') P[i * 3 + 2] -= z0 + (z1 - z0) * i / (n - 1); for (let c = 0; c < 3; c++) P[i * 3 + c] = +(P[i * 3 + c] / 100).toFixed(4); } if (k === 'walk') console.log(g, 'steg', (z1 - z0) / 100); }
  for (const q in t) { const w = q.endsWith('q') ? 4 : 3, a = t[q]; if (a.every((v, i) => Math.abs(v - a[i % w]) < (w === 4 ? .003 : .002))) t[q] = a.slice(0, w); }
  out[g + '_' + k] = { n, fps: FPS, t }; if (k === 'idle1' || k === 'walk') console.log(g, k, n, c.duration.toFixed(2), 'rot', t['Bip01|p']?.slice(0, 3), t['Bip01|p']?.slice(-3), t['Bip01|q']?.slice(0, 4), 'höft', t['Bip01 Pelvis|p']?.slice(0, 3));
}
for (const k of ['Bip01|p', 'Bip01|q', 'Bip01 Pelvis|p', 'Bip01 Pelvis|q', 'Bip01 Spine|q', 'Bip01 L UpperArm|q']) console.log('gammal', k, old.m_idle_neutral_01.t[k].slice(0, 4), 'ny', out.m_idle1.t[k]?.slice(0, 4));
fs.writeFileSync('public/assets/anim.json', JSON.stringify(out)); console.log(fs.statSync('public/assets/anim.json').size);
