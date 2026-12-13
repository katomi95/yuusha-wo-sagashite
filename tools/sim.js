// 戦闘バランス確認： node tools/sim.js [games]
const B = require('../js/battle.js');
const N = +process.argv[2] || 3000;

function incoming(s) {
  const a = s.intent;
  if (!a || !a.dmg) return 0;
  return a.who === 'all' ? a.dmg * B.alive(s).length : a.dmg;
}

const bots = {
  random: (s) => Math.floor(s.rng() * s.hand.length),
  attacker: (s) => {
    let best = 0, bi = 0;
    s.hand.forEach((c, i) => { const d = B.cardDamage(s, c); if (d > best) { best = d; bi = i; } });
    return bi;
  },
  smart: (s) => {
    const h = s.hand, e = s.enemy, a = s.intent;
    const idx = (c) => h.indexOf(c);
    const bestAtk = (exclude) => {
      let best = -1, bi = -1;
      h.forEach((c, i) => {
        if (exclude && exclude.includes(c)) return;
        const d = B.cardDamage(s, c);
        if (d > best) { best = d; bi = i; }
      });
      return bi;
    };
    if (e.stagger > 0) {
      if (idx('feint') >= 0 && !e.extended) return idx('feint');
      return bestAtk();
    }
    const al = B.alive(s);
    const low = al.slice().sort((x, y) => x.hp - y.hp)[0];
    const inc = incoming(s);
    const target = a.who && a.who !== 'all' ? B.member(s, a.who) : null;
    const danger = (a.who === 'all' && al.some((p) => p.hp <= a.dmg)) || (target && target.hp <= a.dmg);
    if ((a.heavy || danger || inc >= 20) && idx('guard') >= 0) return idx('guard');
    if (danger && idx('heal') >= 0) return idx('heal');
    if (s.def.feintBreaks && (a.windup || a.heavy) && idx('feint') >= 0) return idx('feint');
    if (low.hp < low.max * 0.45 && idx('heal') >= 0) return idx('heal');
    if (al.filter((p) => p.hp < p.max * 0.6).length >= 2 && idx('pray') >= 0) return idx('pray');
    const hold = s.def.rockfall && e.rocks < 2 ? ['combo', 'smash', 'feint'] : [];
    if (a.guard) { const i = h.findIndex((c) => B.CARDS[c].type === 'heal'); if (i >= 0 && low.hp < low.max) return i; }
    let i = bestAtk(hold);
    if (i < 0 || B.CARDS[h[i]].type !== 'atk') {
      i = h.findIndex((c) => !hold.includes(c));
      if (i < 0) i = 0;
    }
    return i;
  },
};

const UPS = { rat: {}, boar: {}, dogs: { slash: 1 }, turtle: { slash: 1 }, spider: { slash: 1, heal: 2 }, soldier: { slash: 1, heal: 2, fire: 1 } };
for (const enemy of ['rat', 'boar', 'dogs', 'turtle', 'spider', 'soldier']) {
  const up = UPS[enemy];
  for (const [bn, bot] of Object.entries(bots)) {
    let win = 0, turns = 0, fell = 0, hpLeft = 0, rocks = 0;
    for (let g = 0; g < N; g++) {
      const s = B.create(enemy, { rng: B.mulberry(g * 7919 + 13), up });
      let guard = 0;
      while (!s.over && guard++ < 60) B.play(s, bot(s));
      if (s.over === 'win') { win++; hpLeft += B.alive(s).reduce((a, p) => a + p.hp, 0); }
      turns += s.turn; if (s.stats.fell) fell++; rocks += s.enemy.rocks;
    }
    console.log(`${enemy.padEnd(8)} ${bn.padEnd(9)} win ${(win / N * 100).toFixed(1).padStart(5)}%  turns ${(turns / N).toFixed(1)}  fell ${(fell / N * 100).toFixed(0)}%  hpLeft ${(hpLeft / Math.max(1, win)).toFixed(0)}  rocks ${(rocks / N).toFixed(2)}`);
  }
}
