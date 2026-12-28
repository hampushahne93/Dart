// Darttavlan i millimeter: x åt höger och y uppåt sett från kastaren, mitten i bullseye
export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const R = { bull: 6.35, ring: 15.9, t0: 99, t1: 107, d0: 162, d1: 170, edge: 225.5 };
export const MAX_SEATS = 6, STARTS = [101, 301, 501], LEGS = [1, 2, 3], DARTS = 3;
// Vad ger en pil som sitter i (x, y)? n = siffran (25 för bull), m = 0 miss, 1, 2 eller 3
export function hit(x, y) {
  const r = Math.hypot(x, y); if (r <= R.bull) return { n: 25, m: 2 }; if (r <= R.ring) return { n: 25, m: 1 };
  const n = ORDER[Math.floor((Math.atan2(x, y) / (Math.PI * 2) + 1 + 1 / 40) * 20) % 20]; return { n: r > R.d1 ? 0 : n, m: r > R.d1 ? 0 : r >= R.d0 ? 2 : r >= R.t0 && r <= R.t1 ? 3 : 1 };
}
export const worth = h => h.n * h.m;
export const label = h => !h.m ? 'Miss' : h.n === 25 ? h.m === 2 ? 'Bullseye' : '25' : ['', '', 'D', 'T'][h.m] + h.n;
// mitten av ett fält
export function spot(n, m) { if (n === 25) return { x: m === 2 ? 0 : 11, y: 0 }; const a = ORDER.indexOf(n) * Math.PI / 10, r = m === 3 ? 103 : m === 2 ? 166 : 135; return { x: Math.sin(a) * r, y: Math.cos(a) * r }; }
// Kastet räknas: vad blir kvar, blev det bust eller är legget vunnet?
export function apply(left, h, dout) { const l = left - worth(h); if (l === 0 && (!dout || h.m === 2)) return { left: 0, win: true, bust: false }; if (l < 0 || l === 0 || (dout && l === 1)) return { left, win: false, bust: true }; return { left: l, win: false, bust: false }; }
// Vägen ut: den bästa följden av pilar som går jämnt upp, eller null
const ALL = []; for (let n = 20; n; n--) ALL.push({ n, m: 3 }); ALL.push({ n: 25, m: 2 }, { n: 25, m: 1 }); for (let n = 20; n; n--) ALL.push({ n, m: 1 }); for (let n = 20; n; n--) ALL.push({ n, m: 2 });
const LAST = [20, 16, 18, 12, 8, 10, 4, 14, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1, 25], memo = new Map();
const cost = h => h.m === 1 ? h.n === 25 ? 6 : 1 : h.m === 3 ? 4 + (20 - h.n) * .12 : h.n === 25 ? 9 : 6;
export function checkout(left, darts, dout) {
  const k = left * 8 + darts * 2 + (dout ? 1 : 0); if (memo.has(k)) return memo.get(k); let best = null, bc = 1e9; const end = [];
  if (dout) LAST.forEach((n, i) => end.push([{ n, m: 2 }, n === 25 ? 9 : 5 + i * .22])); else for (const h of ALL) end.push([h, cost(h)]);
  const go = (l, d, seq, c) => { if (c >= bc) return; for (const [h, q] of end) if (worth(h) === l && c + q < bc) { bc = c + q; best = [...seq, h]; } if (d > 1) for (const h of ALL) { const r = l - worth(h); if (r > (dout ? 1 : 0)) go(r, d - 1, [...seq, h], c + cost(h) + 3); } };
  if (left <= (dout ? 170 : 180) && left > 0) go(left, darts, [], 0); memo.set(k, best); return best;
}
