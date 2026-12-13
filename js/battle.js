// カード戦闘ロジック（描画なし。Node から require してシミュレーションできる）
(function (root) {
  'use strict';

  const MEMBERS = [
    { id: 'roy', name: 'ロイ', job: '剣士', max: 40 },
    { id: 'nel', name: 'ネル', job: '魔術師', max: 28 },
    { id: 'tio', name: 'ティオ', job: '神官見習い', max: 32 },
  ];

  const CARDS = {
    slash: { name: '斬る', owner: 'roy', type: 'atk', dmg: 7, kind: 'phys', text: '剣で斬りつける' },
    smash: { name: '強打', owner: 'roy', type: 'atk', dmg: 14, kind: 'phys', text: '渾身の一撃。直後はロイが狙われ、傷も深くなる' },
    guard: { name: '守る', owner: 'roy', type: 'def', text: 'ロイが盾になる。このターンの被害を半分に' },
    fire: { name: '火球', owner: 'nel', type: 'atk', dmg: 9, kind: 'magic', text: '炎の魔法。鎧の上からでも通りやすい' },
    feint: { name: '牽制', owner: 'nel', type: 'sup', text: '敵の行動を弱め、溜めを崩す。体勢を崩した敵なら足止め' },
    heal: { name: '癒し', owner: 'tio', type: 'heal', amt: 12, text: 'いちばん傷の深い仲間を回復' },
    pray: { name: '祈り', owner: 'tio', type: 'heal', amt: 7, text: '全員を少しずつ回復' },
    combo: { name: '連携', owner: 'all', type: 'atk', dmg: 6, kind: 'phys', text: '動ける仲間全員で攻撃（人数×6）' },
  };

  const DECK = ['slash', 'slash', 'slash', 'smash', 'guard', 'guard', 'fire', 'fire',
    'feint', 'feint', 'heal', 'heal', 'pray', 'combo'];
  const HAND = 4;

  const ENEMIES = {
    rat: {
      name: '大ネズミ', hp: 26, armor: 0, art: 'rat', feintBreaks: true,
      pattern: ['bite', 'bite', 'windup', 'pounce'], loopFrom: 0,
      actions: {
        bite: { label: '噛みつく', dmg: 4, target: 'random' },
        windup: { label: '身を低くしている', windup: true, note: '次に飛びかかってくる' },
        pounce: { label: '飛びかかる', dmg: 9, target: 'random', heavy: true },
      },
    },
    boar: {
      name: '大イノシシ', hp: 34, armor: 2, art: 'boar', feintBreaks: true, crashOnGuard: true,
      pattern: ['tusk', 'windup', 'charge', 'tusk', 'tusk', 'windup', 'charge'], loopFrom: 3,
      actions: {
        tusk: { label: '牙で突く', dmg: 6, target: 'random' },
        windup: { label: '地面を掻いている', windup: true, note: '次に突進してくる' },
        charge: { label: '突進', dmg: 14, target: 'random', heavy: true },
      },
    },
    turtle: {
      name: '沼ガメ', hp: 32, armor: 2, art: 'turtle', feintBreaks: true,
      pattern: ['bite', 'shell', 'splash', 'windup', 'crunch', 'bite', 'shell', 'splash'], loopFrom: 3,
      actions: {
        bite: { label: '噛みつく', dmg: 6, target: 'random' },
        shell: { label: '甲羅にこもる', guard: 8, note: 'このターンは攻撃が通りにくい' },
        splash: { label: '泥を浴びせる', dmg: 4, target: 'all' },
        windup: { label: '首を引っ込めた', windup: true, note: '次に食らいついてくる' },
        crunch: { label: '食らいつく', dmg: 13, target: 'lowest', heavy: true },
      },
    },
    dogs: {
      name: '野犬の群れ', hp: 30, armor: 0, art: 'dogs', feintBreaks: true,
      pattern: ['bite', 'pack', 'bite', 'windup', 'rush'], loopFrom: 0,
      actions: {
        bite: { label: '噛みつく', dmg: 5, target: 'random' },
        pack: { label: '群れで飛びかかる', dmg: 3, target: 'all' },
        windup: { label: '遠吠えしている', windup: true, note: '次に一斉に襲ってくる' },
        rush: { label: '一斉に襲いかかる', dmg: 8, target: 'all', heavy: true },
      },
    },
    spider: {
      name: '大グモ', hp: 34, armor: 2, art: 'spider', feintBreaks: true,
      pattern: ['bite', 'web', 'windup', 'venom', 'bite', 'bite'], loopFrom: 0,
      actions: {
        bite: { label: '噛みつく', dmg: 7, target: 'random' },
        web: { label: '糸を吐く', dmg: 3, target: 'all' },
        windup: { label: '牙を鳴らしている', windup: true, note: '次に毒の牙が来る' },
        venom: { label: '毒の牙', dmg: 14, target: 'lowest', heavy: true },
      },
    },
    soldier: {
      name: '魔王軍の兵卒', hp: 94, armor: 6, art: 'soldier', feintBreaks: false, feintMul: 0.75, rockfall: true,
      pattern: ['slash', 'sweep', 'slash', 'windup', 'big', 'slash', 'sweep', 'windup', 'big', 'slash', 'sweep', 'slash'],
      loopFrom: 9,
      actions: {
        slash: { label: '斬りつける', dmg: 15, target: 'random' },
        sweep: { label: '薙ぎ払う', dmg: 9, target: 'all' },
        windup: { label: '剣を大きく振りかぶった', windup: true, note: '次に大技が来る' },
        big: { label: '大振り', dmg: 26, target: 'random', heavy: true, quake: true },
      },
    },
  };

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function create(enemyId, opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const def = ENEMIES[enemyId];
    const s = {
      enemyId, def, rng,
      up: { slash: (opts.up && opts.up.slash) || 0, heal: (opts.up && opts.up.heal) || 0, fire: (opts.up && opts.up.fire) || 0 },
      party: MEMBERS.map((m) => ({ id: m.id, name: m.name, job: m.job, max: m.max, hp: m.max })),
      enemy: { name: def.name, hp: def.hp, max: def.hp, armor: def.armor, step: 0, stagger: 0, extended: false, rocks: 0, enraged: false },
      deck: shuffle(DECK.slice(), rng), discard: [], hand: [],
      turn: 1, intent: null, over: null,
      stats: { cards: {}, turns: 0, fell: false, hurt: 0 },
    };
    refill(s);
    s.intent = nextIntent(s);
    return s;
  }

  const alive = (s) => s.party.filter((p) => p.hp > 0);
  const member = (s, id) => s.party.find((p) => p.id === id);
  function ownerAlive(s, c) {
    const o = CARDS[c].owner;
    if (o === 'all') return alive(s).length >= 2;
    return member(s, o).hp > 0;
  }

  function draw(s) {
    if (!s.deck.length) {
      s.deck = shuffle(s.discard.filter((c) => ownerAlive(s, c)), s.rng);
      s.discard = [];
    }
    while (s.deck.length && !ownerAlive(s, s.deck[s.deck.length - 1])) s.discard.push(s.deck.pop());
    if (!s.deck.length) return null;
    return s.deck.pop();
  }

  function refill(s) {
    s.hand = s.hand.filter((c) => {
      if (ownerAlive(s, c)) return true;
      s.discard.push(c);
      return false;
    });
    let guard = 0;
    while (s.hand.length < HAND && guard++ < 40) {
      const c = draw(s);
      if (!c) break;
      s.hand.push(c);
    }
    // 運の偏りを和らげる：攻撃が一枚もない／支援が一枚もない手札は一枚だけ引き直す
    const hasAtk = s.hand.some((c) => CARDS[c].type === 'atk');
    const hasSup = s.hand.some((c) => CARDS[c].type !== 'atk');
    if (s.hand.length === HAND && (!hasAtk || !hasSup)) {
      const want = hasAtk ? (c) => CARDS[c].type !== 'atk' : (c) => CARDS[c].type === 'atk';
      const i = s.deck.findIndex((c) => want(c) && ownerAlive(s, c));
      if (i >= 0) {
        const swapped = s.hand.pop();
        s.hand.push(s.deck.splice(i, 1)[0]);
        s.deck.unshift(swapped);
      }
    }
  }

  function actionAt(s, step) {
    const d = s.def;
    const n = d.pattern.length;
    const idx = step < n ? step : d.loopFrom + ((step - d.loopFrom) % (n - d.loopFrom));
    return { id: d.pattern[idx], ...d.actions[d.pattern[idx]] };
  }

  function pickTarget(s, mode) {
    const al = alive(s);
    if (!al.length) return null;
    if (mode === 'all') return 'all';
    if (mode === 'lowest') return al.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0].id;
    return al[Math.floor(s.rng() * al.length)].id;
  }

  function nextIntent(s) {
    const e = s.enemy;
    if (e.stagger > 0) return { id: 'stun', label: '身動きが取れない', stun: true, left: e.stagger };
    const a = actionAt(s, e.step);
    if (a.dmg) {
      a.dmg = a.dmg + (e.enraged ? 2 : 0);
      a.who = pickTarget(s, a.target);
    }
    return a;
  }

  function enemyArmor(s) {
    const e = s.enemy;
    if (e.stagger > 0) return 0;
    return e.armor + (s.intent && s.intent.guard ? s.intent.guard : 0);
  }

  function cardDamage(s, c) {
    const card = CARDS[c];
    if (card.type !== 'atk') return 0;
    let base = card.dmg;
    if (c === 'slash') base += s.up.slash;
    if (c === 'fire') base += s.up.fire;
    if (c === 'combo') base *= alive(s).length;
    const ar = enemyArmor(s);
    let d = card.kind === 'magic' ? base - Math.floor(ar / 2) : base - ar;
    d = Math.max(1, d);
    if (s.enemy.stagger > 0) d *= 2;
    return d;
  }

  function damageParty(s, who, n, ev) {
    const p = member(s, who);
    if (!p || p.hp <= 0) return;
    const real = Math.min(p.hp, n);
    p.hp -= real;
    s.stats.hurt += real;
    ev.push({ t: 'phit', who, n });
    if (p.hp <= 0) {
      s.stats.fell = true;
      ev.push({ t: 'down', who, text: `${p.name}が倒れた！` });
    }
  }

  function enemyAct(s, flags, ev) {
    const e = s.enemy;
    const def = s.def;
    if (e.stagger > 0) {
      e.stagger--;
      if (e.stagger > 0) ev.push({ t: 'log', text: `${e.name}は身動きが取れない！` });
      else {
        e.extended = false;
        ev.push({ t: 'log', text: def.rockfall ? `${e.name}は岩を押しのけ、立ち上がった。` : `${e.name}は体勢を立て直した。` });
      }
      return;
    }
    const a = s.intent;
    e.step++;
    if (a.guard) { ev.push({ t: 'log', text: `${e.name}は甲羅の中でじっとしている。` }); return; }
    if (a.windup) {
      if (flags.feint && def.feintBreaks) {
        e.step++; // 大技そのものを飛ばす
        ev.push({ t: 'log', text: `ネルの牽制で、${e.name}の溜めが崩れた！` });
      } else {
        ev.push({ t: 'log', text: `${e.name}は${a.label.replace(/た$/, 'ている')}……` });
      }
      return;
    }
    if (a.heavy && flags.feint && def.feintBreaks) {
      ev.push({ t: 'log', text: `ネルの牽制で、${e.name}の${a.label}は不発に終わった！` });
      return;
    }
    if (a.heavy && def.crashOnGuard && flags.guard) {
      e.stagger = 1;
      ev.push({ t: 'ehit', n: 0, crash: true });
      ev.push({ t: 'log', text: `ロイが${a.label}をいなした！ ${e.name}は柵に激突し、目を回している！` });
      return;
    }
    let mul = 1;
    if (flags.feint) mul *= def.feintBreaks ? 0.5 : (def.feintMul || 0.5);
    if (flags.guard) mul *= 0.5;
    ev.push({ t: 'log', text: `${e.name}の${a.label}！` + (flags.feint && !def.feintBreaks ? '（牽制はあまり効いていない）' : '') });
    if (a.who === 'all') {
      for (const p of alive(s)) damageParty(s, p.id, Math.max(1, Math.round(a.dmg * mul)), ev);
    } else {
      let who = a.who;
      if (!member(s, who) || member(s, who).hp <= 0) who = pickTarget(s, 'random');
      if (flags.exposed && member(s, 'roy').hp > 0) { who = 'roy'; mul *= 1.5; }
      if (flags.guard && member(s, 'roy').hp > 0) {
        if (who !== 'roy') ev.push({ t: 'log', text: 'ロイが仲間をかばった！' });
        who = 'roy';
      }
      if (who) damageParty(s, who, Math.max(1, Math.round(a.dmg * mul)), ev);
    }
    if (a.quake && def.rockfall && e.rocks < 2 && e.hp > 0) {
      e.rocks++;
      e.stagger = e.rocks === 1 ? 2 : 1;
      e.enraged = true;
      ev.push({ t: 'rock', first: e.rocks === 1 });
      ev.push({ t: 'log', text: e.rocks === 1 ? '剣が岩壁を砕いた！ 崩れた岩が兵卒を呑み込む！' : 'ひびの入った岩壁が、ふたたび崩れ落ちた！' });
      ev.push({ t: 'log', text: `${e.name}は岩に挟まれて動けない！` });
    }
  }

  // カードを1枚使い、敵の行動まで解決する。演出用のイベント列を返す
  function play(s, handIndex) {
    if (s.over) return [];
    const c = s.hand[handIndex];
    if (!c || !ownerAlive(s, c)) return [];
    const card = CARDS[c];
    const e = s.enemy;
    const ev = [];
    const flags = {};
    s.hand.splice(handIndex, 1);
    s.discard.push(c);
    s.stats.cards[c] = (s.stats.cards[c] || 0) + 1;
    ev.push({ t: 'card', card: c });

    if (card.type === 'atk') {
      const d = cardDamage(s, c);
      e.hp = Math.max(0, e.hp - d);
      const who = c === 'combo' ? '三人' : member(s, card.owner).name;
      ev.push({ t: 'log', text: c === 'combo' ? `${alive(s).length === 3 ? '三人' : 'ふたり'}で一斉にかかった！` : `${who}の${card.name}！` });
      ev.push({ t: 'ehit', n: d, big: e.stagger > 0 });
      if (c === 'smash') flags.exposed = true;
    } else if (c === 'guard') {
      flags.guard = true;
      ev.push({ t: 'log', text: 'ロイが盾を構えた。' });
    } else if (c === 'feint') {
      if (e.stagger > 0) {
        if (!e.extended) {
          e.stagger += 2;
          e.extended = true;
          ev.push({ t: 'log', text: `ネルの魔法が${e.name}の足を縫い止めた！ しばらく動けない！` });
        } else ev.push({ t: 'log', text: 'ネルの牽制。……もう足止めは効かない。' });
      } else {
        flags.feint = true;
        ev.push({ t: 'log', text: 'ネルの牽制！' });
      }
    } else if (c === 'heal') {
      const al = alive(s).sort((a, b) => a.hp / a.max - b.hp / b.max);
      const p = al[0];
      const amt = card.amt + s.up.heal;
      const real = Math.min(amt, p.max - p.hp);
      p.hp += real;
      ev.push({ t: 'log', text: `ティオの癒し。${p.name}の傷がふさがっていく。` });
      ev.push({ t: 'heal', who: p.id, n: real });
    } else if (c === 'pray') {
      ev.push({ t: 'log', text: 'ティオの祈り。皆の息が少し整った。' });
      for (const p of alive(s)) {
        const real = Math.min(card.amt, p.max - p.hp);
        p.hp += real;
        ev.push({ t: 'heal', who: p.id, n: real });
      }
    }

    if (e.hp <= 0) {
      s.over = 'win';
      s.stats.turns = s.turn;
      ev.push({ t: 'win' });
      return ev;
    }

    enemyAct(s, flags, ev);
    if (!alive(s).length) {
      s.over = 'lose';
      s.stats.turns = s.turn;
      ev.push({ t: 'lose' });
      return ev;
    }
    s.turn++;
    refill(s);
    s.intent = nextIntent(s);
    return ev;
  }

  const api = { MEMBERS, CARDS, DECK, ENEMIES, create, play, cardDamage, alive, mulberry, member };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Battle = api;
})(typeof window !== 'undefined' ? window : globalThis);
