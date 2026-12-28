import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const TOP = .76; const GAIN = 1.6; // samma som i ljusbakningen
const tex = (l, u, srgb, rx = 1, ry = rx) => { const t = l.load(u); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
const box = (w, h, d, x, y, z, r = 0) => { const g = r ? new RoundedBoxGeometry(w, h, d, 4, r) : new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g.index ? g.toNonIndexed() : g; };
const cyl = (a, b, h, x, y, z, s = 20) => new T.CylinderGeometry(a, b, h, s).translate(x, y, z).toNonIndexed();
const rr = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };

// tavellampan finns inte med i ljusbakningen, så dess sken på vägg, panel och golv läggs till här
const lit = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }`).replace('#include <map_fragment>', `#include <map_fragment>
  if (vW.z > 3.47 && vW.y > 1.06 && vW.y < 2.52) { vec2 p = vW.xy; float n = vn(p * 3.1) * .34 + vn(p * 9.) * .24 + vn(p * 31.) * .18 + vn(p * 120.) * .13 + vn(p * 330.) * .11, k = smoothstep(1.06, 1.14, vW.y) * smoothstep(2.52, 2.4, vW.y); diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(map, vMapUv, 5.).rgb * diffuse * (.68 + .64 * n), k); }
  { vec3 L = vec3(0., 2.33, 2.9) - vW; float d2 = dot(L, L), d = sqrt(d2); vec3 dir = -L / d; float cone = smoothstep(.12, .72, dot(dir, normalize(vec3(0., -.62, .5)))); float up = exp(-3.2 * length(vW - vec3(0., 2.35, 3.4))) * step(2.2, vW.z);
    diffuseColor.rgb *= 1.25 + vec3(1., .82, .6) * (5.2 * cone / (.25 + d2) * smoothstep(-.3, .4, vW.z) + up * 3.); }`); };

// Rummet har allt ljus inräknat i förväg i en enda bild, så det kostar nästan inget att rita.
export async function buildWorld(scene, L, gl, hi) {
  const [room, atlas] = await Promise.all([gl.loadAsync('assets/rum.glb'), L.loadAsync(hi ? 'assets/rum_l.webp' : 'assets/rum_m.webp')]);
  atlas.flipY = false; atlas.colorSpace = T.SRGBColorSpace; atlas.anisotropy = 8;
  const white = new T.Color(GAIN, GAIN, GAIN).multiplyScalar(1.2);
  room.scene.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m.name === 'rum') o.material = new T.MeshBasicMaterial({ map: atlas, color: white, side: T.DoubleSide, onBeforeCompile: lit }); else o.material = new T.MeshBasicMaterial({ map: m.map, color: new T.Color(1.2, 1.2, 1.2), vertexColors: !!o.geometry.attributes.color, alphaTest: /leaves/.test(m.name) ? .4 : 0, side: T.DoubleSide }); if (o.material.map) o.material.map.anisotropy = 4; o.matrixAutoUpdate = false; o.updateMatrix(); }); scene.add(room.scene);
  const M = {
    walnut: new T.MeshPhysicalMaterial({ map: tex(L, 'assets/tra.webp', 1, 1.15), normalMap: tex(L, 'assets/tra_n.webp', 0, 1.15), color: 0xcbbfb8, normalScale: new T.Vector2(.35, .35), roughness: .46, clearcoat: hi ? .3 : 0, clearcoatRoughness: .3 }),
    brass: new T.MeshStandardMaterial({ color: 0xc9a25a, metalness: 1, roughness: .27 }), trim: new T.MeshStandardMaterial({ color: 0x9a7a3c, metalness: .7, roughness: .5 }),
    ceramic: new T.MeshPhysicalMaterial({ color: 0x1c3f3b, roughness: .24, clearcoat: .7, clearcoatRoughness: .1 }), coffee: new T.MeshStandardMaterial({ color: 0x140803, roughness: .06 }),
    glass: new T.MeshPhysicalMaterial({ color: 0x0c0c0c, roughness: .03, transparent: true, opacity: .26, specularIntensity: 1, envMapIntensity: 2.4, side: T.DoubleSide, depthWrite: false }), amber: new T.MeshPhysicalMaterial({ color: 0xa3520f, roughness: .05, transparent: true, opacity: .84, emissive: 0x5a2503, emissiveIntensity: .5 }), coaster: new T.MeshStandardMaterial({ color: 0x3a1c10, roughness: .7 })
  };
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 6, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.45, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const blob = (w, d, o) => { const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: soft, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = 1; return m; };
  // golvet tar emot skuggor från bord, stolar och spelare
  const sh = new T.Mesh(new T.PlaneGeometry(6.7, 6.7).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .5, color: 0x050201 })); sh.position.y = .015; sh.receiveShadow = true; scene.add(sh); const ws = new T.Mesh(new T.PlaneGeometry(4, 2.6).rotateY(Math.PI), new T.ShadowMaterial({ opacity: .55, color: 0x050201 })); ws.position.set(0, 1.35, 3.488); ws.receiveShadow = true; scene.add(ws); const under = blob(1, 1, .62); under.visible = false;
  // vinternatt utanför
  const nt = L.load('assets/natt.webp'); nt.colorSpace = T.SRGBColorSpace; const out = new T.Mesh(new T.PlaneGeometry(3.5, 2.7), new T.MeshBasicMaterial({ map: nt, color: 0xd8d8d8 })); out.position.set(-1.15, 1.75, -4.2); scene.add(out);
  const SN = 220, sp = new Float32Array(SN * 3); for (let i = 0; i < SN; i++) { sp[i * 3] = -1.15 + (Math.random() - .5) * 2.4; sp[i * 3 + 1] = .8 + Math.random() * 1.8; sp[i * 3 + 2] = -3.5 - Math.random() * .6; } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); scene.add(new T.Points(sg, new T.PointsMaterial({ color: 0xcfdcf5, size: .013, transparent: true, opacity: .8 })));
  // mjukt sken runt lamporna
  const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,190,110,.75)'); g.addColorStop(.25, 'rgba(255,160,80,.28)'); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const glow = (x, y, z, s, o) => { const g = new T.Sprite(new T.SpriteMaterial({ map: halo, blending: T.AdditiveBlending, transparent: true, opacity: o, depthWrite: false })); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); return g; };
  glow(-3.02, 1.14, -1.18, 1.35, .55); glow(2.92, 1.12, -2.24, 1.35, .55); const candle = glow(-.62, 1.17, -3.2, .42, .8);
  // taklampa
  const pr = [[.012, .34], [.05, .335], [.075, .3], [.1, .25], [.2, .14], [.285, .02], [.292, 0]].map(p => new T.Vector2(...p)); const pend = new T.Group(); pend.position.y = 2.3; scene.add(pend);
  pend.add(new T.Mesh(new T.LatheGeometry(pr, 72), new T.MeshPhysicalMaterial({ color: 0x0b2b25, roughness: .22, clearcoat: .8, metalness: .1 })), new T.Mesh(new T.LatheGeometry(pr.map(p => new T.Vector2(Math.max(.001, p.x - .004), p.y - .003)), 72), new T.MeshBasicMaterial({ color: new T.Color(1.15, .78, .42), side: T.BackSide })), new T.Mesh(new T.TorusGeometry(.291, .0055, 12, 80).rotateX(Math.PI / 2), M.brass), new T.Mesh(cyl(.02, .034, .06, 0, .36, 0, 24), M.brass), new T.Mesh(cyl(.0035, .0035, .7, 0, .72, 0, 8), M.brass), new T.Mesh(new T.SphereGeometry(.05, 24, 16).translate(0, .06, 0), new T.MeshBasicMaterial({ color: new T.Color(4, 3, 1.8) }))); const pg = glow(0, 2.32, 0, 1.1, .35);
  const spot = new T.SpotLight(0xffe6cb, 14, 6, 1.15, .8, 1.6); spot.position.set(0, 2.36, 0); spot.castShadow = true; spot.shadow.mapSize.setScalar(hi ? 2048 : 1024); spot.shadow.camera.near = .4; spot.shadow.camera.far = 4; spot.shadow.bias = -.0003; spot.shadow.normalBias = .012; spot.shadow.radius = 5; scene.add(spot, spot.target);
  // svagt ljus i ansiktena och en sval kant från fönstret
  const key = new T.DirectionalLight(0xffeadb, .8); key.position.set(.9, 1.7, 2.8); const rimL = new T.DirectionalLight(0xffb981, .7); rimL.position.set(-3, 1.6, -1.6); const rimR = new T.DirectionalLight(0xffb981, .5); rimR.position.set(3, 1.5, -2.4); const cool = new T.DirectionalLight(0x9fbcf0, .08); cool.position.set(-1.1, 1.8, -3); scene.add(key, rimL, rimR, cool);
  const lathe = (p, s = 48) => new T.LatheGeometry(p.map(q => new T.Vector2(...q)), s);
  const mugG = lathe([[0, 0], [.031, 0], [.036, .003], [.0385, .012], [.040, .05], [.0405, .088], [.039, .0905], [.0372, .088], [.0365, .05], [.034, .012]]), handle = new T.TorusGeometry(.024, .0052, 14, 32, Math.PI * 1.06).rotateZ(-Math.PI / 2 - .09).scale(1, 1.12, 1).translate(.037, .046, 0), cof = new T.CircleGeometry(.0369, 40).rotateX(-Math.PI / 2).translate(0, .075, 0), coaG = lathe([[0, 0], [.05, 0], [.052, .002], [.05, .004], [0, .004]]);
  const glG = lathe([[0, .001], [.034, .001], [.037, .004], [.041, .092], [.0398, .093], [.0355, .016], [.034, .0135], [0, .0135]]), amG = lathe([[0, .014], [.0345, .0145], [.0368, .042], [0, .042]]), iceG = new RoundedBoxGeometry(.024, .022, .024, 3, .004);
  spot.intensity = 17;
  return {
    M, spot, update(t, dt) { const p = sg.attributes.position; for (let i = 0; i < SN; i++) { let y = p.getY(i) - dt * (.16 + (i % 7) * .02); if (y < .8) y = 2.6; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * .02); } p.needsUpdate = true; candle.material.opacity = .72 + Math.sin(t * 9) * .05 + Math.sin(t * 23) * .04; },
    drink(k) {
      const g = new T.Group(), add = (q, m, cast = true) => { const o = new T.Mesh(q, m); o.castShadow = cast; o.receiveShadow = !m.transparent; g.add(o); return o; }; const b = blob(.15, .15, .5); b.position.y = .0006; g.add(b); add(coaG, M.coaster);
      const u = new T.Group(); u.position.y = .004; g.add(u); const put = (q, m, c) => { const o = add(q, m, c); u.add(o); return o; };
      if (k % 2) { put(mugG, M.ceramic); put(handle, M.ceramic); put(cof, M.coffee, false); } else { put(amG, M.amber, false).renderOrder = 2; for (const [x, z, r] of [[-.01, .006, .4], [.013, -.008, 1.1]]) { const i = put(iceG, M.glass, false); i.position.set(x, .041, z); i.rotation.set(.3, r, .2); i.renderOrder = 3; } put(glG, M.glass, true).renderOrder = 4; }
      u.rotation.y = k * 1.3; return g;
    },
  };
}
