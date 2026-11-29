/* Career simulator: plays whole careers AI against AI in Node and prints the hero's win rate at every stage.
   It loads the Arena the way the page does. See tutor/arena/career-decks-design.md (Appendix A) for what the numbers mean.
   Usage: node tutor/tools/career-sim.js [gamesPerStage=24] [runs=2]
   Strategies: gear / allies / magic (always take that pack), value (the pack with the highest total value), none. */
'use strict';
const path = require('path');
const fs = require('fs');
const DIR = path.join(__dirname, '..', 'arena');
const r = (f) => require(path.join(DIR, f));
const A = r('engine.js');
for (const f of ['ltr', 'fin', 'msh', 'mshjmp', 'precon', 'core', 'classic', 'arena23', 'cmdr', 'ltc', 'fic', 'msc']) r(`${f}.js`);
const STD = Object.keys(r('std.js')); // the Famous Finals cards stay out of the career pool, as on the page
r('rules.js');
const SETS = r('sets.js'), CAR = r('career.js');

const face = (x) => (x ? { name: x[0], manaCost: x[1], type: x[2], text: x[3], power: x[4], toughness: x[5], colors: x[6] } : undefined);
const byName = new Map(), pool = [];
for (const [name, manaCost, type, text, power, toughness, fx] of JSON.parse(fs.readFileSync(path.join(DIR, 'cards.json'), 'utf8')).cards) {
  const raw = { name, manaCost, type, text, power, toughness };
  if (fx) { if (fx.b) raw.back = face(fx.b); if (fx.a) raw.adventure = face(fx.a); if (fx.m) raw.meld = face(fx.m); if (fx.mdfc) raw.mdfc = true; }
  const def = A.compileCard(raw);
  if (def) { pool.push(def); byName.set(name, def); }
}
A.lib.setLookup((n) => byName.get(n) || null);
const careerPool = pool.filter((d) => !STD.includes(d.name));
const names = (s) => s.cards.map((x) => (Array.isArray(x) ? x[0] : x));
const worldNames = (j) => new Set(names(SETS.sets.find((s) => s.code === CAR.journey(j).set)));
const plainNames = new Set(SETS.sets.filter((s) => !['MSH', 'FIN', 'LTR'].includes(s.code)).flatMap(names));

function main() {
  const N = +(process.argv[2] || 24), RUNS = +(process.argv[3] || 2);
  for (const jid of CAR.IDS) {
    const J = CAR.journey(jid);
    for (const strat of ['gear', 'allies', 'magic', 'value', 'none']) {
      const rows = J.stages.map(() => ({ w: 0, n: 0 }));
      for (let rs = 0; rs < RUNS; rs++) {
        let run = CAR.newRun(A, careerPool, worldNames(jid), 5000 + rs * 17, jid, plainNames);
        const rr = A.makeRng(99 + rs);
        for (let k = 0; k < J.stages.length; k++) {
          run.stage = k;
          const hero = CAR.heroDeck(A, careerPool, run), foe = CAR.stageDeck(A, careerPool, k, jid);
          for (let s = 0; s < N; s++) {
            const G = A.createGame({ decks: [hero, foe], seed: 77000 + k * 1000 + rs * 100 + s, record: false });
            A.playGame(G);
            rows[k].n++; if (G.winner === 0) rows[k].w++;
          }
          if (k === J.stages.length - 1 || strat === 'none') continue;
          const packs = CAR.packsFor(A, careerPool, worldNames(jid), run, k, 4242 + k + rs * 31);
          const gift = CAR.giftFor(run, k);
          let i = ['gear', 'allies', 'magic'].indexOf(strat);
          if (strat === 'value') { const sum = packs.map((p) => p.cards.reduce((t, n) => t + byName.get(n).value, 0)); i = sum.indexOf(Math.max(...sum)); }
          run = CAR.addCards(careerPool, run, packs[i].cards.concat(gift ? gift.cards : [])).run;
          const cp = CAR.campsOf(run).find((c) => c.after === k);
          if (cp) run = CAR.takeBlessing(run, cp.id, cp.options[rr.next() < 0.5 ? 0 : 1]);
        }
      }
      console.log(jid.padEnd(6), strat.padEnd(6), rows.map((x) => (x.w / x.n).toFixed(2)).join(' '));
    }
  }
}
if (require.main === module) main();
module.exports = { A, CAR, SETS, pool, byName, careerPool, worldNames, plainNames };
