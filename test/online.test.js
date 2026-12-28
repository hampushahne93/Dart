// Spelar riktiga partier över nätet i snabbspolning
import { spawn } from 'child_process'; import assert from 'assert'; import WebSocket from 'ws'; import { worth } from '../server/rules.js';
const PORT = 3977, srv = spawn('node', ['server/index.js'], { env: { ...process.env, PORT, FAST: 60 }, stdio: 'inherit' }), wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 60000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('tog för lång tid: ' + f); await wait(5); } }; await wait(500);
const seen = { darts: 0, shots: 0, bust: 0, legs: 0 };
async function mk(name) {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`), c = { ws, name, S: null, games: 0, play: true, send: o => ws.send(JSON.stringify(o)) }; await new Promise(r => ws.on('open', r));
  ws.on('message', d => { const m = JSON.parse(d); if (m.t === 'you') c.you = m; if (m.t === 'error') c.err = m; if (m.t !== 'state') return; const p = c.S; c.S = m; const e = m.ev;
    if (m.phase !== 'lobby') for (const s of m.seats) assert(s.left >= 0 && s.left <= m.start);
    if (e?.k === 'dart' && c.main) { seen.darts++; if (e.bust) { seen.bust++; assert.equal(m.seats[e.seat].left, m.from); } else assert.equal(m.seats[e.seat].left, m.from - m.visit.reduce((q, v) => q + worth(v), 0)); if (e.win) { seen.legs++; if (m.dout) assert.equal(e.m, 2); } }
    if (e?.k === 'shot') { if (c.main) seen.shots++; assert.notEqual(e.shooter, e.victim); assert.equal(m.seats[e.shooter].place, 1); assert.equal(m.seats[e.victim].place, m.seats.length); assert.equal(m.seats[e.shooter].legw, m.legs); }
    if (e?.k === 'end') { c.games++; if (c.play) c.send({ t: 'ready' }); }
    if (c.play && m.turn === m.me && m.me >= 0) setTimeout(() => { if (m.phase === 'kill') c.send({ t: 'fire' }); else c.send({ t: 'throw', x: (Math.random() - .5) * 90, y: 60 + (Math.random() - .5) * 200 }); }, 10); });
  return c;
}
try {
  const a = await mk('Anna'); a.main = true; a.send({ t: 'create', name: 'Anna', size: 4, start: 101, legs: 2, dout: false, level: 'hard' }); await until(() => a.S); const b = await mk('Bo'); b.send({ t: 'join', code: a.you.code, name: 'Bo' }); await until(() => a.S.seats.length === 2);
  b.send({ t: 'config', start: 501 }); await wait(30); assert.equal(a.S.start, 101); a.send({ t: 'config', legs: 1, dout: true }); await until(() => a.S.legs === 1 && a.S.dout); a.send({ t: 'start' }); await until(() => a.games >= 3); assert.equal(a.S.seats.length, 4);
  b.send({ t: 'throw', x: 1e9, y: 'x' }); b.send({ t: 'throw' }); b.send({ t: 'fire' });
  const c = await mk('Cia'); c.send({ t: 'join', code: a.you.code, name: 'Cia' }); await until(() => a.S.seats.some(s => s.name === 'Cia')); const g = a.games; await until(() => a.games > g + 1); c.ws.close(); await until(() => !a.S.seats.find(s => s.name === 'Cia')?.on || a.S.seats.every(s => s.on)); await until(() => a.games > g + 3); b.play = false; await until(() => a.games > g + 4); a.send({ t: 'leave' }); b.ws.close();
  for (const size of [2, 3, 6]) for (const start of [101, 301, 501]) { const s = await mk('Solo'); s.main = true; s.send({ t: 'create', solo: true, size, start, legs: size === 2 ? 2 : 1, level: 'hard', name: 'Solo' }); await until(() => s.games >= 1); assert.equal(s.S.seats.length, size); assert.equal(s.S.start, start); s.send({ t: 'leave' }); s.ws.close(); } console.log('klart', seen); assert(seen.shots >= 12 && seen.bust);
} catch (e) { console.error(e); process.exitCode = 1; } finally { srv.kill(); } process.exit();
