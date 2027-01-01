// Beaconfall action scenes: field battle, siege, keep raid, tilt. All art is drawn here in code.
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d'), W = 960, GH = 480;
const held = new Set(), hit = new Set(), freed = new Set();
const INK = '#17211f', BONE = '#f6e7cb';
let sceneOn = false;

// ---------- sound: a small synth, original modal tune made up as it plays ----------
let ac, tuneTimer, soundOn = false;
function tone(f, len = .15, type = 'triangle', vol = .12, slide = 0) {
  if (!soundOn || !ac) return;
  const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + len);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len);
}
const sfx = {
  clang: () => { tone(1250, .12, 'square', .05, -500); tone(1900, .18, 'triangle', .07, -300); },
  thud: () => tone(120, .3, 'sine', .35, -80), swish: () => tone(520, .1, 'sawtooth', .03, -350),
  win: () => [0, 130, 260].forEach((d, i) => setTimeout(() => tone([392, 523, 659][i], .4), d)),
  lose: () => [0, 180, 360].forEach((d, i) => setTimeout(() => tone([330, 277, 220][i], .5), d)),
};
function setSound(on) {
  soundOn = on; clearInterval(tuneTimer);
  if (!on) return;
  try { ac = ac || new AudioContext(); ac.resume(); } catch { soundOn = false; return; }
  const scale = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15]; let n = 4, beat = 0;
  tuneTimer = setInterval(() => {
    if (document.hidden) return;
    if (beat % 8 === 0) tone(73.4, 2.2, 'sine', .07);
    if (beat % 4 === 0 || Math.random() < .55) { n = clamp(n + ri(-2, 2), 0, 9); tone(293.7 * 2 ** (scale[n] / 12), .7, 'triangle', .035); }
    beat++;
  }, 330);
}

// ---------- drawing helpers ----------
const shape = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const disc = (fill, x, y, r, ry = r) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); g.fill(); };
const box = (fill, x, y, w, h) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
const line = (col, w, ...p) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const words = (t, x, y, size = 20, col = BONE, align = 'center') => { g.font = `700 ${size}px "Alegreya Sans",sans-serif`; g.textAlign = align; g.fillStyle = col; g.fillText(t, x, y); };
function at(x, y, sx, sy, fn) { g.save(); g.translate(x, y); g.scale(sx, sy); fn(); g.restore(); }
function ridge(col, base, amp, seed) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, GH);
  for (let x = 0; x <= W; x += 20) g.lineTo(x, base - amp * (Math.sin(x / 130 + seed) * .6 + Math.sin(x / 57 + seed * 3) * .3));
  g.lineTo(W, GH); g.fill();
}
function field(ground = '#8c8a4c') {
  const s = g.createLinearGradient(0, 0, 0, 330); s.addColorStop(0, '#2f7c7f'); s.addColorStop(1, '#f7b79b');
  box(s, 0, 0, W, GH); disc('#fbe3c0', 700, 190, 52);
  ridge('#c88f8a', 235, 34, 1); ridge('#7b6f7c', 275, 26, 4); ridge('#45655c', 310, 20, 7);
  box(ground, 0, 318, W, GH); box('#00000018', 0, 318, W, 8);
}
function bar(x, y, w, v, col, label) { box('#17211fcc', x - 3, y - 3, w + 6, 18); box(col, x, y, w * clamp(v, 0, 1), 12); words(label, x, y - 9, 16, BONE, 'left'); }

