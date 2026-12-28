// Dartpartiet: tur, poäng, leg, och till sist killshoten där vinnaren skjuter den som kom sist
import { Base, T, CHARS } from './base.js'; import { MAX_SEATS, STARTS, LEGS, DARTS, R, hit, worth, apply } from './rules.js'; import { botThrow } from './bot.js';
export { CHARS };
export const FLIGHT = 420, SHOW = 1700; // pilens väg till tavlan, och hur länge en färdig runda får ligga kvar
export class Room extends Base {
  constructor(code, o, end) { super(code, { ...o, size: o.size || 2 }, end); this.rulesFrom(o); }
  rulesFrom(o) { this.start0 = STARTS.includes(o.start) ? o.start : this.start0 ?? 301; this.dout = typeof o.dout === 'boolean' ? o.dout : this.dout ?? false; this.legs = LEGS.includes(o.legs) ? o.legs : this.legs ?? 1; }
  config(pid, m) { if (pid !== this.host || this.phase !== 'lobby') return; this.rulesFrom(m); super.config(pid, m); }
  get MAX() { return MAX_SEATS; }
  fresh() { return { left: this.start0 ?? 301, legw: 0, thrown: 0, sum: 0, top: 0, out: 0, n180: 0, last: null, place: 0 }; }
  deal() { this.leg = 0; this.duel = null; this.shot = null; this.first = this.dealer; this.newLeg('deal'); }
  newLeg(k) { for (const s of this.seats) { s.left = this.start0; s.last = null; } this.leg++; this.visit = []; this.phase = 'play'; this.turn = null; this.push({ k, seat: this.first }); this.later('go', T(2600), () => this.give(this.first)); }
  give(i) { this.turn = i; this.visit = []; this.from = this.seats[i].left; this.askTurn({ k: 'turn', seat: i }); }
  think() { return this.phase === 'kill' ? 4200 : this.visit.length ? 1150 + Math.random() * 500 : 1900 + Math.random() * 500; }
  limit(s) { return this.phase === 'kill' ? 12000 : !s.ws ? 5000 : s.nap ? 9000 : 40000; }
  w(ms) { return T(this.seats.some(s => !s.bot && s.ws) ? ms : ms / 3); }
  act(i, m) { if (i !== this.turn) return; if (m.t === 'throw' && this.phase === 'play') { const x = +m.x, y = +m.y; if (!Number.isFinite(x) || !Number.isFinite(y)) return; const now = Date.now(); if (now - (this.lastDart ?? 0) < T(FLIGHT)) return; this.toss(i, x, y); } else if (m.t === 'fire' && this.phase === 'kill') this.fire(i); }
  auto(i) { if (this.phase === 'kill') return this.fire(i); const s = this.seats[i], p = botThrow(s.left, DARTS - this.visit.length, this.dout, s.bot ? this.level : 'normal'); this.toss(i, p.x, p.y); }
  toss(i, x, y) {
    this.lastDart = Date.now(); const lim = 700, d = Math.hypot(x, y), k = d > lim ? lim / d : 1; x = +(x * k).toFixed(1); y = +(y * k).toFixed(1);
    const s = this.seats[i], h = hit(x, y), a = apply(s.left, h, this.dout), dart = { x, y, ...h, off: Math.hypot(x, y) > R.edge }; this.visit.push(dart); s.thrown++;
    const n = this.visit.length, ev = { k: 'dart', seat: i, n, ...dart, bust: a.bust, win: a.win }; s.left = a.bust ? this.from : a.left;
    const over = a.bust || a.win || n >= DARTS; if (!over) return this.askTurn(ev);
    const pts = a.bust ? 0 : this.visit.reduce((q, v) => q + worth(v), 0); s.sum += pts; s.last = pts; s.top = Math.max(s.top, pts); if (pts === 180) s.n180++; if (a.win) { s.legw++; s.out = Math.max(s.out, this.from); }
    this.hush(); this.push({ ...ev, over: true, pts }); const wait = FLIGHT + (a.win ? 3000 : pts >= 140 ? 2600 : SHOW);
    if (a.win) { if (s.legw >= this.legs) return this.later('go', this.w(wait), () => this.finish(i)); this.first = this.after(this.first); return this.later('go', this.w(wait), () => this.newLeg('leg')); }
    this.later('go', this.w(wait), () => this.give(this.after(i)));
  }
  // Placering: flest leg, sedan minst kvar, sedan bäst snitt. Sist hamnar framför revolvern
  finish(w) {
    const avg = s => s.thrown ? s.sum / s.thrown : 0, o = this.seats.map((_, i) => i).sort((a, b) => (b === w) - (a === w) || this.seats[b].legw - this.seats[a].legw || this.seats[a].left - this.seats[b].left || avg(this.seats[b]) - avg(this.seats[a]));
    o.forEach((i, k) => this.seats[i].place = k + 1); this.seats[w].score++; this.duel = { shooter: w, victim: o.at(-1) }; this.shot = false; this.phase = 'kill'; this.visit = []; this.turn = w; this.askTurn({ k: 'duel', ...this.duel });
  }
  fire() { if (this.shot) return; this.shot = true; this.hush(); this.push({ k: 'shot', ...this.duel }); this.later('go', this.w(7600), () => this.endRound(this.duel)); }
  toBot(p) { super.toBot(p); }
  toLobby(pid) { super.toLobby(pid); if (this.phase === 'lobby') this.duel = null; }
  pub() { return { visit: this.visit, from: this.from ?? this.start0, leg: this.leg, duel: this.duel, shot: !!this.shot }; }
  seat(s) { return { left: s.left, legw: s.legw, last: s.last, avg: s.thrown ? s.sum / s.thrown * 3 : 0, thrown: s.thrown, top: s.top, out: s.out, n180: s.n180, place: s.place }; }
  push(ev) { this.extra = { start: this.start0, dout: this.dout, legs: this.legs }; super.push(ev); }
}
