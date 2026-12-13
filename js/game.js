// 探索・会話・戦闘画面・移動・エンディングの進行
(function () {
  'use strict';
  const D = window.GameData, R = window.Render, B = window.Battle, S = window.Sound;
  const TS = R.TS, MW = 16, MH = 12, SCALE = 2;
  const SAVE_KEY = 'yuusha-wo-sagashite-v1';
  const $ = (id) => document.getElementById(id);
  const cv = $('field'), ctx = cv.getContext('2d');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const BLOCK = 'TWRFCM';
  const NAMECLASS = { 'ロイ': 'roy', 'ネル': 'nel', 'ティオ': 'tio' };

  let g = null, mapDef = null, bg = null;
  const P = { x: 0, y: 0, dir: 'down', moving: false, t: 0, fx: 0, fy: 0, tx: 0, ty: 0, path: [], frame: 0, hist: [] };
  let busy = false, pending = null, keyDir = null, hover = null, tapFx = null, afterRun = null;
  const npcDir = {};
  let crowdPos = null;

  // ─── 状態・保存 ─────────────────────
  function newState() {
    return { map: 'liden', flags: {}, journal: [], unlocked: ['liden'], items: [], stats: {}, seen: {}, log: [] };
  }
  function save() {
    if (!g || g.flags.ended) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...g, x: P.x, y: P.y, dir: P.dir, log: g.log.slice(-150) })); } catch (e) { /* 保存できない環境でも遊べる */ }
  }
  function loadSave() {
    try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
  }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* noop */ } }
  function ups() { return { slash: g.items.includes('glove') ? 1 : 0, heal: g.items.includes('notes') ? 2 : 0, fire: g.items.includes('tome') ? 1 : 0 }; }

  // ─── マップ ───────────────────────
  const CROWD = [
    { id: 'c1', look: 'woman2', x: 6, y: 9, talk: () => ['村の女|ハルナ村の魔獣を一撃で仕留めたって、本当なんでしょう？'] },
    { id: 'c2', look: 'man', x: 9, y: 9, talk: () => ['村の男|セナ村じゃ、病人を何十人も癒して回ったとか！'] },
    { id: 'c3', look: 'oldwoman', x: 6, y: 10, dir: 'right', talk: () => ['おばあさん|ありがたや、ありがたや……。これで、孫たちも安心して眠れます。'] },
    { id: 'c4', look: 'smith', x: 9, y: 10, dir: 'left', talk: () => ['村人|峠の岩山を一振りで崩したって聞きましたよ！ さすがだなあ。'] },
  ];
  function npcs() {
    let list = (mapDef.npcs || []).filter((n) => !n.visible || n.visible(g));
    if (g.map === 'toka' && g.flags.toka_crowd) {
      list = list.concat(CROWD.map((c) => ({ ...c, ...(crowdPos && crowdPos[c.id]) })));
    }
    return list;
  }
  const points = () => mapDef.points || [];
  const inRect = (o, x, y) => x >= o.x && x < o.x + (o.w || 1) && y >= o.y && y < o.y + (o.h || 1);

  function blocked(x, y) {
    if (x < 0 || y < 0 || x >= MW || y >= MH) return true;
    if (BLOCK.includes(mapDef.rows[y][x])) return true;
    if ((mapDef.houses || []).some((h) => inRect(h, x, y))) return true;
    if ((mapDef.deco || []).some((d) => d.type !== 'flowers' && inRect(d, x, y))) return true;
    if (points().some((p) => inRect(p, x, y))) return true;
    if (npcs().some((n) => n.x === x && n.y === y)) return true;
    return false;
  }
  function entityAt(x, y) {
    const n = npcs().find((v) => v.x === x && v.y === y);
    if (n) return { kind: 'npc', o: n };
    const p = points().find((v) => inRect(v, x, y));
    if (p) return { kind: 'point', o: p };
    return null;
  }
  function adjacentTo(ent, x, y) {
    const o = ent.o;
    for (const [dx, dy] of Object.values(DIRS)) if (inRect(o, x + dx, y + dy)) return true;
    return false;
  }
  function bfs(sx, sy, goal) {
    const key = (x, y) => y * MW + x;
    const prev = new Map([[key(sx, sy), null]]);
    const q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      if (goal(x, y)) {
        const path = [];
        let k = key(x, y);
        while (k !== key(sx, sy)) { path.unshift({ x: k % MW, y: Math.floor(k / MW) }); k = prev.get(k); }
        return path;
      }
      for (const [dx, dy] of Object.values(DIRS)) {
        const nx = x + dx, ny = y + dy;
        if (prev.has(key(nx, ny)) || blocked(nx, ny)) continue;
        prev.set(key(nx, ny), key(x, y));
        q.push([nx, ny]);
      }
    }
    return null;
  }

  function enterMap(id, pos) {
    g.map = id;
    mapDef = D.MAPS[id];
    bg = R.buildMap(mapDef, SCALE);
    const st = pos || mapDef.start;
    P.x = st.x; P.y = st.y; P.dir = st.dir || 'down';
    P.moving = false; P.path = []; pending = null;
    // 後ろの二人は、向いている方向の反対側に並べる
    const [bx, by] = DIRS[P.dir];
    const behind = (k) => {
      const x = P.x - bx * k, y = P.y - by * k;
      return x >= 0 && y >= 0 && x < MW && y < MH && !BLOCK.includes(mapDef.rows[y][x]) ? { x, y, dir: P.dir } : { x: P.x, y: P.y, dir: P.dir };
    };
    P.hist = [behind(1), behind(1).x === P.x && behind(1).y === P.y ? behind(1) : behind(2)];
    if (P.hist[1].x === P.x && P.hist[1].y === P.y) P.hist[1] = P.hist[0];
    crowdPos = null;
    S.play(mapDef.bgm);
    updateHud();
    save();
    const s = mapDef.onEnter && mapDef.onEnter(g);
    if (s) { if (busy) afterRun = s; else run(s); }
  }

  // ─── HUD・トースト ─────────────────────
  function updateHud() {
    if (!mapDef) return;
    $('place').textContent = mapDef.name;
    $('obj').textContent = D.objective(g);
  }
  let toastTimer = null;
  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  // ─── 会話 ────────────────────────
  const dlg = { resolve: null, full: '', shown: 0, timer: null, opened: 0, slow: false, readyAt: 0 };
  // slow: 一文字ずつゆっくり出し、出し終えて少し待つまでクリックを受け付けない（連打で読み飛ばさせない）
  function say(str, slow) {
    const i = str.indexOf('|');
    const name = i >= 0 ? str.slice(0, i) : '';
    const text = i >= 0 ? str.slice(i + 1) : str;
    g.log.push({ n: name, t: text });
    if (g.log.length > 300) g.log.splice(0, g.log.length - 300);
    const box = $('dialog');
    const nm = box.querySelector('.dname'), tx = box.querySelector('.dtext'), nx = box.querySelector('.dnext');
    nm.textContent = name;
    nm.className = 'dname ' + (NAMECLASS[name] || '');
    tx.className = 'dtext' + (name ? '' : ' narr');
    tx.textContent = '';
    nx.classList.add('hide');
    box.hidden = false;
    dlg.opened = performance.now();
    dlg.full = text; dlg.shown = 0;
    dlg.slow = !!slow;
    dlg.readyAt = Infinity;
    clearInterval(dlg.timer);
    dlg.timer = setInterval(() => {
      dlg.shown = Math.min(dlg.full.length, dlg.shown + (slow ? 1 : 2));
      tx.textContent = dlg.full.slice(0, dlg.shown);
      if (dlg.shown >= dlg.full.length) {
        clearInterval(dlg.timer); dlg.timer = null;
        if (slow) {
          dlg.readyAt = performance.now() + 1200;
          setTimeout(() => { if (dlg.full === text && !dlg.timer) nx.classList.remove('hide'); }, 1200);
        } else nx.classList.remove('hide');
      }
    }, slow ? 110 : 28);
    return new Promise((res) => { dlg.resolve = res; });
  }
  function advance() {
    if ($('dialog').hidden) return;
    if (performance.now() - dlg.opened < 160) return;
    if (dlg.slow && (dlg.timer || performance.now() < dlg.readyAt)) return;
    if (dlg.timer) {
      clearInterval(dlg.timer); dlg.timer = null;
      $('dialog').querySelector('.dtext').textContent = dlg.full;
      $('dialog').querySelector('.dnext').classList.remove('hide');
      return;
    }
    const r = dlg.resolve;
    dlg.resolve = null;
    if (r) { S.sfx('talk'); r(); }
  }
  function hideDialog() { $('dialog').hidden = true; }

  // ─── 台本の実行 ─────────────────────
  async function run(script) {
    if (!script || !script.length) return;
    busy = true;
    P.path = []; pending = null;
    try {
      for (const st of script) await step(st);
    } catch (e) {
      if (e !== 'abort') console.error(e);
      afterRun = null;
    } finally {
      hideDialog();
      busy = false;
      updateHud();
      save();
    }
    if (afterRun) { const s = afterRun; afterRun = null; setTimeout(() => run(s), 0); }
  }

  async function step(st) {
    if (typeof st === 'string') return say(st);
    if (st.slow) return say(st.slow, true);
    if (st.flag) g.flags[st.flag] = true;
    if (st.journal && !g.journal.includes(st.journal)) {
      g.journal.push(st.journal);
      S.sfx('journal');
      toast('旅の記録に書き留めた：' + D.JOURNAL[st.journal].title);
    }
    if (st.unlock && !g.unlocked.includes(st.unlock)) g.unlocked.push(st.unlock);
    if (st.item && !g.items.includes(st.item)) g.items.push(st.item);
    if (st.sfx) S.sfx(st.sfx);
    if (st.face) P.dir = 'up';
    if (st.crowdIn) { g.flags.toka_crowd = true; S.sfx('door'); }
    if (st.crowd) gatherCrowd();
    if (st.silence) { hideDialog(); await sleep(st.silence); }
    if (st.battle) { hideDialog(); await doBattle(st.battle, st); }
    if (st.go) {
      hideDialog();
      await fade(true);
      enterMap(st.go);
      await sleep(300);
      await fade(false);
    }
    if (st.ending) await ending(st.ending);
    updateHud();
  }

  function gatherCrowd() {
    // 村人たちが一行のまわりに集まってくる
    crowdPos = {};
    const taken = new Set();
    const free = [];
    for (let y = P.y - 2; y <= P.y + 2; y++) for (let x = P.x - 2; x <= P.x + 2; x++) {
      if ((x === P.x && y === P.y) || P.hist.some((h) => h.x === x && h.y === y)) continue;
      if (x < 1 || y < 1 || x > 14 || y > 10) continue;
      const ch = mapDef.rows[y][x];
      if (BLOCK.includes(ch)) continue;
      if ((mapDef.houses || []).some((h) => inRect(h, x, y)) || (mapDef.deco || []).some((d) => d.type !== 'flowers' && inRect(d, x, y))) continue;
      if ((mapDef.npcs || []).some((n) => n.x === x && n.y === y && (!n.visible || n.visible(g)))) continue;
      free.push({ x, y, d: Math.abs(x - P.x) + Math.abs(y - P.y) + (y < P.y ? 0.5 : 0) });
    }
    free.sort((a, b) => a.d - b.d);
    for (const c of CROWD) {
      const f = free.find((v) => !taken.has(v.x + ',' + v.y));
      if (!f) break;
      taken.add(f.x + ',' + f.y);
      const dx = P.x - f.x, dy = P.y - f.y;
      crowdPos[c.id] = { x: f.x, y: f.y, dir: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up') };
    }
  }

  function fade(on, instant) {
    const f = $('fade');
    f.classList.toggle('instant', !!instant);
    f.classList.toggle('on', on);
    return sleep(instant ? 30 : 540);
  }

  // ─── 操作 ────────────────────────
  function tileFromEvent(e) {
    const r = cv.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * MW);
    const y = Math.floor(((e.clientY - r.top) / r.height) * MH);
    if (x < 0 || y < 0 || x >= MW || y >= MH) return null;
    return { x, y };
  }
  function overlayOpen() {
    return !$('journal').hidden || !$('menu').hidden || !$('travel').hidden || !$('title').hidden || !$('battle').hidden;
  }

  cv.addEventListener('pointerdown', (e) => {
    S.init();
    if (busy || overlayOpen() || !mapDef) return;
    const t = tileFromEvent(e);
    if (!t) return;
    tapFx = { x: t.x, y: t.y, t: performance.now() };
    const ent = entityAt(t.x, t.y);
    const sx = P.moving ? P.tx : P.x, sy = P.moving ? P.ty : P.y;
    if (ent) {
      if (!P.moving && adjacentTo(ent, P.x, P.y)) { interact(ent); return; }
      const path = bfs(sx, sy, (x, y) => adjacentTo(ent, x, y));
      if (path) { P.path = path; pending = ent; }
      return;
    }
    if (t.x === sx && t.y === sy) return;
    const path = bfs(sx, sy, (x, y) => x === t.x && y === t.y);
    if (path) { P.path = path; pending = null; }
  });
  cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') hover = tileFromEvent(e); });
  cv.addEventListener('pointerleave', () => { hover = null; });

  $('app').addEventListener('pointerdown', (e) => {
    if ($('dialog').hidden) return;
    if (e.target.closest('button') || e.target.closest('.overlay')) return;
    advance();
  });

  const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
  window.addEventListener('keydown', (e) => {
    S.init();
    if (!$('battle').hidden && $('bresult').hidden) {
      const n = +e.key;
      if (n >= 1 && n <= 4) { clickCard(n - 1); e.preventDefault(); }
      if (!$('dialog').hidden && (e.code === 'Enter' || e.code === 'Space')) { advance(); e.preventDefault(); }
      return;
    }
    if (e.code === 'Escape') {
      if (!$('journal').hidden) $('journal').hidden = true;
      else if (!$('travel').hidden) $('travel').hidden = true;
      else if (!$('menu').hidden) $('menu').hidden = true;
      else if ($('title').hidden && $('battle').hidden) $('menu').hidden = false;
      return;
    }
    if (overlayOpen()) return;
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyZ') {
      e.preventDefault();
      if (!$('dialog').hidden) { advance(); return; }
      if (busy || P.moving) return;
      const [dx, dy] = DIRS[P.dir];
      const ent = entityAt(P.x + dx, P.y + dy);
      if (ent) interact(ent);
      return;
    }
    if (KEYMAP[e.code]) { keyDir = KEYMAP[e.code]; P.path = []; pending = null; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => { if (KEYMAP[e.code] === keyDir) keyDir = null; });
  window.addEventListener('blur', () => { keyDir = null; });

  function faceTo(fromX, fromY, toX, toY) {
    const dx = toX - fromX, dy = toY - fromY;
    if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  }

  function interact(ent) {
    const o = ent.o;
    // 向きを合わせる
    let tx = o.x, ty = o.y;
    for (const [dx, dy] of Object.values(DIRS)) if (inRect(o, P.x + dx, P.y + dy)) { tx = P.x + dx; ty = P.y + dy; }
    P.dir = faceTo(P.x, P.y, tx, ty);
    if (ent.kind === 'npc') {
      npcDir[o.id] = faceTo(o.x, o.y, P.x, P.y);
      run(o.talk(g));
    } else {
      g.seen[o.id] = true;
      run(o.talk(g));
    }
  }

  // ─── 移動の更新 ─────────────────────
  function startStep(nx, ny) {
    P.fx = P.x; P.fy = P.y; P.tx = nx; P.ty = ny;
    P.dir = faceTo(P.x, P.y, nx, ny);
    P.moving = true; P.t = 0; P.frame ^= 1;
  }
  function arrived() {
    P.hist.unshift({ x: P.fx, y: P.fy, dir: P.dir });
    P.hist.length = 2;
    P.x = P.tx; P.y = P.ty;
    if ((mapDef.exits || []).some((e) => e.x === P.x && e.y === P.y)) {
      P.path = []; pending = null; keyDir = null;
      onExit();
      return;
    }
    for (const tr of mapDef.triggers || []) {
      if (tr.when(g, P)) { P.path = []; pending = null; keyDir = null; run(tr.script(g)); return; }
    }
    if (!P.path.length && pending) {
      const ent = pending; pending = null;
      if (adjacentTo(ent, P.x, P.y)) interact(ent);
    }
  }
  function update(dt) {
    if (!mapDef || !$('title').hidden) return;
    const stepMs = mapDef.slow ? 270 : 150;
    if (P.moving) {
      P.t += dt / stepMs;
      if (P.t >= 1) { P.t = 0; P.moving = false; arrived(); }
    }
    if (!P.moving && !busy && !overlayOpen()) {
      if (P.path.length) {
        const n = P.path.shift();
        if (!blocked(n.x, n.y)) startStep(n.x, n.y);
        else { P.path = []; pending = null; }
      } else if (keyDir) {
        const [dx, dy] = DIRS[keyDir];
        P.dir = keyDir;
        if (!blocked(P.x + dx, P.y + dy)) startStep(P.x + dx, P.y + dy);
      }
    }
  }

  function onExit() {
    if (mapDef.noExit) { run(['ティオ|……今は、休まないと。']); return; }
    const list = g.unlocked.filter((p) => p !== g.map && D.PLACES[p]);
    if (!list.length) { run(['ティオ|まだ、この町で聞くことがあるよ。']); return; }
    openTravel();
  }

  // ─── 旅の地図 ──────────────────────
  const ROUTE = ['liden', 'harna', 'miro', 'sena', 'abbey', 'yoru', 'pass'];
  function openTravel() {
    const box = $('tmap');
    box.innerHTML = '';
    const known = ROUTE.filter((p) => g.unlocked.includes(p));
    let svg = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><g fill="none" stroke="#a8875a" stroke-width="0.8" stroke-dasharray="2 1.5">';
    for (let i = 1; i < known.length; i++) {
      const a = D.PLACES[known[i - 1]], b = D.PLACES[known[i]];
      svg += `<path d="M${a.x} ${a.y} Q ${(a.x + b.x) / 2 + 6} ${(a.y + b.y) / 2} ${b.x} ${b.y}"/>`;
    }
    svg += '</g>';
    // 飾りの山と森
    svg += '<g fill="#b8c8a0">' + [[15, 30], [30, 20], [80, 30], [88, 75], [12, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('') + '</g>';
    svg += '<g fill="#a89a88"><path d="M40 20 L48 6 L56 20Z"/><path d="M52 22 L60 10 L68 22Z"/><path d="M60 24 L66 14 L72 24Z"/></g>';
    svg += '</svg>';
    box.innerHTML = svg;
    for (const p of known) {
      const pl = D.PLACES[p];
      const b = document.createElement('button');
      b.className = 'node' + (p === g.map ? ' here' : ' primary');
      b.textContent = pl.name;
      b.style.left = pl.x + '%'; b.style.top = pl.y + '%';
      if (p !== g.map) b.onclick = () => { S.sfx('click'); $('travel').hidden = true; travel(p); };
      box.appendChild(b);
    }
    $('travel').hidden = false;
  }

  async function travel(p) {
    busy = true;
    await fade(true);
    const road = D.ROADS[p] && D.ROADS[p](g);
    if (road) {
      $('fade').style.zIndex = 15;
      busy = false;
      await run(road);
      busy = true;
      $('fade').style.zIndex = '';
    }
    enterMap(p);
    await sleep(250);
    await fade(false);
    busy = false;
    if (afterRun) { const s = afterRun; afterRun = null; run(s); }
  }

  // ─── 旅の記録・ログ ─────────────────────
  let jtab = 'notes';
  function openJournal() {
    renderJournal();
    $('journal').hidden = false;
  }
  function renderJournal() {
    document.querySelectorAll('#journal .tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === jtab));
    const body = $('jbody');
    const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    if (jtab === 'notes') {
      if (!g || !g.journal.length) { body.innerHTML = '<p class="empty">まだ何も書き留めていない。</p>'; return; }
      let h = g.journal.map((k) => `<div class="entry"><h3>${esc(D.JOURNAL[k].title)}</h3><p>${esc(D.JOURNAL[k].text)}</p></div>`).join('');
      const gear = [];
      if (g.items.includes('glove')) gear.push('猟師の手袋（ロイ：〈斬る〉+1）');
      if (g.items.includes('prop')) gear.push('勇者の剣（小道具）（効果なし）');
      if (g.items.includes('notes')) gear.push('薬師の覚え書き（ティオ：〈癒し〉+2）');
      if (g.items.includes('tome')) gear.push('古い魔導書（ネル：〈火球〉+1）');
      if (gear.length) h += `<p class="gear">持ち物：${gear.join('、')}</p>`;
      body.innerHTML = h;
    } else {
      if (!g || !g.log.length) { body.innerHTML = '<p class="empty">まだ会話がない。</p>'; return; }
      body.innerHTML = g.log.map((l) => `<p class="logline">${l.n ? `<b>${esc(l.n)}</b>　` : ''}${esc(l.t)}</p>`).join('');
      body.scrollTop = body.scrollHeight;
    }
  }
  document.querySelectorAll('#journal .tabs button').forEach((b) => { b.onclick = () => { jtab = b.dataset.tab; renderJournal(); if (jtab === 'log') $('jbody').scrollTop = 1e6; }; });

  // ─── 戦闘画面 ──────────────────────
  const BG = { rat: 'forest', boar: 'field', dogs: 'field', turtle: 'swamp', spider: 'cellar', soldier: 'pass' };
  const OWNER = { roy: 'ロイ', nel: 'ネル', tio: 'ティオ', all: '全員' };
  let bt = null; // { bs, id, resolve, reject, locked, tipShown }
  const ecv = $('ecv'), ectx = ecv.getContext('2d');

  function doBattle(id, opt) {
    return new Promise((resolve, reject) => {
      if (opt.checkpoint) save();
      bt = { id, opt, resolve, reject, retries: 0, tips: {} };
      S.play(id === 'soldier' ? 'boss' : 'battle');
      const bel = $('battle');
      bel.className = BG[id] || '';
      bel.hidden = false;
      startBattle();
    });
  }
  function startBattle() {
    bt.bs = B.create(bt.id, { up: ups() });
    bt.locked = false;
    bt.swing = 0;
    $('bresult').hidden = true;
    $('blog').innerHTML = '';
    ecv.style.transition = ''; ecv.style.opacity = 1;
    blog(`${bt.bs.enemy.name}が現れた！`);
    renderBattle();
  }
  function blog(text) {
    const el = $('blog');
    const d = document.createElement('div');
    d.textContent = text;
    el.appendChild(d);
    while (el.children.length > 2) el.removeChild(el.firstChild);
  }
  function memberName(id) { return B.MEMBERS.find((m) => m.id === id).name; }

  function renderBattle() {
    const bs = bt.bs, e = bs.enemy;
    $('eName').textContent = e.name;
    $('eHp').style.width = (e.hp / e.max * 100) + '%';
    $('eHpTxt').textContent = `${e.hp} / ${e.max}`;
    // 予兆
    const a = bs.intent, it = $('intent');
    it.className = '';
    if (bs.over) it.innerHTML = '';
    else if (a.stun) { it.className = 'stun'; it.innerHTML = `💫 ${a.label}（あと${a.left}ターン）<span class="note">いまが好機！ 攻撃が2倍通る</span>`; }
    else if (a.windup) { it.className = 'danger'; it.innerHTML = `⚠ ${a.label}<span class="note">${a.note || ''}</span>`; }
    else if (a.guard) { it.innerHTML = `🛡 ${a.label}<span class="note">${a.note || ''}</span>`; }
    else {
      if (a.heavy) it.className = 'danger';
      const tgt = a.who === 'all' ? '全員に' : `${memberName(a.who)}を狙っている`;
      it.innerHTML = `⚔ ${a.label} <span class="num">${a.dmg}</span><span class="tgt">${tgt}</span>`;
    }
    // 仲間
    $('party').innerHTML = bs.party.map((p) => {
      const r = p.hp / p.max;
      const cls = p.hp <= 0 ? 'down' : r < 0.3 ? 'crit' : r < 0.6 ? 'low' : '';
      return `<div class="mem ${p.id} ${cls}" data-id="${p.id}"><div class="nm">${p.name}<small>${p.job}</small></div><div class="hpbar"><i style="width:${r * 100}%"></i></div><div class="hpn">HP ${p.hp} / ${p.max}</div></div>`;
    }).join('');
    // 手札
    const hand = $('hand');
    hand.classList.toggle('locked', !!bt.locked || !!bs.over);
    hand.innerHTML = '';
    bs.hand.forEach((c, i) => {
      const card = B.CARDS[c];
      const b = document.createElement('button');
      b.className = `card ${card.owner} ${card.type} keyhint`;
      b.dataset.key = i + 1;
      let val = '';
      if (card.type === 'atk') val = `⚔ ${B.cardDamage(bs, c)}`;
      else if (c === 'guard') val = '被害½';
      else if (c === 'feint') val = e.stagger > 0 ? (e.extended ? '効果なし' : '足止め +2') : (bs.def.feintBreaks ? '溜めを崩す' : '少し弱める');
      else if (c === 'heal') val = `+${card.amt + bs.up.heal}`;
      else if (c === 'pray') val = `全員 +${card.amt}`;
      b.innerHTML = `<span class="own">${OWNER[card.owner]}</span><span class="cn">${card.name}</span><span class="cv">${val}</span><span class="ct">${card.text}</span>`;
      b.onclick = () => clickCard(i);
      hand.appendChild(b);
    });
    renderTip();
  }

  function renderTip() {
    const bs = bt.bs, a = bs.intent, tip = $('tip');
    let t = '';
    if (bt.id === 'rat') {
      if (bs.turn === 1) t = 'カードを1枚選ぶと、仲間がその行動をとります。敵の吹き出しは「次の行動」です。';
      else if (a.windup || a.heavy) t = '大技の構え。〈守る〉で被害を減らすか、〈牽制〉で崩しましょう。';
    } else if (bt.id === 'boar') {
      if (a.windup || a.heavy) t = '突進を〈守る〉で受け流せば、イノシシは柵に激突して隙だらけになります。';
      else if (a.stun) t = '目を回している間は、攻撃が2倍通ります。';
    } else if (bt.id === 'turtle') {
      if (a.guard) t = '甲羅の上からは攻撃が通りにくい。魔法か、回復や守りに使いましょう。';
    }
    tip.textContent = t;
    tip.hidden = !t || !!bs.over;
  }

  function popEnemy(text, cls) {
    const d = document.createElement('div');
    d.className = 'pop ' + (cls || '');
    d.textContent = text;
    $('fx').appendChild(d);
    setTimeout(() => d.remove(), 850);
  }
  function memEl(id) { return $('party').querySelector(`.mem[data-id="${id}"]`); }
  function updMember(id) {
    const p = B.member(bt.bs, id), el = memEl(id);
    if (!el) return;
    const r = p.hp / p.max;
    el.classList.toggle('down', p.hp <= 0);
    el.classList.toggle('crit', p.hp > 0 && r < 0.3);
    el.classList.toggle('low', r >= 0.3 && r < 0.6);
    el.querySelector('.hpbar i').style.width = r * 100 + '%';
    el.querySelector('.hpn').textContent = `HP ${p.hp} / ${p.max}`;
  }
  function memPop(id, text, cls) {
    const el = memEl(id);
    if (!el) return;
    const d = document.createElement('div');
    d.className = 'mpop ' + cls;
    d.textContent = text;
    el.appendChild(d);
    setTimeout(() => d.remove(), 850);
  }

  async function clickCard(i) {
    if (!bt || bt.locked || bt.bs.over || $('battle').hidden) return;
    const bs = bt.bs;
    if (!bs.hand[i]) return;
    bt.locked = true;
    $('hand').classList.add('locked');
    const cardEl = $('hand').children[i];
    if (cardEl) cardEl.classList.add('used');
    $('tip').hidden = true;
    const events = B.play(bs, i);
    await animate(events);
    if (bs.over === 'win') return battleWon();
    if (bs.over === 'lose') return battleLost();
    bt.locked = false;
    renderBattle();
  }

  async function animate(events) {
    const bs = bt.bs;
    const be = document.querySelector('.b-enemy');
    for (const ev of events) {
      if (ev.t === 'card') { S.sfx('card'); await sleep(150); }
      else if (ev.t === 'log') { blog(ev.text); await sleep(240); }
      else if (ev.t === 'ehit') {
        if (ev.crash) { S.sfx('bighit'); be.classList.add('shake'); await sleep(300); be.classList.remove('shake'); continue; }
        S.sfx(ev.n <= 2 ? 'tink' : ev.big ? 'bighit' : 'hit');
        be.classList.add('shake', 'flash');
        popEnemy(ev.n, ev.big ? 'big' : ev.n <= 2 ? 'small' : '');
        $('eHp').style.width = (bs.enemy.hp / bs.enemy.max * 100) + '%';
        $('eHpTxt').textContent = `${bs.enemy.hp} / ${bs.enemy.max}`;
        await sleep(90); be.classList.remove('flash');
        await sleep(280); be.classList.remove('shake');
      } else if (ev.t === 'phit') {
        bt.swing = performance.now();
        S.sfx('hurt');
        const el = memEl(ev.who);
        if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 300); }
        memPop(ev.who, '-' + ev.n, 'dmg');
        updMember(ev.who);
        await sleep(260);
      } else if (ev.t === 'heal') {
        S.sfx('heal');
        const el = memEl(ev.who);
        if (el) { el.classList.add('healed'); setTimeout(() => el.classList.remove('healed'), 400); }
        memPop(ev.who, '+' + ev.n, 'heal');
        updMember(ev.who);
        await sleep(200);
      } else if (ev.t === 'down') { S.sfx('down'); blog(ev.text); await sleep(520); }
      else if (ev.t === 'rock') {
        S.sfx('rock');
        $('battle').classList.add('quake');
        const fx = $('fx');
        for (let k = 0; k < 9; k++) {
          const r = document.createElement('div');
          r.className = 'rockpiece';
          r.style.left = (30 + Math.random() * 40) + '%';
          r.style.animationDelay = (k * 0.07) + 's';
          const sz = 24 + Math.random() * 26;
          r.style.width = sz + 'px'; r.style.height = sz * 0.85 + 'px';
          fx.appendChild(r);
          setTimeout(() => r.remove(), 1600);
        }
        await sleep(1100);
        $('battle').classList.remove('quake');
      } else if (ev.t === 'win') {
        if (bt.id === 'soldier') {
          S.stop();
          ecv.style.transition = 'opacity 1.6s'; ecv.style.opacity = 0;
          blog(`${bs.enemy.name}が、崩れるように倒れた。`);
          await sleep(1900);
        } else {
          S.sfx('win');
          ecv.style.transition = 'opacity .5s'; ecv.style.opacity = 0;
          blog(`${bs.enemy.name}を倒した！`);
          await sleep(900);
        }
      } else if (ev.t === 'lose') { await sleep(600); }
    }
  }

  function battleWon() {
    const bs = bt.bs;
    g.stats[bt.id] = { turns: bs.stats.turns, cards: bs.stats.cards, fell: bs.stats.fell, retries: bt.retries };
    $('battle').hidden = true;
    $('fx').innerHTML = '';
    const r = bt.resolve;
    const id = bt.id;
    bt = null;
    if (id !== 'soldier') S.play(mapDef.bgm);
    r();
  }
  function battleLost() {
    bt.retries++;
    S.stop();
    $('bresultText').textContent = '全滅してしまった……';
    let hint = '敵の吹き出しをよく見て、大技の前は〈守る〉や〈牽制〉で備えよう。';
    if (bt.id === 'soldier') {
      hint = bt.retries === 1
        ? '大技の前には〈守る〉を。倒れた仲間のカードは使えなくなる。回復は早めに。'
        : '敵が身動きできない間は、攻撃が2倍通る。〈連携〉や〈強打〉はそのときのために。〈牽制〉なら、その時間を延ばせる。';
    }
    $('bresultHint').textContent = hint;
    $('bresult').hidden = false;
  }
  $('btnRetry').onclick = () => {
    S.sfx('click');
    S.play(bt.id === 'soldier' ? 'boss' : 'battle');
    startBattle();
  };
  $('btnToTitle').onclick = () => {
    S.sfx('click');
    const rej = bt && bt.reject;
    $('battle').hidden = true;
    bt = null;
    showTitle();
    if (rej) rej('abort');
  };

  // ─── エンディング ─────────────────────
  async function ending(line) {
    await say(line, true);
    // 最後の台詞のあとは、何も続けない
    S.stop();
    $('fade').classList.add('instant', 'on');
    hideDialog();
    g.flags.ended = true;
    clearSave();
    try { localStorage.setItem('yuusha-wo-sagashite-cleared', '1'); } catch (e) { /* noop */ }
    await sleep(5500);
    showTitle();
    await sleep(60);
    $('fade').classList.remove('instant');
    $('fade').classList.remove('on');
    throw 'abort';
  }

  // ─── タイトル ──────────────────────
  function showTitle() {
    S.stop();
    hideDialog();
    ['battle', 'travel', 'journal', 'menu'].forEach((k) => { $(k).hidden = true; });
    $('btnCont').hidden = !loadSave();
    $('title').hidden = false;
    mapDef = null;
    busy = false;
  }
  function startNew() {
    S.init();
    S.sfx('click');
    clearSave();
    g = newState();
    $('title').hidden = true;
    enterMap('liden');
  }
  function startCont() {
    S.init();
    S.sfx('click');
    const s = loadSave();
    if (!s) return startNew();
    g = { ...newState(), ...s };
    $('title').hidden = true;
    enterMap(g.map, { x: s.x, y: s.y, dir: s.dir });
    for (const tr of mapDef.triggers || []) if (tr.when(g, P)) { run(tr.script(g)); break; }
  }
  $('btnNew').onclick = startNew;
  $('btnCont').onclick = startCont;
  $('btnLog').onclick = () => { S.sfx('click'); if (g) openJournal(); };
  $('btnJournalClose').onclick = () => { $('journal').hidden = true; };
  $('btnTravelClose').onclick = () => { $('travel').hidden = true; };
  $('btnMenu').onclick = () => { S.sfx('click'); $('menu').hidden = false; };
  $('btnMenuClose').onclick = () => { $('menu').hidden = true; };
  $('btnMenuTitle').onclick = () => { save(); showTitle(); };
  function syncSound() { $('btnSound').classList.toggle('off', S.muted); }
  $('btnSound').onclick = () => {
    S.init();
    S.setMuted(!S.muted);
    try { localStorage.setItem('yuusha-wo-sagashite-mute', S.muted ? '1' : '0'); } catch (e) { /* noop */ }
    syncSound();
  };
  try { if (localStorage.getItem('yuusha-wo-sagashite-mute') === '1') S.setMuted(true); } catch (e) { /* noop */ }
  syncSound();

  // ─── 描画 ────────────────────────
  function resize() {
    const hud = $('hud').offsetHeight || 46;
    const W = window.innerWidth - 12;
    let H = window.innerHeight - hud - 8;
    const portrait = window.innerHeight > window.innerWidth * 1.15;
    if (portrait) H -= 150; // 縦長画面では会話欄のぶん空けておく
    $('stage').style.paddingBottom = portrait ? '150px' : '0';
    const s = Math.max(0.3, Math.min(W / 512, H / 384));
    cv.style.width = Math.floor(512 * s) + 'px';
    cv.style.height = Math.floor(384 * s) + 'px';
  }
  window.addEventListener('resize', resize);

  const lerp = (a, b, t) => a + (b - a) * t;
  function drawField(now) {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.drawImage(bg, 0, 0, 512, 384);
    if (hover && !busy) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(hover.x * TS + 1, hover.y * TS + 1, TS - 2, TS - 2);
    }
    if (tapFx) {
      const k = (now - tapFx.t) / 350;
      if (k > 1) tapFx = null;
      else {
        ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(tapFx.x * TS + 16, tapFx.y * TS + 16, 6 + k * 10, 0, Math.PI * 2); ctx.stroke();
      }
    }
    const items = [];
    for (const n of npcs()) {
      const look = D.LOOKS[n.look];
      const dir = npcDir[n.id] || n.dir || 'down';
      items.push({ y: n.y, f: () => R.person(ctx, n.x * TS, n.y * TS - 5, look, dir, 0) });
    }
    // 一行（後ろの二人は先頭の足跡をたどる）
    const t = P.moving ? P.t : 0;
    const lx = P.moving ? lerp(P.fx, P.tx, t) : P.x, ly = P.moving ? lerp(P.fy, P.ty, t) : P.y;
    const followers = [
      { look: D.LOOKS.tio, from: P.hist[1], to: P.hist[0] },
      { look: D.LOOKS.nel, from: P.hist[0], to: { x: P.fx, y: P.fy } },
    ];
    followers.forEach((f) => {
      const fx = P.moving ? lerp(f.from.x, f.to.x, t) : f.from.x;
      const fy = P.moving ? lerp(f.from.y, f.to.y, t) : f.from.y;
      const dir = P.moving && (f.from.x !== f.to.x || f.from.y !== f.to.y) ? faceTo(f.from.x, f.from.y, f.to.x, f.to.y) : (f.from.dir || P.dir);
      items.push({ y: fy - 0.01, f: () => R.person(ctx, fx * TS, fy * TS - 5, f.look, dir, P.moving ? P.frame ^ 1 : 0) });
    });
    items.push({ y: ly, f: () => R.person(ctx, lx * TS, ly * TS - 5, D.LOOKS.roy, P.dir, P.moving ? P.frame : 0, { weapon: false }) });
    items.sort((a, b) => a.y - b.y).forEach((it) => it.f());
    // 目印
    const bounce = Math.sin(now / 180) * 2;
    for (const n of npcs()) {
      if (n.important && n.important(g)) bubble(n.x * TS + 16, n.y * TS - 14 + bounce);
    }
    for (const p of points()) {
      const cx = (p.x + (p.w || 1) / 2) * TS, cy = p.y * TS + 4;
      if (p.important && p.important(g)) bubble(cx, cy - 8 + bounce);
      else if (!g.seen[p.id]) sparkle(cx + 6, cy + 2, now);
    }
  }
  function bubble(x, y) {
    ctx.fillStyle = '#fff6c0'; ctx.strokeStyle = '#8a5a1a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c0302a'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', x, y + 0.5);
  }
  function sparkle(x, y, now) {
    const a = (Math.sin(now / 260 + x) + 1) / 2;
    ctx.fillStyle = `rgba(255,255,220,${0.35 + a * 0.6})`;
    const s = 2 + a * 2.5;
    ctx.beginPath(); ctx.moveTo(x, y - s * 2); ctx.lineTo(x + s * 0.6, y); ctx.lineTo(x, y + s * 2); ctx.lineTo(x - s * 0.6, y); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - s * 2, y); ctx.lineTo(x, y + s * 0.6); ctx.lineTo(x + s * 2, y); ctx.lineTo(x, y - s * 0.6); ctx.closePath(); ctx.fill();
  }

  const tcv = $('tcv'), tctx = tcv.getContext('2d');
  function drawTitle(now) {
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.clearRect(0, 0, 360, 120);
    tctx.fillStyle = '#dcc58f'; tctx.fillRect(0, 84, 360, 22);
    tctx.setTransform(2, 0, 0, 2, 0, 0);
    const fr = Math.floor(now / 260) % 2;
    [['nel', 46], ['tio', 66], ['roy', 90]].forEach(([k, x], i) => R.person(tctx, x, 14, D.LOOKS[k], 'right', (fr + i) % 2));
  }

  function drawBattle(now) {
    if (!bt || !bt.bs) return;
    const st = { stagger: bt.bs.enemy.stagger, rocks: bt.bs.enemy.rocks > 0, swing: now - (bt.swing || 0) < 250 };
    R.enemy(ectx, bt.bs.def.art, ecv.width, ecv.height, now / 1000, st);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(50, now - last);
    last = now;
    update(dt);
    if (!$('title').hidden) drawTitle(now);
    else if (mapDef && bg) drawField(now);
    if (!$('battle').hidden) drawBattle(now);
    requestAnimationFrame(frame);
  }

  // 検証用の窓口
  window.__game = {
    get state() { return g; }, get P() { return P; }, get battle() { return bt; }, get busy() { return busy; },
    warp(id, flags) { if (!g) g = newState(); Object.assign(g.flags, flags || {}); $('title').hidden = true; enterMap(id); },
    flags(f) { Object.assign(g.flags, f); updateHud(); },
    run, advance, clickCard, interact: (id) => { const n = npcs().find((v) => v.id === id); if (n) interact({ kind: 'npc', o: n }); else { const p = points().find((v) => v.id === id); if (p) interact({ kind: 'point', o: p }); } },
    enterMap, openTravel, travel,
    tick(ms) { for (let t = 0; t < ms; t += 16) update(16); },
    walkTo(x, y) { const p = bfs(P.x, P.y, (a, b) => a === x && b === y); if (p) P.path = p; return !!p; },
    // 現在のマップで、開始位置から話せない／調べられないものを列挙する
    reach() {
      const st = mapDef.start, out = [];
      const ents = npcs().map((o) => ({ kind: 'npc', o })).concat(points().map((o) => ({ kind: 'point', o })));
      for (const e of ents) if (!bfs(st.x, st.y, (x, y) => adjacentTo(e, x, y))) out.push(e.o.id);
      for (const e of mapDef.exits || []) if (!bfs(st.x, st.y, (x, y) => x === e.x && y === e.y)) out.push('exit' + e.x + ',' + e.y);
      return out;
    },
  };

  resize();
  showTitle();
  requestAnimationFrame(frame);
})();