function footman(x, y, dir, col, t, down) {
  at(x, y, dir, 1, () => {
    if (down) { disc('#0003', 0, 1, 12, 3); box(col, -10, -6, 16, 6); disc('#d9a783', 9, -3, 4); return; }
    const s = Math.sin(t) * 4;
    line(INK, 4, [-2, -10], [-3 - s, 0]); line(INK, 4, [3, -10], [3 + s, 0]);
    shape(col, [-7, -10], [7, -10], [5, -27], [-5, -27]); disc('#d9a783', 0, -32, 5); shape('#a9b4b2', [-6, -33], [6, -33], [0, -41]);
    line('#5b3d2b', 2, [-8, -8], [14, -48]); shape('#dfe6e2', [12, -46], [17, -47], [18, -57]);
  });
}
function horse(x, y, dir, col, t, s, coat = '#5a3a2e', lance) {
  at(x, y, dir * s, s, () => {
    disc('#0003', 0, 2, 44, 5);
    const k = Math.sin(t) * 13, q = Math.cos(t) * 13;
    line(coat, 7, [-24, -34], [-28 + k, -16], [-24 + k * 1.3, 0]); line(coat, 7, [20, -34], [24 - k, -16], [22 - k * 1.3, 0]);
    line(INK, 6, [-18, -32], [-20 + q, -15], [-18 + q, 0]); line(INK, 6, [26, -32], [30 - q, -15], [30 - q, 0]);
    disc(coat, 0, -40, 34, 16); shape(coat, [14, -46], [28, -32], [46, -66], [34, -72]); disc(coat, 48, -66, 13, 7);
    shape(INK, [16, -52], [34, -76], [28, -56]); line(INK, 6, [-32, -44], [-44, -34], [-46, -18]);
    if (!col) return; // riderless
    shape(col, [-22, -50], [20, -50], [16, -22], [8, -28], [0, -22], [-8, -28], [-18, -22]);
    shape(col, [-8, -50], [9, -50], [7, -80], [-6, -80]); line('#a9b4b2', 7, [2, -52], [12, -36]);
    disc('#a9b4b2', 1, -88, 9); box(INK, 3, -90, 8, 3); shape(col, [0, -96], [-14, -106], [-4, -92]);
    if (lance) { const [lx, ly] = lance; line('#7a5236', 5, [-14, -66], [lx, ly]); line(BONE, 3, [lx - 12, ly - (ly + 66) * .12], [lx, ly]); }
  });
}
function engine(x, y, s, swing, col = '#6b4630') {
  // a negative scale faces left
  at(x, y, s, Math.abs(s), () => {
    disc('#0003', 0, 2, 60, 6); line(col, 9, [-45, 0], [0, -80], [45, 0]); line(col, 8, [-52, 0], [52, 0]);
    disc(INK, -36, 0, 10); disc(INK, 36, 0, 10);
    g.save(); g.translate(0, -80); g.rotate(-2.5 + swing * 2.1);
    line('#8d6344', 8, [-34, 0], [86, 0]); box('#4a5552', -50, -14, 26, 34); disc(INK, 90, 0, 8); g.restore();
  });
}
function keepArt(x, y, s, col, lit = true) {
  at(x, y, s, s, () => {
    box('#5f5a60', -46, -110, 92, 110); box('#47434b', 14, -110, 32, 110);
    for (let i = -46; i < 46; i += 23) box('#5f5a60', i, -124, 13, 16);
    box(INK, -10, -34, 20, 34); disc(INK, 0, -34, 10); box('#f7b79b', -30, -84, 7, 15); box('#f7b79b', 22, -84, 7, 15);
    box('#3a373d', -5, -150, 10, 40); shape('#3a373d', [-15, -150], [15, -150], [9, -140], [-9, -140]);
    if (lit) flame(0, -150, 1.3, col);
    shape(col, [-46, -108], [-46, -62], [-36, -72], [-26, -62], [-26, -108]);
  });
}
function flame(x, y, s, col = '#d8432b') {
  const f = Math.sin(performance.now() / 120 + x) * 3;
  at(x, y, s, s, () => { shape(col, [-12, 0], [-9, -16], [-3 + f, -36], [5, -19], [10 - f * .4, -25], [12, 0]); shape('#fff0c9', [-5, 0], [f * .5, -17], [6, 0]); });
}
function fighter(x, y, dir, col, o) {
  at(x, y, dir * 1.9, 1.9, () => {
    disc('#0004', 0, 2, 26, 4);
    if (o.down) { shape(col, [-32, -4], [6, -14], [10, 0], [-32, 0]); disc('#d9a783', 18, -6, 8); return; }
    const s = Math.sin(o.walk || 0) * 8, lean = o.lunge ? 10 : 0;
    line(INK, 8, [-4, -36], [-11 - s, -18], [-13 - s, 0]); line('#2c3a38', 8, [5, -36], [14 + s + lean, -19], [14 + s + lean, 0]);
    shape(o.cloak || '#00000055', [-9 + lean, -74], [2 + lean, -74], [-4, -26], [-26, -18]);
    shape(col, [-11, -34], [11, -34], [10 + lean, -74], [-9 + lean, -74]); box(INK, -11, -42, 22, 4);
    disc(o.skin || '#d9a783', 2 + lean, -84, 9); shape(o.hair || '#a9b4b2', [-9 + lean, -82], [-7 + lean, -95], [8 + lean, -96], [12 + lean, -87], [0 + lean, -87]);
    const hy = o.high ? -66 : -46, hx = 24 + lean, bx = o.guard ? 34 + lean : o.wind ? 6 : o.lunge ? 76 : 54 + lean, by = o.guard ? -98 : o.wind ? -112 : o.high ? -80 : -32;
    line(col, 7, [6 + lean, -66], [hx, hy]); line('#e9efe9', 4, [hx, hy], [bx, by]); line('#5b3d2b', 5, [hx - 3, hy - 6], [hx + 3, hy + 6]);
  });
}

