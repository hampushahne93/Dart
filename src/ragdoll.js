// En kropp av punkter och stänger (Verlet). Skelettet följer punkterna, så fallet blir fysik och ingen färdig rörelse.
import * as T from 'three'; const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), H = 1 / 240;
const frame = (u, r) => { const y = u.clone().normalize(), z = V().crossVectors(r, y).normalize(), x = V().crossVectors(y, z); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
export class Ragdoll {
  constructor(p, dir, wall) {
    this.p = p; this.wall = wall; this.acc = 0; const b = p.b, w = n => b[n].getWorldPosition(V()), P = {}, add = (k, v, m, r) => P[k] = { x: v.clone(), o: v.clone(), m: 1 / m, r }; this.saved = Object.values(b).map(o => [o, o.position.clone(), o.quaternion.clone()]);
    const hd = w('Head'); add('pel', w('Pelvis'), 9, .13); add('nek', w('Neck'), 7, .1); add('hed', hd.clone().add(V(0, .1, 0)).add(V(0, .04, 0).applyQuaternion(b.Head.getWorldQuaternion(Q()))), 4.5, .1);
    for (const s of 'LR') { add('sh' + s, w(s + '_UpperArm'), 4, .09); add('el' + s, w(s + '_Forearm'), 1.8, .045); add('ha' + s, w(s + '_Hand'), .9, .035); add('hi' + s, w(s + '_Thigh'), 6, .1); add('kn' + s, w(s + '_Calf'), 3.2, .06); add('fo' + s, w(s + '_Foot'), 1.6, .07); } this.P = P;
    const D = (a, c) => P[a].x.distanceTo(P[c].x), C = this.C = [], rod = (a, c) => C.push({ a: P[a], b: P[c], d: D(a, c), k: 0 }), min = (a, c, f) => C.push({ a: P[a], b: P[c], d: D(a, c) * f, k: 1 }), max = (a, c, f) => C.push({ a: P[a], b: P[c], d: D(a, c) * f, k: 2 }), T_ = ['pel', 'nek', 'shL', 'shR', 'hiL', 'hiR'];
    for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) rod(T_[i], T_[j]); rod('nek', 'hed'); min('hed', 'shL', .72); min('hed', 'shR', .72); min('hed', 'pel', .87); for (const s of 'LR') { rod('sh' + s, 'el' + s); rod('el' + s, 'ha' + s); rod('hi' + s, 'kn' + s); rod('kn' + s, 'fo' + s); min('sh' + s, 'ha' + s, .5); min('hi' + s, 'fo' + s, .45); min('ha' + s, 'pel', .55); } min('knL', 'knR', .8); min('foL', 'foR', .7); min('elL', 'elR', .75); for (const s of 'LR') min('kn' + s, 'nek', .62); max('knL', 'knR', 2.6); max('foL', 'foR', 3.2);
    this.f0 = V(0, 0, 1).applyQuaternion(p.root.getWorldQuaternion(Q())); this.q0 = {}; for (const n in b) if (!/Finger|Eye|lip|brow|Jaw|Cheek|Mouth/i.test(n)) this.q0[n] = b[n].getWorldQuaternion(Q()); this.d0 = this.dirs(); this.fr0 = this.frames();
    const kick = (k, v) => P[k].o.addScaledVector(v, -H), side = V(dir.z, 0, -dir.x); kick('hed', dir.clone().multiplyScalar(4.6).add(V(0, .5, 0)).addScaledVector(side, .5)); kick('nek', dir.clone().multiplyScalar(1.5)); for (const s of 'LR') { kick('sh' + s, dir.clone().multiplyScalar(1.1)); kick('ha' + s, dir.clone().multiplyScalar(-.6).add(V(0, .9, 0))); kick('kn' + s, dir.clone().multiplyScalar(-.75)); }
  }
  frames() { const P = this.P, up = P.nek.x.clone().sub(P.pel.x); return { pel: frame(up, P.hiL.x.clone().sub(P.hiR.x)), che: frame(up, P.shL.x.clone().sub(P.shR.x)) }; }
  dirs() { const P = this.P, d = (a, b) => P[b].x.clone().sub(P[a].x).normalize(), o = { hed: d('nek', 'hed') }; for (const s of 'LR') Object.assign(o, { ['ua' + s]: d('sh' + s, 'el' + s), ['fa' + s]: d('el' + s, 'ha' + s), ['th' + s]: d('hi' + s, 'kn' + s), ['ca' + s]: d('kn' + s, 'fo' + s) }); return o; }
  step(dt) { if (this.age > 5) return; this.acc = Math.min(this.acc + dt, .05); while (this.acc >= H) { this.acc -= H; this.tick(); } this.pose(); }
  tick() { this.age = (this.age ?? 0) + H; const damp = this.age < .7 ? .9985 : this.age < 1.5 ? .994 : .982;
    const P = this.P, L = Object.values(P), t = V(), late = this.age > .22; for (const n in P) P[n].up = !late ? 9 : /pel|hi|kn|sh|nek/.test(n) ? .25 : .9; for (const q of L) { if (q.x.y - q.o.y > q.up * H) q.o.y = q.x.y - q.up * H; t.copy(q.x).sub(q.o).multiplyScalar(damp); q.o.copy(q.x); q.x.add(t); q.x.y -= 9.8 * H * H; }
    for (let i = 0; i < 9; i++) {
      for (const c of this.C) { t.copy(c.b.x).sub(c.a.x); const l = t.length() || 1e-6; if (c.k === 1 && l >= c.d || c.k === 2 && l <= c.d) continue; const f = (l - c.d) / l / (c.a.m + c.b.m); c.a.x.addScaledVector(t, f * c.a.m); c.b.x.addScaledVector(t, -f * c.b.m); }
      // knän böjs framåt och armbågar bakåt, sett från bröstkorgen
      const up = V().copy(P.nek.x).sub(P.pel.x), f = V().crossVectors(V().copy(P.hiL.x).sub(P.hiR.x), up).normalize(); const mv = (q, v, c) => { q.x.addScaledVector(v, c); q.o.addScaledVector(v, c); }; // flyttar utan att ge ny fart
      for (const s of 'LR') { const h = P['hi' + s], k = P['kn' + s], e = P['fo' + s]; t.copy(h.x).add(e.x).multiplyScalar(.5).sub(k.x); const d = t.dot(f); if (d > -.004) { mv(k, f, (d + .004) * .12); mv(h, f, -(d + .004) * .04); mv(e, f, -(d + .004) * .09); } t.copy(k.x).sub(h.x); const g = t.dot(f); if (g < -.07) { mv(k, f, (-.07 - g) * .15); mv(h, f, (g + .07) * .08); } const rt = V().copy(P.hiR.x).sub(P.hiL.x).normalize().multiplyScalar(s === 'R' ? 1 : -1), a = t.dot(rt), y = a < -.03 ? -.03 - a : a > .22 ? .22 - a : 0; if (y) { mv(k, rt, y * .12); mv(h, rt, -y * .064); } }
      for (const q of L) { const y = .012 + q.r; if (q.x.y < y) { q.x.y = y; if (!i) { q.o.x += (q.x.x - q.o.x) * .16; q.o.z += (q.x.z - q.o.z) * .16; } } if (q.x.z > this.wall - q.r) { q.x.z = this.wall - q.r; if (!i) { q.o.x += (q.x.x - q.o.x) * .05; q.o.y += (q.x.y - q.o.y) * .05; } } }
    }
  }
  pose() {
    const p = this.p, b = p.b, P = this.P, fr = this.frames(), d = this.dirs(), dp = fr.pel.clone().multiply(this.fr0.pel.clone().invert()), dc = fr.che.clone().multiply(this.fr0.che.clone().invert()), set = (n, q) => { if (b[n]) p.setWorld(b[n], q.clone().multiply(this.q0[n])); }, sw = (base, k) => Q().setFromUnitVectors(this.d0[k].clone().applyQuaternion(base), d[k]).multiply(base);
    b.root.position.copy(b.root.parent.worldToLocal(P.pel.x.clone())); b.root.updateMatrixWorld(true); set('Pelvis', dp); set('Spine', dp.clone().slerp(dc, .33)); set('Spine1', dp.clone().slerp(dc, .66)); set('Spine2', dc); const h = sw(dc, 'hed'); set('Neck', dc.clone().slerp(h, .5)); set('Head', h);
    for (const s of 'LR') { set(s + '_Clavicle', dc); const u = sw(dc, 'ua' + s), f = sw(u, 'fa' + s), t = sw(dp, 'th' + s), c = sw(t, 'ca' + s); set(s + '_UpperArm', u); set(s + '_Forearm', f); set(s + '_Hand', f); set(s + '_Thigh', t); set(s + '_Calf', c); set(s + '_Foot', c.clone().slerp(t, .15)); }
  }
  restore() { for (const [o, p, q] of this.saved) { o.position.copy(p); o.quaternion.copy(q); } this.p.root.updateMatrixWorld(true); }
}
