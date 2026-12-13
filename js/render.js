// 地形・人物・敵の描画（すべてコードで描く。外部画像なし）
(function () {
  'use strict';
  const TS = 32;
  const SKIN = '#f2c9a0';

  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }

  function grass(c, px, py, x, y, base) {
    rect(c, px, py, TS, TS, base || '#8fd06c');
    for (let i = 0; i < 3; i++) {
      const hx = hash(x, y, i), hy = hash(x, y, i + 9);
      if (hash(x, y, i + 20) < 0.6) rect(c, px + 3 + hx * 24, py + 4 + hy * 22, 2, 4, 'rgba(40,100,30,0.22)');
    }
  }

  function tile(c, ch, x, y, map) {
    const px = x * TS, py = y * TS;
    const g = map.grass;
    switch (ch) {
      case ',': {
        grass(c, px, py, x, y, g);
        const cols = ['#ffd84a', '#ff8aa8', '#ffffff', '#a8b8ff'];
        for (let i = 0; i < 4; i++) circ(c, px + 5 + hash(x, y, i) * 22, py + 5 + hash(x, y, i + 5) * 22, 2.2, cols[(i + x) % 4]);
        break;
      }
      case 'P': {
        rect(c, px, py, TS, TS, '#dcc58f');
        for (let i = 0; i < 3; i++) circ(c, px + 4 + hash(x, y, i) * 24, py + 4 + hash(x, y, i + 3) * 24, 1.5, '#c4aa76');
        break;
      }
      case 'S': {
        rect(c, px, py, TS, TS, '#c8b99e');
        for (let i = 0; i < 5; i++) circ(c, px + 3 + hash(x, y, i) * 26, py + 3 + hash(x, y, i + 3) * 26, 1.4, '#a8987c');
        break;
      }
      case 'W': case 'B': {
        rect(c, px, py, TS, TS, '#5fb3e6');
        c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.5;
        for (let i = 0; i < 2; i++) {
          const wy = py + 8 + i * 14 + hash(x, y, i) * 4, wx = px + 4 + hash(x, y, i + 2) * 12;
          c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 4, wy - 3, wx + 8, wy); c.stroke();
        }
        if (ch === 'B') {
          rect(c, px, py, TS, TS, '#b88c55');
          for (let i = 0; i < 4; i++) rect(c, px, py + i * 8 + 7, TS, 1, '#8a6438');
          rect(c, px, py, 2, TS, '#7a5430'); rect(c, px + 30, py, 2, TS, '#7a5430');
        }
        break;
      }
      case 'T': {
        grass(c, px, py, x, y, g);
        rect(c, px + 13, py + 18, 6, 10, '#7a5432');
        circ(c, px + 16, py + 13, 12, '#3f8f4a');
        circ(c, px + 12, py + 10, 6, '#55a85c');
        circ(c, px + 20, py + 15, 4, '#357a3e');
        break;
      }
      case 'R': {
        grass(c, px, py, x, y, g);
        ell(c, px + 16, py + 20, 12, 9, '#8d8d8d');
        ell(c, px + 13, py + 17, 6, 4, '#ababab');
        break;
      }
      case 'F': {
        grass(c, px, py, x, y, g);
        rect(c, px + 13, py + 4, 6, 26, '#8a6036');
        rect(c, px + 14, py + 4, 2, 24, '#a87a48');
        break;
      }
      case 'D': {
        rect(c, px, py, TS, TS, '#a8794a');
        for (let i = 0; i < 4; i++) rect(c, px, py + 4 + i * 8, TS, 3, '#8e6238');
        if (hash(x, y, 1) < 0.5) circ(c, px + 8 + hash(x, y, 2) * 16, py + 10, 2.5, '#6aa848');
        break;
      }
      case 'C': {
        rect(c, px, py, TS, TS, '#8e7e6c');
        for (let i = 0; i < 3; i++) rect(c, px + hash(x, y, i) * 10, py + 6 + i * 10, 18 + hash(x, y, i + 4) * 14, 2, '#6e604f');
        rect(c, px + 4 + hash(x, y, 7) * 16, py + 2, 8, 3, '#a8988a');
        break;
      }
      case 'M': {
        rect(c, px, py, TS, TS, '#5e7d4b');
        ell(c, px + 10 + hash(x, y, 1) * 10, py + 12 + hash(x, y, 2) * 8, 9, 5, '#3f5a36');
        for (let i = 0; i < 2; i++) rect(c, px + 6 + hash(x, y, i + 3) * 20, py + 6, 2, 10, '#7a9a4a');
        break;
      }
      default: grass(c, px, py, x, y, g);
    }
  }

  function house(c, h) {
    const px = h.x * TS, py = h.y * TS, w = h.w * TS, hh = h.h * TS;
    const roofH = Math.round(hh * 0.5);
    const wallC = h.old ? '#bfb39a' : '#f1e5c8';
    rect(c, px + 2, py + roofH - 2, w - 4, hh - roofH + 2, wallC);
    rect(c, px + 2, py + hh - 3, w - 4, 3, 'rgba(0,0,0,0.15)');
    // 屋根
    c.fillStyle = h.roof;
    c.beginPath();
    c.moveTo(px - 2, py + roofH + 2); c.lineTo(px + 6, py + 2); c.lineTo(px + w - 6, py + 2); c.lineTo(px + w + 2, py + roofH + 2);
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = 1; i < 4; i++) c.fillRect(px + 2, py + 2 + i * roofH / 4, w - 4, 1.5);
    // 扉と窓
    const dx = px + w / 2 - 6;
    rect(c, dx, py + hh - 16, 12, 16, h.old ? '#5a4a3a' : '#7a4f2c');
    circ(c, dx + 9, py + hh - 8, 1.2, '#e8c860');
    if (h.w >= 3) {
      rect(c, px + 8, py + roofH + 6, 10, 8, '#7ab0d8'); rect(c, px + 12, py + roofH + 6, 1.5, 8, '#efe');
      rect(c, px + w - 18, py + roofH + 6, 10, 8, '#7ab0d8'); rect(c, px + w - 14, py + roofH + 6, 1.5, 8, '#efe');
    }
    if (h.church) {
      rect(c, px + w / 2 - 6, py - 16, 12, 20, '#e8e0cc');
      rect(c, px + w / 2 - 1, py - 26, 2, 12, '#c9a640');
      rect(c, px + w / 2 - 5, py - 22, 10, 2, '#c9a640');
    }
    if (h.sign) {
      rect(c, px + w - 14, py + roofH + 18, 12, 12, '#f6e6b0');
      c.strokeStyle = '#7a5a2a'; c.lineWidth = 1; c.strokeRect(px + w - 14, py + roofH + 18, 12, 12);
      c.fillStyle = '#5a3a1a'; c.font = 'bold 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(h.sign, px + w - 8, py + roofH + 24.5);
    }
  }

  function deco(c, d) {
    const px = d.x * TS, py = d.y * TS;
    switch (d.type) {
      case 'statue':
        rect(c, px + 10, py + 38, 44, 22, '#a7a29a'); rect(c, px + 10, py + 38, 44, 3, '#c9c4bb');
        rect(c, px + 24, py + 16, 16, 24, '#7d6a48');
        circ(c, px + 32, py + 12, 7, '#7d6a48'); rect(c, px + 25, py + 10, 14, 3, '#5d4e34');
        rect(c, px + 38, py - 8, 3, 26, '#9a8a6a'); rect(c, px + 35, py + 14, 9, 3, '#5d4e34');
        break;
      case 'board':
        rect(c, px + 6, py + 20, 3, 12, '#7a5432'); rect(c, px + 23, py + 20, 3, 12, '#7a5432');
        rect(c, px + 3, py + 6, 26, 16, '#a87a48');
        rect(c, px + 6, py + 8, 8, 10, '#f4efe0'); rect(c, px + 17, py + 9, 9, 8, '#f4efe0');
        break;
      case 'barrel':
        ell(c, px + 16, py + 28, 10, 3, 'rgba(0,0,0,0.15)');
        rect(c, px + 8, py + 10, 16, 18, '#9a6a3a'); rect(c, px + 8, py + 13, 16, 2, '#5a4030'); rect(c, px + 8, py + 23, 16, 2, '#5a4030');
        ell(c, px + 16, py + 10, 8, 3, '#b8844c');
        break;
      case 'horn':
        rect(c, px + 6, py + 14, 20, 16, '#a7a29a'); rect(c, px + 6, py + 14, 20, 2, '#c9c4bb');
        c.fillStyle = '#2a2420'; c.beginPath(); c.moveTo(px + 9, py + 14); c.quadraticCurveTo(px + 6, py - 4, px + 22, py - 6); c.quadraticCurveTo(px + 14, py + 2, px + 18, py + 14); c.fill();
        circ(c, px + 13, py + 11, 1.5, '#888');
        break;
      case 'table':
        rect(c, px + 4, py + 14, 24, 4, '#a87a48'); rect(c, px + 6, py + 18, 3, 10, '#7a5432'); rect(c, px + 23, py + 18, 3, 10, '#7a5432');
        rect(c, px + 10, py + 9, 12, 6, '#7a3a2a'); rect(c, px + 11, py + 10, 10, 3, '#f4efe0');
        break;
      case 'pit':
        ell(c, px + 16, py + 18, 14, 10, '#5a4a30'); ell(c, px + 16, py + 19, 10, 6, '#3a2e20');
        for (let i = 0; i < 4; i++) rect(c, px + 9 + i * 4, py + 13 + (i % 2) * 3, 2, 8, '#8a7050');
        break;
      case 'logs':
        for (let i = 0; i < 3; i++) { rect(c, px + 2, py + 12 + i * 6, 28, 6, '#8a6036'); circ(c, px + 30, py + 15 + i * 6, 3, '#c89a68'); }
        break;
      case 'stone':
        rect(c, px + 8, py + 4, 16, 26, '#9a968e'); rect(c, px + 8, py + 4, 16, 3, '#bcb8b0');
        for (let i = 0; i < 3; i++) rect(c, px + 11, py + 11 + i * 5, 10, 1.5, '#6a665e');
        circ(c, px + 12, py + 29, 3, '#6aa848'); circ(c, px + 16, py + 30, 2.5, '#5a98d8');
        break;
      case 'boat':
        c.fillStyle = '#8a5a30'; c.beginPath(); c.moveTo(px + 2, py + 14); c.lineTo(px + 30, py + 14); c.lineTo(px + 25, py + 24); c.lineTo(px + 7, py + 24); c.fill();
        rect(c, px + 15, py + 2, 2, 14, '#6a4a2a');
        break;
      case 'mill':
        circ(c, px + 16, py + 18, 11, '#8a8a8a'); circ(c, px + 16, py + 18, 7, '#3a5a7a'); rect(c, px + 4, py + 6, 24, 3, '#7a5432');
        rect(c, px + 7, py + 6, 2, 10, '#7a5432'); rect(c, px + 23, py + 6, 2, 10, '#7a5432');
        break;
      case 'spears':
        c.strokeStyle = '#7a5432'; c.lineWidth = 2;
        [[4, 26, 24, 10], [8, 8, 26, 24], [2, 18, 18, 22]].forEach(([a, b, e, f]) => { c.beginPath(); c.moveTo(px + a, py + b); c.lineTo(px + e, py + f); c.stroke(); });
        rect(c, px + 23, py + 8, 4, 4, '#aaa');
        break;
      case 'cart':
        rect(c, px + 2, py + 10, 26, 12, '#8a6036'); circ(c, px + 8, py + 25, 5, '#5a4030'); circ(c, px + 8, py + 25, 2, '#a88'); rect(c, px + 20, py + 18, 10, 3, '#6a4a2a');
        break;
      case 'flowerbed': {
        rect(c, px + 2, py + 2, d.w * TS - 4, d.h * TS - 4, '#a8794a');
        rect(c, px + 2, py + 2, d.w * TS - 4, 3, '#c8996a');
        const cols = ['#ff6a8a', '#ffd84a', '#ffffff', '#ff9a4a', '#c88aff'];
        for (let i = 0; i < 36; i++) {
          const fx = px + 8 + hash(d.x, i, 1) * (d.w * TS - 16), fy = py + 8 + hash(d.y, i, 2) * (d.h * TS - 16);
          rect(c, fx, fy + 2, 1.5, 4, '#4a9a3a'); circ(c, fx + 0.5, fy, 3, cols[i % 5]);
        }
        break;
      }
      case 'banner':
        rect(c, px + 4, py + 4, 2, 26, '#7a5432'); rect(c, px + 26, py + 4, 2, 26, '#7a5432');
        rect(c, px + 2, py + 6, 28, 12, '#fff4d8'); c.strokeStyle = '#d05a3a'; c.lineWidth = 1; c.strokeRect(px + 2.5, py + 6.5, 27, 11);
        c.fillStyle = '#d05a3a'; c.font = 'bold 8px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('歓迎', px + 16, py + 12.5);
        break;
      case 'stage': {
        const w = d.w * TS, h = d.h * TS;
        rect(c, px, py + 10, w, h - 10, '#8a5a30'); rect(c, px, py + 10, w, 4, '#b07a44');
        for (let i = 0; i < 6; i++) rect(c, px, py + 18 + i * 7, w, 1, '#6a4422');
        rect(c, px - 2, py - 22, 6, h + 22, '#6a4422'); rect(c, px + w - 4, py - 22, 6, h + 22, '#6a4422');
        rect(c, px - 2, py - 26, w + 4, 8, '#c0392b');
        c.fillStyle = '#c0392b';
        for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(px + 16 + i * (w - 32) / 5, py - 18, 7, 0, Math.PI); c.fill(); }
        break;
      }
      case 'hatch':
        rect(c, px + 4, py + 6, 24, 22, '#6a4a2a'); c.strokeStyle = '#3a2a18'; c.lineWidth = 2; c.strokeRect(px + 4, py + 6, 24, 22);
        rect(c, px + 4, py + 15, 24, 2, '#3a2a18'); circ(c, px + 22, py + 22, 2, '#b8a070');
        break;
      case 'portraits':
        rect(c, px + 14, py + 18, 3, 12, '#6a4a2a');
        [[2, 2, '#c8a060'], [17, 0, '#a07a50'], [9, 12, '#b89060']].forEach(([ox, oy, col]) => {
          rect(c, px + ox, py + oy, 13, 13, col); rect(c, px + ox + 2, py + oy + 2, 9, 9, '#e8d8b8');
          circ(c, px + ox + 6.5, py + oy + 6, 2.6, '#c89a78');
        });
        break;
      case 'flowers': {
        const cols = ['#ff6a8a', '#ffd84a', '#ffffff'];
        for (let i = 0; i < 7; i++) circ(c, px + 5 + hash(d.x, d.y, i) * 22, py + 6 + hash(d.x, d.y, i + 7) * 20, 2.5, cols[i % 3]);
        break;
      }
    }
  }

  // 背景（地形・家・飾り）をオフスクリーンに描く
  function buildMap(map, scale) {
    const cv = document.createElement('canvas');
    cv.width = 16 * TS * scale; cv.height = 12 * TS * scale;
    const c = cv.getContext('2d');
    c.scale(scale, scale);
    map.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) tile(c, row[x], x, y, map); });
    // 出口の目印
    (map.exits || []).forEach((e) => {
      if (map.noExit) return;
      const px = e.x * TS, py = e.y * TS;
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      if (e.y === 11) { c.moveTo(px + 16, py + 28); c.lineTo(px + 8, py + 18); c.lineTo(px + 24, py + 18); }
      else if (e.x === 0) { c.moveTo(px + 4, py + 16); c.lineTo(px + 14, py + 8); c.lineTo(px + 14, py + 24); }
      c.fill();
    });
    (map.houses || []).forEach((h) => house(c, h));
    (map.deco || []).forEach((d) => deco(c, d));
    return cv;
  }

  // 人物：幅32の枠に描く。dir: down/up/left/right、frame: 0/1
  function person(c, px, py, look, dir, frame, opts) {
    opts = opts || {};
    c.save();
    if (look.small) { c.translate(px + 16, py + 32); c.scale(0.8, 0.8); c.translate(-px - 16, -py - 32); }
    const bob = frame ? -1 : 0;
    ell(c, px + 16, py + 29, 9, 3, 'rgba(0,0,0,0.2)');
    // 脚
    const lo = frame ? 2 : 0;
    rect(c, px + 10, py + 22 - lo / 2, 5, 7 + (frame ? -1 : 0), look.legs);
    rect(c, px + 17, py + 22 + lo / 2 - 1, 5, 7 + (frame ? 1 : 0), look.legs);
    // マント（背後）
    if (look.cape && dir !== 'down') rect(c, px + 8, py + 14 + bob, 16, 12, look.cape);
    // 胴
    rect(c, px + 8, py + 14 + bob, 16, 11, look.body);
    if (look.trim) rect(c, px + 15, py + 14 + bob, 2, 11, look.trim);
    if (look.cape && dir === 'down') { rect(c, px + 8, py + 14 + bob, 3, 10, look.cape); rect(c, px + 21, py + 14 + bob, 3, 10, look.cape); }
    // 腕
    const ao = frame ? 1 : -1;
    rect(c, px + 5, py + 15 + bob + ao, 3, 8, look.body);
    rect(c, px + 24, py + 15 + bob - ao, 3, 8, look.body);
    circ(c, px + 6.5, py + 23 + bob + ao, 1.8, SKIN);
    circ(c, px + 25.5, py + 23 + bob - ao, 1.8, SKIN);
    if (opts.weapon) rect(c, px + 26, py + 8 + bob, 2, 16, '#c8ccd0');
    // 頭
    const hy = py + 8 + bob;
    circ(c, px + 16, hy, 7.5, SKIN);
    c.fillStyle = look.hair;
    if (look.hat !== 'helm') {
      c.beginPath(); c.arc(px + 16, hy - 1, 8, Math.PI, 0); c.fill();
      if (dir === 'up') circ(c, px + 16, hy, 7.6, look.hair);
      if (dir === 'left') rect(c, px + 18, hy - 2, 6, 8, look.hair);
      if (dir === 'right') rect(c, px + 8, hy - 2, 6, 8, look.hair);
      if (dir === 'down') { rect(c, px + 8, hy - 2, 2.5, 6, look.hair); rect(c, px + 21.5, hy - 2, 2.5, 6, look.hair); }
    }
    // 目
    const eye = look.old ? '#5a4a3a' : '#2a2020';
    if (look.hat !== 'helm') {
      if (dir === 'down') { rect(c, px + 12.5, hy + 1, 2, 2.5, eye); rect(c, px + 17.5, hy + 1, 2, 2.5, eye); }
      if (dir === 'left') rect(c, px + 10.5, hy + 1, 2, 2.5, eye);
      if (dir === 'right') rect(c, px + 19.5, hy + 1, 2, 2.5, eye);
    }
    // 帽子
    if (look.hat === 'witch') {
      c.fillStyle = look.hatc;
      c.beginPath(); c.moveTo(px + 5, hy - 4); c.lineTo(px + 27, hy - 4); c.lineTo(px + 19, hy - 19); c.closePath(); c.fill();
      rect(c, px + 4, hy - 5, 24, 2.5, look.hatc);
    } else if (look.hat === 'cap') {
      ell(c, px + 16, hy - 5, 9, 4, look.hatc);
    } else if (look.hat === 'hood') {
      c.fillStyle = look.hatc; c.beginPath(); c.arc(px + 16, hy - 1, 9, Math.PI * 0.95, Math.PI * 0.05); c.fill();
    } else if (look.hat === 'helm') {
      c.fillStyle = look.hatc; c.beginPath(); c.arc(px + 16, hy, 8.5, Math.PI, 0); c.fill();
      rect(c, px + 7.5, hy, 17, 6, look.hatc);
      rect(c, px + 9, hy + 2, 14, 1.5, '#2e2c28');
    }
    c.restore();
  }

  // ─── 戦闘中の敵 ─────────────────────
  function enemy(c, art, w, h, t, state) {
    c.clearRect(0, 0, w, h);
    const cx = w / 2, by = h * 0.86;
    const stun = state && state.stagger > 0;
    ell(c, cx, by, w * 0.28, 10, 'rgba(0,0,0,0.25)');
    c.save();
    const breath = Math.sin(t * 2.4) * 2;
    if (art === 'rat') {
      c.translate(0, breath * 0.5);
      ell(c, cx, by - 28, 46, 30, '#8a8078'); ell(c, cx + 34, by - 40, 22, 20, '#9a9088');
      circ(c, cx + 40, by - 62, 9, '#b09a90'); circ(c, cx + 22, by - 60, 8, '#b09a90');
      circ(c, cx + 46, by - 42, 3, '#1a1a1a'); circ(c, cx + 56, by - 34, 3, '#e08a8a');
      c.strokeStyle = '#c09a8a'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - 44, by - 24); c.quadraticCurveTo(cx - 80, by - 40, cx - 70, by - 70); c.stroke();
    } else if (art === 'boar') {
      c.translate(0, breath * 0.4);
      ell(c, cx - 6, by - 40, 70, 40, '#6a4a32'); ell(c, cx + 52, by - 40, 32, 28, '#7a5638');
      ell(c, cx + 78, by - 34, 10, 9, '#b08a70');
      c.fillStyle = '#f4ecd8'; c.beginPath(); c.moveTo(cx + 66, by - 26); c.quadraticCurveTo(cx + 86, by - 30, cx + 82, by - 52); c.lineTo(cx + 76, by - 30); c.fill();
      circ(c, cx + 58, by - 52, 4, '#1a1a1a');
      for (let i = 0; i < 4; i++) rect(c, cx - 50 + i * 30, by - 10, 10, 12, '#4a3222');
      for (let i = 0; i < 6; i++) rect(c, cx - 40 + i * 14, by - 82, 3, 10, '#4a3222');
    } else if (art === 'turtle') {
      c.translate(0, breath * 0.3);
      ell(c, cx + 64, by - 26, 20, 15, '#7a9a5a'); circ(c, cx + 72, by - 30, 3, '#1a1a1a');
      for (let i = 0; i < 4; i++) ell(c, cx - 50 + i * 34, by - 8, 12, 8, '#6a8a4a');
      c.fillStyle = '#4a6a3a'; c.beginPath(); c.ellipse(cx, by - 30, 66, 46, 0, Math.PI, 0); c.fill();
      rect(c, cx - 66, by - 32, 132, 10, '#3a5a2e');
      c.strokeStyle = '#2e4a26'; c.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(cx + i * 34, by - 50, 14, 12, 0, 0, Math.PI * 2); c.stroke(); }
    } else if (art === 'dogs') {
      c.translate(0, breath * 0.5);
      [[-96, 4, 1.05], [84, 8, 1.1], [-4, 0, 1.35]].forEach(([ox, oy, k]) => {
        const x = cx + ox, y = by - 8 + oy;
        c.save(); c.translate(x, y); c.scale(k, k);
        ell(c, 0, -34, 40, 20, '#7a7068'); ell(c, 36, -48, 17, 14, '#8a8078');
        c.fillStyle = '#6a6058'; c.beginPath(); c.moveTo(30, -58); c.lineTo(34, -76); c.lineTo(42, -60); c.fill();
        ell(c, 50, -44, 9, 6, '#8a8078'); circ(c, 58, -45, 2.5, '#1a1a1a'); circ(c, 40, -52, 2.5, '#e8d040');
        for (let i = 0; i < 4; i++) rect(c, -28 + i * 17, -18, 6, 18, '#6a6058');
        c.strokeStyle = '#6a6058'; c.lineWidth = 6; c.beginPath(); c.moveTo(-38, -40); c.quadraticCurveTo(-58, -56, -54, -70); c.stroke();
        c.restore();
      });
    } else if (art === 'spider') {
      c.translate(0, breath * 0.6);
      c.strokeStyle = '#2a2228'; c.lineWidth = 6;
      for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
        c.beginPath(); c.moveTo(cx + sd * 20, by - 50);
        c.quadraticCurveTo(cx + sd * (60 + i * 14), by - 110 + i * 18, cx + sd * (78 + i * 16), by - 4 - i * 2); c.stroke();
      }
      ell(c, cx, by - 74, 52, 40, '#3a3038'); ell(c, cx, by - 40, 28, 22, '#4a3e46');
      for (let i = 0; i < 4; i++) circ(c, cx - 12 + i * 8, by - 44, 3.2, '#e04a3a');
      rect(c, cx - 8, by - 22, 4, 10, '#d8d0c0'); rect(c, cx + 4, by - 22, 4, 10, '#d8d0c0');
      ell(c, cx - 14, by - 92, 12, 6, 'rgba(255,255,255,0.12)');
    } else if (art === 'soldier') {
      const sw = state && state.swing ? -18 : 0;
      c.translate(0, breath * 0.3);
      // 脚・胴
      rect(c, cx - 22, by - 60, 16, 58, '#3e3a34'); rect(c, cx + 6, by - 60, 16, 58, '#3e3a34');
      rect(c, cx - 24, by - 6, 20, 8, '#2a2622'); rect(c, cx + 4, by - 6, 20, 8, '#2a2622');
      rect(c, cx - 30, by - 136, 60, 80, '#5e5a52');
      rect(c, cx - 30, by - 136, 60, 6, '#77736a'); rect(c, cx - 30, by - 70, 60, 8, '#4a3e30');
      rect(c, cx - 4, by - 128, 8, 56, '#55514a');
      // 腕と剣
      rect(c, cx - 44, by - 130, 14, 56, '#5e5a52'); rect(c, cx + 30, by - 130, 14, 56, '#5e5a52');
      c.save(); c.translate(cx + 38, by - 76); c.rotate((-20 + sw) * Math.PI / 180);
      rect(c, -3, -100, 7, 100, '#b8bcc0'); rect(c, -12, -4, 25, 6, '#4a3e30'); rect(c, -3, 0, 7, 16, '#3a2e22');
      c.restore();
      // 頭（面頬で顔は見えない）
      c.fillStyle = '#77736a'; c.beginPath(); c.arc(cx, by - 150, 22, Math.PI, 0); c.fill();
      rect(c, cx - 22, by - 152, 44, 22, '#77736a'); rect(c, cx - 17, by - 146, 34, 3, '#1e1c1a');
      rect(c, cx - 22, by - 132, 44, 4, '#5e5a52');
    }
    if (stun) {
      if (art === 'soldier' && state.rocks) {
        const n = 7;
        for (let i = 0; i < n; i++) {
          const rx = cx - 70 + hash(i, 1, 3) * 140, ry = by - 20 - hash(i, 2, 3) * 70;
          const rw = 18 + hash(i, 3, 3) * 14, rh = 14 + hash(i, 4, 3) * 8;
          c.fillStyle = i % 2 ? '#7a6e60' : '#94887a';
          c.strokeStyle = '#4a4036'; c.lineWidth = 2.5;
          c.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2, rr = 0.8 + hash(i, k, 9) * 0.3;
            c[k ? 'lineTo' : 'moveTo'](rx + Math.cos(a) * rw * rr, ry + Math.sin(a) * rh * rr);
          }
          c.closePath(); c.fill(); c.stroke();
          rect(c, rx - rw * 0.4, ry - rh * 0.5, rw * 0.5, 3, 'rgba(255,255,255,0.25)');
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const a = t * 3 + i * 2.1;
          const sx = cx + Math.cos(a) * 34, sy = by - (art === 'soldier' ? 175 : 95) + Math.sin(a) * 8;
          c.fillStyle = '#ffe14a'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('★', sx, sy);
        }
      }
    }
    c.restore();
  }

  window.Render = { TS, buildMap, person, deco, enemy, hash };
})();
