import { h, snd } from './main.js'; import { label, worth, checkout, STARTS, LEGS, DARTS } from '../server/rules.js';
const mine = S => S.phase === 'play' && S.turn === S.me && S.me >= 0, fly = A => A.scene.busy, lab = d => label(d);
// medan pilen flyger visas ställningen som den var innan
const left = (A, i) => fly(A) && A.scene.flying.seat === i ? A.scene.shown ?? A.S.seats[i].left : A.S.seats[i].left, visit = A => { const v = A.S.visit ?? []; return fly(A) && A.S.ev?.k === 'dart' && !A.scene.mine ? v.slice(0, -1) : v; };
const over = A => A.S.ev?.k === 'dart' && A.S.ev.over && !fly(A) ? A.S.ev : null, n1 = x => x ? x.toFixed(1).replace('.', ',') : '–';
let hints = 0; const WORDS = ['No score', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'], word = n => WORDS[n] ?? String(n);
export default {
  id: 'dart', title: 'Dart', max: 6, phrases: ['Haha!', 'Ren tur!', 'Snyggt!', 'Du är död snart'],
  demo: { seat: i => ({ left: [141, 87, 220, 301][i], legw: 0 }), state: { phase: 'play', start: 301, visit: [{ x: -3, y: 104, n: 20, m: 3 }, { x: 9, y: 101, n: 20, m: 3 }] } },
  setup: { start: 301, dout: false, legs: 1 },
  options(o, set, seg) { return [h('label', null, 'Poäng från start', seg(Object.fromEntries(STARTS.map(x => [x, x])), String(o.start), k => set({ start: +k }))), h('label', null, 'Så går man ut', seg({ nej: 'Rakt ut', ja: 'Dubbel ut' }, o.dout ? 'ja' : 'nej', k => set({ dout: k === 'ja' }))), h('label', null, 'Först till', seg(Object.fromEntries(LEGS.map(x => [x, x + ' leg'])), String(o.legs), k => set({ legs: +k })))]; },
  rules: `<p><b>Målet:</b> alla börjar på 101, 301 eller 501 poäng. Du ska ner till exakt noll före de andra.</p><p><b>Kasta:</b> håll inne fingret eller musknappen och dra dit du vill sikta. Handen darrar först och lugnar sig sedan. Släpp när ringen är där du vill ha den. Efter ett par sekunder blir armen trött och börjar skaka igen, så vänta inte för länge.</p><p><b>Din tur:</b> tre pilar per runda. Det du träffar dras från dina poäng.</p><table><tr><td><b>Stora fälten</b></td><td>Siffran på ringen</td></tr><tr><td><b>Yttre smala ringen</b></td><td>Dubbla poängen (D20 = 40)</td></tr><tr><td><b>Inre smala ringen</b></td><td>Tredubbla poängen (T20 = 60)</td></tr><tr><td><b>Mitten</b></td><td>25, och 50 för den röda bullseye</td></tr></table><p><b>Bust:</b> går du under noll räknas inte rundan, och du är tillbaka där du började den. Med dubbel ut måste sista pilen sitta i en dubbel eller i bullseye, och då är även 1 kvar en bust.</p><p><b>Killshot:</b> den som vinner matchen får revolvern. Den som kom sist ställs framför tavlan.</p>`,
  key(A, k) { if (k === ' ' && A.scene.canFire) { this.fire(A); return true; } return false; },
  fire(A) { if (!A.scene.canFire) return; A.scene.sent = true; A.send({ t: 'fire' }); A.render(); },
  throw(A, p) { const S = A.S; hints++; A.scene.throwMine(p, S.seats[S.me].left); A.send({ t: 'throw', ...p }); A.render(); },
  event(A, m, e) { if (e.k === 'shot' || e.k === 'duel') A.quiet(); if (e.k === 'leg') A.toast(`Leg ${m.leg} börjar`, 2200); },
  landed(A) {
    const S = A.S, e = S.ev; if (e?.k !== 'dart') return; const say = (t, ms = 250) => { if (e.seat !== S.me) setTimeout(() => A.S === S && A.bubble(S.seats[e.seat].pid, t), ms); }; if (!e.over) return;
    if (e.win) { snd.play('win'); snd.call(S.seats[e.seat].legw >= S.legs ? 'Game shot, and the match!' : 'Game shot!'); say('Där satt den!'); } else if (e.bust) { snd.play('bust'); snd.call('Bust!'); say(['Nej!', 'Attans', 'Typiskt'][S.seq % 3]); } else if (e.pts === 180) { snd.play('max'); snd.call('One hundred and eighty!'); say('180!!'); } else { if (e.pts >= 100) { snd.play('good'); say('Ja!'); } if (S.seats[e.seat].left > 0) snd.call(word(e.pts)); }
  },
  info: ({ S }) => S.phase === 'kill' ? 'Killshot' : `${S.start}, ${S.dout ? 'dubbel ut' : 'rakt ut'}`,
  status: ({ S }) => S.phase === 'score' ? 'Matchen är slut' : S.legs > 1 ? `Leg ${S.leg}, först till ${S.legs}` : 'Ett leg',
  tag: (A, s, i) => `${left(A, i)} kvar`,
  panel(A) {
    const S = A.S; if (S.phase !== 'play') return null; const act = S.turn ?? (S.ev?.k === 'dart' ? S.ev.seat : null);
    return h('div.board.panel' + (S.seats.length > 3 ? '.many' : ''), null, S.seats.map((s, i) => { const on = i === act, v = on ? visit(A) : []; return h('div.pl' + (on ? '.on' : '') + (i === S.me ? '.me' : ''), null, h('img', { src: A.face(s.char), alt: '' }), h('div.nm', null, h('b', null, A.name(i)), h('span', null, on && v.length ? v.map(lab).join('  ') : `Snitt ${n1(s.avg)}`)), S.legs > 1 && h('i.lg', { title: 'Vunna leg' }, s.legw), h('strong', null, left(A, i))); }));
  },
  middle(A, my) {
    const S = A.S, sc = A.scene, e = S.ev, n = A.name, D = S.duel; if (S.phase === 'kill') { if (S.shot || sc.shotT != null) return null; if (sc.sent) return null; if (D.shooter === S.me) return [h('div.say.big', null, 'Du vann!'), h('div.say.me', null, `Tryck för att skjuta ${n(D.victim)}`)]; if (D.victim === S.me) return h('div.say.dead', null, `${n(D.shooter)} vann. Du kom sist …`); return h('div.say.big', null, `${n(D.shooter)} vann. ${n(D.victim)} kom sist …`); }
    if (e?.k === 'deal' || e?.k === 'leg') return h('div.say', null, e.seat === S.me ? 'Du börjar' : `${n(e.seat)} börjar`);
    const o = over(A); if (o) { const big = o.win ? S.seats[o.seat].legw >= S.legs ? 'Matchen är vunnen!' : 'Vunnet leg!' : o.bust ? 'Bust!' : o.pts === 180 ? '180!' : `${o.pts}`; return h('div.res' + (o.bust ? '.bust' : o.win || o.pts >= 100 ? '.gold' : ''), null, h('b', null, big), h('span', null, visit(A).map(lab).join('  '))); }
    if (S.turn == null && !fly(A)) return null; const d = DARTS - (S.visit?.length ?? 0) + (fly(A) && S.ev?.k === 'dart' && !sc.mine ? 1 : 0), pips = h('span.pips', { 'aria-label': `${d} pilar kvar` }, [0, 1, 2].map(i => h('i' + (i < d ? '.on' : '')))), last = visit(A).at(-1);
    if (!my) return (S.turn ?? e.seat) === S.me ? null : h('div.say', null, `${n(S.turn ?? e.seat)} kastar`, pips); if (fly(A)) return null; const c = checkout(S.seats[S.me].left, DARTS - S.visit.length, S.dout);
    return [last && h('div.hit', null, lab(last)), h('div.say', null, c ? h('span', null, 'Väg ut: ', h('b', null, c.map(lab).join('  '))) : hints < 4 ? 'Håll inne, sikta och släpp' : `${S.seats[S.me].left} kvar`, pips)];
  },
  headline: A => { const w = A.S.seats.findIndex(s => s.place === 1); return w === A.S.me ? 'Du vann!' : `${A.S.seats[w].name} vann`; },
  result: A => A.S.seats.map((s, i) => ({ i, p: s.place, top: s.place === 1, sub: [i === A.S.duel?.victim ? 'Skjuten' : 0, `Snitt ${n1(s.avg)}`, s.top ? `bästa runda ${s.top}` : 0, s.out ? `gick ut på ${s.out}` : 0, s.n180 ? `${s.n180} × 180` : 0].filter(Boolean).join(', ').replace('n, S', 'n, s'), right: A.S.legs > 1 ? `${s.legw} leg` : s.place === 1 ? 'Vinst' : `${s.left} kvar` })).sort((a, b) => a.p - b.p)
};
