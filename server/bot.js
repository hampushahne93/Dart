// Boten siktar som en riktig spelare och handen darrar olika mycket. Den vet inte i förväg var pilen hamnar.
import { spot, checkout, worth } from './rules.js';
export const HAND = { easy: 33, normal: 20, hard: 10.5 };
const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(Math.PI * 2 * Math.random()); };
export function aim(left, darts, dout, level) {
  const out = checkout(left, darts, dout); if (out && (level !== 'easy' || out.length < 3)) return out[0];
  if (left > (dout ? 170 : 180) || level === 'easy' && left > 60) return level === 'easy' ? { n: 25, m: 1 } : { n: 20, m: 3 };
  // lägg upp ett bra slut till nästa runda
  for (const t of [40, 32, 36, 24, 16, 20, 8]) { const d = left - t; if (d > 0 && d <= 20) return { n: d, m: 1 }; } if (left > 100) return { n: 20, m: 3 }; if (left > 60) return { n: 20, m: 1 };
  for (let n = 20; n; n--) if (left - n > 1 && (left - n) % 2 === 0) return { n, m: 1 }; return { n: 1, m: 1 };
}
export function botThrow(left, darts, dout, level) { const s = HAND[level] ?? 23, t = spot(...Object.values(aim(left, darts, dout, level))), k = Math.random() < .04 ? 1.8 : 1; return { x: t.x + gauss() * s * k, y: t.y + gauss() * s * k * 1.05 }; }