// ---------- scene runner: keyboard, on-screen pads, one loop ----------
function press(k) { if (!held.has(k)) hit.add(k); held.add(k); }
function lift(k) { if (held.delete(k)) freed.add(k); }
addEventListener('keydown', e => { if (!sceneOn || e.target.tagName === 'BUTTON' && e.key === 'Enter') return; if (/^Arrow| |Enter/.test(e.key)) e.preventDefault(); if (!e.repeat) press(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
addEventListener('keyup', e => lift(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => [...held].forEach(lift));

function scene(title, hint, pads, frame) {
  return new Promise(res => {
    held.clear(); hit.clear(); freed.clear(); sceneOn = true;
    $('stitle').textContent = title; $('shint').textContent = hint;
    $('pads').innerHTML = [...pads, ['q', 'Leave it to the captains']].map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('');
    $('pads').querySelectorAll('button').forEach(b => {
      b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(b.dataset.k); };
      b.onpointerup = b.onpointercancel = () => lift(b.dataset.k);
      b.onclick = e => { if (e.detail === 0) { press(b.dataset.k); setTimeout(() => lift(b.dataset.k), 350); } }; // keyboard and assistive clicks
    });
    $('scene').hidden = false; cv.focus();
    let last = performance.now(), over = false;
    const end = v => { over = true; sceneOn = false; $('scene').hidden = true; res(v); };
    const tick = t => {
      if (over) return;
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      frame(dt, end); hit.clear(); freed.clear(); if (!over) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
const note = t => { if ($('scap').textContent !== t) $('scap').textContent = t; };

// ---------- field battle ----------
const TACTICS = { charge: 'Charge', hold: 'Hold the line', flank: 'Turn the flank', volley: 'Loose engines' };
// A is the player's side, D the other. Resolves 'win', 'lose' or 'flee'; both sides are changed in place.
function battle(A, D, { title, ma, md, colA, colD, wall }) {
  const a0 = power(A), d0 = power(D), T = Object.keys(BEATS);
  let foe = pick(T), t = 0, phase = 'choose', clock = 0, mine, out, text = '', told;
  const scout = () => { foe = D.e && Math.random() < .2 ? 'volley' : pick(T); told = Math.random() < .75 ? foe : pick(T); text += ` Scouts think they will ${{ charge: 'charge', hold: 'hold firm', flank: 'go for your flank', volley: 'loose engines' }[told]}.`; };
  scout();
  const side = (h, dir, col, push) => {
    const n = Math.min(40, Math.ceil(h.m / 2)), r = Math.min(10, h.r), bx = dir > 0 ? 330 : 630;
    for (let i = 0; i < Math.min(3, h.e); i++) engine(bx - dir * (265 + i * 12), 352 + i * 42, .6 * dir, clock > 0 && phase === 'clash' ? 1 : 0);
    for (let i = 0; i < r; i++) horse(bx - dir * (170 + (i % 2) * 62) + push * 1.5, 360 + Math.floor(i / 2) * 24, dir, col, t * 9 * (push ? 1 : .15) + i, .55);
    for (let i = 0; i < n; i++) footman(bx - dir * Math.floor(i / 8) * 25 + push + Math.sin(i * 7) * 4, 346 + (i % 8) * 16, dir, col, t * 10 * (push ? 1 : 0) + i);
  };
  return scene(title, 'Pick the tactic that beats theirs: you hit half as hard again and they hit far softer. Your scouts are usually right, not always. A side breaks at a fifth of its starting strength.',
    [['1', 'Charge<small>Beats flank and engines</small>'], ['2', 'Hold the line<small>Beats charge</small>'], ['3', 'Turn the flank<small>Beats hold</small>'], ...(A.e ? [['4', 'Loose engines<small>Best with many; fears charge</small>']] : []), ['5', 'Withdraw<small>Lose a tenth, end the fight</small>']], (dt, end) => {
      t += dt;
      if (hit.has('q') && phase !== 'done') return end(autoBattle(A, D, ma, md));
      if (phase === 'choose') {
        mine = hit.has('1') ? 'charge' : hit.has('2') ? 'hold' : hit.has('3') ? 'flank' : hit.has('4') && A.e ? 'volley' : null;
        if (hit.has('5')) { hurt(A, power(A) * .1); return end('flee'); }
        if (mine) { phase = 'clash'; clock = 1.3; sfx.swish(); }
      } else if (phase === 'clash') {
        const was = clock; clock -= dt;
        if (was > .65 && clock <= .65) {
          const r = exchange(A, D, mine, foe, ma, md), n = o => `${o.m} foot${o.r ? ` and ${o.r} horse` : ''}`; sfx.clang(); sfx.thud();
          text = `You: ${TACTICS[mine].toLowerCase()}. They: ${TACTICS[foe].toLowerCase()}. You lose ${n(r.lostA)}; they lose ${n(r.lostB)}.`;
        }
        if (clock <= 0) {
          out = broken(D, d0) ? 'win' : broken(A, a0) ? 'lose' : null;
          if (out) { phase = 'done'; clock = 1.6; text = out === 'win' ? 'Their line breaks. The field is yours.' : 'Your line breaks and runs.'; sfx[out](); } else { phase = 'choose'; scout(); }
        }
      } else if ((clock -= dt) <= 0) return end(out);
      const p = phase === 'clash' ? Math.sin(clamp((1.3 - clock) / 1.3, 0, 1) * Math.PI) * 120 : 0;
      field(); if (wall) keepArt(880, 330, 1.25, colD);
      side(D, -1, colD, out === 'win' ? 200 * (1.6 - clock) : -p * (foe === 'hold' || foe === 'volley' ? .25 : 1));
      side(A, 1, colA, out === 'lose' ? -200 * (1.6 - clock) : p * (mine === 'hold' || mine === 'volley' ? .25 : 1));
      bar(20, 34, 300, power(A) / a0, '#f2c14e', `Yours: ${A.m} foot, ${A.r} horse${A.e ? `, ${A.e} engines` : ''}`);
      bar(640, 34, 300, power(D) / d0, '#d8432b', `Theirs: ${D.m} foot, ${D.r} horse${D.e ? `, ${D.e} engines` : ''}`);
      note(text.trim());
    });
}

// ---------- siege ----------
// Resolves { blocks left in the wall, sap: how far the defenders' nerve has dropped }. Firepots hurt D directly.
function siege(D, engines, col, name) {
  let blocks = 6, sap = 0, shots = 6 + engines * 2, ang = 50, ammo = 0, pow = 0, up = 1, ball = null, t = 0, swing = 0, msg = 'Hold to wind the arm, let go to loose.', puff = null, wait = 0;
  const A = [['Boulder', '#4a5552'], ['Firepot', '#d8432b'], ['Wasp jar', '#f2c14e']], gy = 400, wx = 610;
  const done = () => ({ blocks, sap });
  return scene(`Siege of ${name}`, 'Every course of stone left standing helps the defenders in the fight that follows. Aim boulders at the wall, and lob firepots and wasp jars over it.',
    [[' ', 'Hold to wind'], ['ArrowUp', 'Aim higher'], ['ArrowDown', 'Aim lower'], ['1', 'Boulder<small>Wall: one course down</small>'], ['2', 'Firepot<small>Yard: kills an eighth</small>'], ['3', 'Wasp jar<small>Yard: saps their nerve</small>'], ['Enter', 'Assault now']], (dt, end) => {
      t += dt; wait -= dt;
      if (hit.has('q')) { while (shots-- > 0) Math.random() < .5 ? blocks = Math.max(1, blocks - 1) : hurt(D, power(D) * .05); return end(done()); }
      if (hit.has('Enter') || (!ball && wait < 0 && (shots <= 0 || blocks <= 1))) return end(done());
      if (held.has('ArrowUp')) ang = Math.min(70, ang + 25 * dt); if (held.has('ArrowDown')) ang = Math.max(30, ang - 25 * dt);
      if (!ball) ['1', '2', '3'].forEach((k, i) => { if (hit.has(k)) ammo = i; }); // a shot in the air keeps its kind
      ['1', '2', '3'].forEach((k, i) => $('pads').querySelector(`[data-k="${k}"]`).setAttribute('aria-pressed', i === ammo));
      if (!ball && shots > 0) {
        if (held.has(' ')) { pow += up * dt * .75; if (pow > 1) { pow = 1; up = -1; } if (pow < 0) { pow = 0; up = 1; } }
        if (freed.has(' ') && pow > .03) {
          const v = 250 + pow * 230, a = ang * Math.PI / 180; ball = { x: 150, y: 270, vx: Math.cos(a) * v, vy: -Math.sin(a) * v }; swing = 1; shots--; pow = 0; up = 1; sfx.swish();
        }
      }
      swing = Math.max(0, swing - dt * .5);
      if (ball) {
        ball.vy += 300 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        const top = gy - blocks * 30, splash = m => { msg = m; puff = { x: ball.x, y: ball.y, l: .8, c: A[ammo][1] }; ball = null; wait = .9; sfx.thud(); };
        if (ball.x > wx && ball.x < wx + 46 && ball.y > top) { if (!ammo) blocks--; splash(ammo ? 'It bursts on the stone and does nothing.' : 'A course of stone comes down!'); }
        else if (ball.y > gy) {
          if (ball.x > wx + 46 && ball.x < 900) {
            if (ammo === 1) { const r = hurt(D, Math.max(2, power(D) * .12)); splash(`Fire in the yard. ${r.m + r.r} defenders fall.`); }
            else if (ammo === 2) { sap = Math.min(.4, sap + .08); splash('Wasps loose in the yard. Their nerve is going.'); }
            else { hurt(D, 2); splash('The boulder crashes into the yard.'); }
          } else splash(ball.x > wx ? 'Too long.' : 'Too short.');
        }
      }
      field('#7d7a46'); keepArt(850, gy, 1.4, col); box('#6b655f', wx + 46, gy - 14, 330, 14);
      for (let r = 0; r < blocks; r++) for (let c = 0; c < 2; c++) { box(r % 2 ? '#8d8583' : '#7c7577', wx + c * 23, gy - 30 - r * 30, 23, 30); box('#0002', wx + c * 23, gy - 3 - r * 30, 23, 3); }
      for (let i = 0; i < 4; i++) footman(70 + i * 24, 440 + (i % 2) * 14, 1, '#f2c14e', 0);
      engine(150, gy, 1.2, swing);
      const a = ang * Math.PI / 180; line('#fff9', 3, [190, 250], [190 + Math.cos(a) * 62, 250 - Math.sin(a) * 62]);
      if (ball) disc(A[ammo][1], ball.x, ball.y, 9);
      if (puff && (puff.l -= dt) > 0) { g.globalAlpha = puff.l; disc(puff.c, puff.x, puff.y, 60 - puff.l * 50); g.globalAlpha = 1; }
      bar(20, 34, 260, pow, '#f2c14e', `Pull   ·   ${A[ammo][0]}   ·   ${shots} shots left`);
      bar(660, 34, 280, blocks / 6, '#8d8583', `Wall   ·   ${D.m} foot, ${D.r} horse inside`);
      note(msg);
    });
}

// ---------- raid on a keep ----------
function raid(guards, me, foeCol, title) {
  const P = { x: 200, hp: 100, st: 100, act: 0, walk: 0 }, skin = HEROES[me.hero];
  let n = 0, F, t = 0, rest = 1, res = null, msg;
  const life = () => (50 + n * 15) * me.guard;
  const next = () => { F = { x: 800, hp: life(), high: Math.random() < .5, sw: 1, cd: 1.4, wind: 0, act: 0, walk: 0 }; msg = `Guard ${n + 1} of ${guards}. Strike where his blade is not.`; };
  next();
  return scene(title, 'Cut high when his blade is low, and low when it is high. Hold guard when he draws back, or step away. Guarding and cutting both tire you.',
    [['ArrowLeft', 'Back'], ['ArrowRight', 'Forward'], ['ArrowUp', 'Cut high'], ['ArrowDown', 'Cut low'], [' ', 'Hold guard']], (dt, end) => {
      t += dt;
      if (hit.has('q')) return end(Math.random() < clamp(.3 + me.blade * .12 - guards * .04, .1, .85));
      if (res !== null) { if ((rest -= dt) < 0) return end(res); }
      else if (rest > 0) { rest -= dt; if (rest <= 0 && F.hp <= 0) { n++; P.hp = Math.min(100, P.hp + 20); P.x = 200; next(); rest = .4; } }
      else {
        const gap = F.x - P.x, guard = held.has(' ') && P.st > 0 && !P.act, mv = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
        P.guard = guard; P.st = clamp(P.st + (guard ? -9 : 17) * dt, 0, 100);
        if (mv && !P.act) { P.x = clamp(P.x + mv * (guard ? 90 : 190) * dt, 60, F.x - 130); P.walk += dt * 11; }
        const cut = hit.has('ArrowUp') ? 1 : hit.has('ArrowDown') ? -1 : 0;
        if (cut && !P.act && P.st >= 10) { P.act = .34; P.high = cut > 0; P.st -= 12; P.done = false; sfx.swish(); }
        if (P.act) {
          P.act = Math.max(0, P.act - dt);
          if (!P.done && P.act < .2) {
            P.done = true;
            if (gap < 190) {
              if (F.high === P.high && !F.wind) { sfx.clang(); P.st = Math.max(0, P.st - 8); msg = 'Parried.'; }
              else { F.hp -= 13 + me.blade * 3; F.x = Math.min(880, F.x + 26); F.wind = 0; F.cd = rnd(.6, 1.3); F.high = Math.random() < .5; sfx.thud(); msg = 'A hit!'; }
            }
          }
        }
        if ((F.sw -= dt) < 0) { F.high = !F.high; F.sw = rnd(.8, 1.7) - n * .1; }
        if (gap > 165) { F.x -= (95 + n * 12) * dt; F.walk += dt * 9; }
        F.act = Math.max(0, F.act - dt);
        if (F.wind) {
          if ((F.wind -= dt) <= 0) {
            F.wind = 0; F.act = .25; F.cd = rnd(.9, 2) - n * .15;
            if (gap > 200) msg = 'He cuts air.';
            else if (guard) { P.st = Math.max(0, P.st - 20); sfx.clang(); msg = 'Turned aside. Now strike!'; }
            else { P.hp -= (13 + n * 3) * me.guard; P.x = Math.max(60, P.x - 20); sfx.thud(); msg = 'You are hit.'; }
          }
        } else if (gap < 190 && (F.cd -= dt) < 0) F.wind = .55;
        if (F.hp <= 0) { msg = n + 1 < guards ? 'Down he goes. Another is coming.' : 'The last guard falls. The way is clear.'; rest = 1.2; if (n + 1 >= guards) { res = true; sfx.win(); } }
        if (P.hp <= 0) { msg = 'You are beaten down and taken.'; rest = 1.5; res = false; sfx.lose(); }
      }
      box('#33272f', 0, 0, W, GH); for (let y = 0; y < 9; y++) for (let x = -1; x < 12; x++) box((x + y) % 3 ? '#3d2f38' : '#44343e', x * 90 + (y % 2) * 45, y * 44, 86, 40);
      for (const x of [150, 480, 810]) { disc('#f7b79b1c', x, 170, 130); disc('#f7b79b22', x, 170, 75); line(INK, 7, [x, 215], [x, 180]); flame(x, 182, 1.1); }
      for (const x of [315, 645]) { shape(foeCol, [x - 34, 60], [x + 34, 60], [x + 34, 210], [x, 180], [x - 34, 210]); disc(BONE, x, 115, 15); }
      box('#6f5a4d', 0, 396, W, 90); box('#5b493f', 0, 396, W, 8); for (let x = 0; x < W; x += 120) box('#5b493f', x, 404, 3, 80);
      fighter(F.x, 440, -1, foeCol, { high: F.high, wind: F.wind, lunge: F.act, down: F.hp <= 0, walk: F.walk });
      fighter(P.x, 440, 1, '#d9a93f', { high: P.high, guard: P.guard, lunge: P.act > .08, down: P.hp <= 0, walk: P.walk, skin: skin.skin, hair: skin.hair, cloak: skin.cloak });
      if (F.wind) words('!', F.x, 205, 50, '#fff0c9');
      bar(20, 34, 300, P.hp / 100, '#d8432b', 'You'); bar(20, 72, 300, P.st / 100, '#7fc3b8', 'Breath'); bar(640, 34, 300, F.hp / life(), '#d8432b', `Guard ${n + 1} of ${guards}`);
      note(msg);
    });
}

// ---------- the tilt ----------
// Resolves 'win', 'lose', 'draw' or 'foul' (striking the horse).
function tilt(lance, foe, title) {
  let pass = 0, mine = 0, his = 0, x, aim, vel, ty, t = 0, phase, clock, msg, flat = 0, hisFlat = 0, out;
  const start = () => { pass++; x = 70; vel = 0; ty = rnd(280, 318); aim = ty - rnd(55, 100); phase = 'ride'; flat = hisFlat = 0; msg = `Pass ${pass} of 3. Bring the lance point onto the boss of the shield.`; };
  start();
  return scene(title, 'Steady the lance with up and down. Dead centre unhorses. Strike the horse and you are disgraced.',
    [['ArrowUp', 'Lance up'], ['ArrowDown', 'Lance down']], (dt, end) => {
      t += dt;
      if (hit.has('q')) return end(Math.random() < clamp(.25 + lance * .11 - foe.skill * .04, .1, .8) ? 'win' : Math.random() < .2 ? 'draw' : 'lose');
      if (phase === 'ride') {
        x += 128 * dt; const gal = (7 - lance) * 24;
        vel += ((held.has('ArrowDown') ? 1 : 0) - (held.has('ArrowUp') ? 1 : 0)) * 430 * dt + 22 * dt; vel *= 1 - 2.2 * dt;
        aim = clamp(aim + (vel + Math.sin(t * 5.1) * gal) * dt, 130, 390);
        if (x >= 415) {
          const d = aim - ty, abs = Math.abs(d); phase = 'hit'; clock = 1.8;
          const r = Math.random(), hisHit = r < .05 + foe.skill * .035 ? 2 : r < .4 + foe.skill * .06 ? 1 : 0;
          if (d > 62) { out = 'foul'; msg = 'You strike the horse! The crowd turns its back on you.'; sfx.lose(); }
          else {
            const my = abs < 9 + lance * 1.6 ? 2 : abs < 34 ? 1 : 0; mine += my; his += hisHit; hisFlat = my === 2; flat = hisHit === 2 && !hisFlat;
            msg = (my === 2 ? 'Dead centre! He is out of the saddle.' : my ? 'Your lance splinters on his shield.' : 'Your lance finds nothing.') + (flat ? ' But you are thrown!' : hisHit && !hisFlat ? ' His breaks on yours.' : '');
            if (hisFlat) out = 'win'; else if (flat) out = 'lose'; else if (pass === 3) out = mine > his ? 'win' : mine < his ? 'lose' : 'draw';
            my || hisHit ? (sfx.clang(), sfx.thud()) : sfx.swish();
          }
        }
      } else { x += 150 * dt; if ((clock -= dt) < 0) { if (out) return end(out); start(); } }
      field('#93a05a');
      for (let i = 0; i < 46; i++) { const px = i * 21.3, py = 296 + (i % 3) * 7; box([foe.color, '#f2c14e', '#7fc3b8', '#c88f8a'][i % 4], px - 7, py, 15, 24); disc('#d9a783', px, py - 5, 6); }
      box('#5b3d2b', 0, 318, W, 10); for (let i = 0; i < 9; i++) { const c = i % 2 ? foe.color : '#f2c14e'; line(INK, 3, [i * 120, 318], [i * 120, 236]); shape(c, [i * 120, 236], [i * 120 + 34, 246], [i * 120, 257]); }
      const s = 1.75, fx = W - x, gait = t * 14, tip = 480 + (x - 385), rel = (v, hx, dir) => [(v[0] - hx) * dir / s, (v[1] - 430) / s], ride = phase === 'ride';
      horse(fx, 430, -1, hisFlat ? null : foe.color, gait, s, '#3b3034', hisFlat ? null : rel([W - tip - 20, 268], fx, -1));
      if (hisFlat) fighter(fx + 120, 452, -1, foe.color, { down: true });
      else { const sx = fx - 32, sy = ty; shape(BONE, [sx - 25, sy - 32], [sx + 25, sy - 32], [sx + 21, sy + 16], [sx, sy + 38], [sx - 21, sy + 16]); shape(foe.color, [sx - 20, sy - 27], [sx + 20, sy - 27], [sx + 16, sy + 13], [sx, sy + 31], [sx - 16, sy + 13]); disc(BONE, sx, sy, 7); }
      box('#b98355', 0, 418, W, 13); box('#8d6344', 0, 431, W, 5); for (let i = 30; i < W; i += 130) box('#8d6344', i, 418, 9, 50);
      horse(x, 462, 1, flat ? null : '#d9a93f', gait + 1, s, '#6b4630', flat ? null : [(tip - x) / s, (aim - 462) / s]);
      if (flat) fighter(x - 130, 474, 1, '#d9a93f', { down: true });
      if (ride && !flat) { g.strokeStyle = BONE; g.lineWidth = 2; g.beginPath(); g.arc(tip, aim, 9, 0, 7); g.stroke(); }
      bar(20, 34, 220, mine / 6, '#f2c14e', `You: ${mine}`); bar(720, 34, 220, his / 6, '#d8432b', `${foe.lord}: ${his}`);
      note(msg);
    });
}
