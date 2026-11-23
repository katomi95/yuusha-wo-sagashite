// WebAudio で合成する BGM と効果音（外部音源なし）
(function () {
  'use strict';
  let ctx = null, master = null, musicGain = null, muted = false;
  let song = null, songName = null, timer = null, nextT = 0, idx = { lead: 0, bass: 0 }, tAt = { lead: 0, bass: 0 };

  const SONGS = {
    town: {
      bpm: 112, lt: 'square', lv: 0.05, bt: 'triangle', bv: 0.12,
      lead: 'E5 G5 C6:2 B5 G5 A5:2 F5 A5 C6 A5 G5:4 E5 G5 C6:2 D6 C6 B5:2 A5 F5 D5 F5 E5:4',
      bass: 'C3:4 G2:4 F2:4 C3:4 A2:4 E2:4 F2:4 G2:4',
    },
    village: {
      bpm: 92, lt: 'triangle', lv: 0.13, bt: 'triangle', bv: 0.1,
      lead: 'C5:2 A4 C5 F5:2 E5 D5 C5:4 A4:4 A#4:2 D5 F5 A5:2 G5 F5 E5:4 C5:4 D5:2 C5 A#4 A4:2 G4 A4 C5:4 F4:4 G4 A4 A#4 C5 D5:2 E5:2 F5:6 -:2',
      bass: 'F3:4 C3:4 F3:4 F2:4 A#2:4 F3:4 C3:4 C3:4 A#2:4 F2:4 A2:4 D3:4 A#2:4 C3:4 F2:8',
    },
    pass: {
      bpm: 84, lt: 'triangle', lv: 0.11, bt: 'triangle', bv: 0.1,
      lead: 'A4:4 C5:2 B4:2 A4:4 E4:4 F4:4 A4:2 G4:2 E4:8',
      bass: 'A2:8 E2:8 F2:8 E2:8',
    },
    battle: {
      bpm: 150, lt: 'square', lv: 0.045, bt: 'triangle', bv: 0.14,
      lead: 'A4 C5 E5 A5 G5 E5 C5 E5 F5 E5 D5 C5 B4:2 E5:2 A4 C5 E5 A5 B5 A5 G5 E5 F5 D5 B4 G#4 A4:4',
      bass: 'A2 A2 A3 A2 A2 A2 A3 A2 F2 F2 F3 F2 E2 E2 E3 E2 A2 A2 A3 A2 G2 G2 G3 G2 F2 F2 E2 E2 A2 A2 A2 A2',
    },
    boss: {
      bpm: 132, lt: 'sawtooth', lv: 0.035, bt: 'square', bv: 0.06,
      lead: 'D5:2 -:1 D5 F5:2 E5 D5 C#5:4 A4:4 D5:2 -:1 D5 G5:2 F5 E5 F5:2 E5:2 C#5:4',
      bass: 'D2 D2 D2 D2 D2 D2 D2 D2 A1 A1 A1 A1 A1 A1 A1 A1 A#1 A#1 A#1 A#1 A#1 A#1 A#1 A#1 A1 A1 A1 A1 A1 A1 A1 A1',
    },
    toka: {
      bpm: 104, lt: 'square', lv: 0.045, bt: 'triangle', bv: 0.12,
      lead: 'D5 G5 B5 G5 A5 B5 C6:2 B5 A5 G5 A5 B5:4 G5 B5 D6:2 C6 B5 A5:2 G5 E5 D5 F#5 G5:4',
      bass: 'G2:4 D3:4 C3:4 G2:4 E2:4 C3:4 D3:4 G2:4',
    },
  };

  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function parse(str) {
    return str.trim().split(/\s+/).map((tok) => {
      const [n, d] = tok.split(':');
      const len = d ? +d : 1;
      if (n === '-') return { f: 0, len };
      const m = n.match(/^([A-G]#?)(\d)$/);
      const midi = 12 * (+m[2] + 1) + NOTE[m[1]];
      return { f: 440 * Math.pow(2, (midi - 69) / 12), len };
    });
  }
  for (const s of Object.values(SONGS)) { s.L = parse(s.lead); s.Bs = parse(s.bass); }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 1;
    musicGain.connect(master);
  }

  function tone(f, t, dur, type, vol, dest, slide) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.setValueAtTime(vol, t + Math.max(0.01, dur * 0.6));
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(t, dur, vol, lp) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = lp || 2000;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  function schedule() {
    if (!song || !ctx) return;
    const eighth = 60 / song.bpm / 2;
    const ahead = ctx.currentTime + 0.35;
    for (const part of ['lead', 'bass']) {
      const seq = part === 'lead' ? song.L : song.Bs;
      while (tAt[part] < ahead) {
        const n = seq[idx[part] % seq.length];
        if (n.f) tone(n.f, tAt[part], n.len * eighth * 0.92, part === 'lead' ? song.lt : song.bt, part === 'lead' ? song.lv : song.bv, musicGain);
        tAt[part] += n.len * eighth;
        idx[part]++;
      }
    }
  }

  function play(name) {
    init();
    if (!ctx) return;
    if (songName === name) return;
    stop();
    song = SONGS[name];
    songName = name;
    if (!song) return;
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setValueAtTime(1, ctx.currentTime);
    const t0 = ctx.currentTime + 0.08;
    tAt = { lead: t0, bass: t0 };
    idx = { lead: 0, bass: 0 };
    timer = setInterval(schedule, 90);
    schedule();
  }

  function stop(hard) {
    if (timer) clearInterval(timer);
    timer = null; song = null; songName = null;
    if (ctx && musicGain) {
      // 予約済みの音を即座に消すため、出力ノードごと差し替える
      musicGain.disconnect();
      musicGain = ctx.createGain();
      musicGain.connect(master);
    }
  }

  function sfx(name) {
    init();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    switch (name) {
      case 'click': tone(880, t, 0.05, 'square', 0.05); break;
      case 'talk': tone(660, t, 0.04, 'square', 0.04); break;
      case 'card': tone(520, t, 0.06, 'square', 0.06); tone(780, t + 0.05, 0.08, 'square', 0.05); break;
      case 'hit': noise(t, 0.12, 0.35, 2400); tone(200, t, 0.1, 'square', 0.08, null, 80); break;
      case 'bighit': noise(t, 0.25, 0.5, 1600); tone(160, t, 0.25, 'sawtooth', 0.1, null, 50); break;
      case 'tink': tone(1500, t, 0.05, 'square', 0.04); tone(1100, t + 0.03, 0.06, 'triangle', 0.05); break;
      case 'hurt': noise(t, 0.15, 0.3, 900); tone(300, t, 0.15, 'square', 0.07, null, 120); break;
      case 'heal': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.06, 0.12, 'triangle', 0.1)); break;
      case 'guard': tone(1200, t, 0.08, 'square', 0.05); tone(600, t, 0.15, 'triangle', 0.1); break;
      case 'feint': tone(900, t, 0.2, 'sine', 0.08, null, 300); break;
      case 'rock': noise(t, 1.4, 0.7, 500); noise(t + 0.3, 1.0, 0.5, 300); tone(70, t, 1.2, 'sawtooth', 0.12, null, 35); break;
      case 'down': tone(400, t, 0.4, 'triangle', 0.12, null, 100); break;
      case 'win': [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.1, 0.18, 'square', 0.06)); break;
      case 'journal': tone(988, t, 0.1, 'triangle', 0.09); tone(1319, t + 0.09, 0.18, 'triangle', 0.08); break;
      case 'lute': [392, 494, 587, 784, 587, 494].forEach((f, i) => tone(f, t + i * 0.11, 0.4, 'triangle', 0.08)); break;
      case 'step': break;
      case 'door': tone(300, t, 0.1, 'triangle', 0.08); tone(450, t + 0.08, 0.12, 'triangle', 0.07); break;
    }
  }

  function setMuted(m) {
    muted = m;
    if (master) master.gain.value = m ? 0 : 0.6;
  }

  window.Sound = { init, play, stop, sfx, setMuted, get muted() { return muted; }, get current() { return songName; } };
})();
