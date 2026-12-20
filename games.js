/* ==========================================================================
   KHELKUD mini-games: Free throw (basketball) and Rally (tennis).
   Canvas, no libraries. Best scores feed the dashboard and achievements.
   ========================================================================== */
{
const C = ART.C;
let P = {}, pf = 0;
function pal() { const cs = getComputedStyle(document.documentElement), g = k => cs.getPropertyValue(k).trim();
  P = { bg: g('--bg2'), far: g('--far'), mid: g('--mid'), text: g('--text'), blue: g('--blue'), btn: g('--btn'), paper: g('--paper'), fig: g('--fig'), fig2: g('--fig2'), line: g('--line'), dark: document.documentElement.dataset.theme === 'dark' }; }
pal();
const FIG_S = 1.25, FIG_X = 86, FLOOR = 410;
const figPaths = pose => { const R = ART.rig(typeof pose === 'string' ? ART.POSES[pose] : pose); return { far: R.far.map(d => new Path2D(d)), body: R.body.map(d => new Path2D(d)), pts: R.pts }; };
const SHOOT = figPaths('shoot'), FOLLOW = figPaths({ ...ART.POSES.shoot });
const drawFig = (x, F, ox, oy, s, flip) => { x.save(); x.translate(ox, oy); x.scale(flip ? -s : s, s); x.translate(0, -86); x.fillStyle = P.fig2; F.far.forEach(p => x.fill(p)); x.fillStyle = P.fig; F.body.forEach(p => x.fill(p)); x.restore(); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pos = (cv, e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
const setBest = (k, v) => { const S = KK.S; if (v > S.scores[k]) { S.scores[k] = v; KK.save(); KK.toast('New personal best!', ` · ${v}`, '★'); KK.checkAch(); } };

/* ---------------- FREE THROW ---------------- */
const hv = document.getElementById('hoops'), hx = hv.getContext('2d');
const RIM = { a: 432, b: 482, y: 176 }, HAND = SHOOT.pts.hand, START = { x: Math.round(FIG_X + HAND.x * FIG_S + 6), y: Math.round(FLOOR + (HAND.y - 86) * FIG_S - 14) };
let H = {};
function hReset() { H = { left: 10, score: 0, ball: { ...START, vx: 0, vy: 0, r: 15 }, flying: false, drag: null, aim: { ang: -52, pow: 15 }, msg: 'Drag back from the ball, then let go', t: 0, scored: false, streak: 0 }; hHud(); }
function hHud() { document.getElementById('bScore').textContent = H.score; document.getElementById('bLeft').textContent = H.left; document.getElementById('bBest').textContent = KK.S.scores.hoops; }
function hShoot(vx, vy) {
  if (H.flying || H.left <= 0) return;
  Object.assign(H.ball, { vx, vy }); H.flying = true; H.t = 0; H.scored = false; H.left--; H.msg = ''; hHud();
}
function hStep() {
  const b = H.ball;
  if (H.flying) {
    b.vy += .32; b.x += b.vx; b.y += b.vy; H.t++;
    // rim points
    for (const px of [RIM.a, RIM.b]) { const dx = b.x - px, dy = b.y - RIM.y, d = Math.hypot(dx, dy); if (d < b.r + 3) { const nx = dx / d, ny = dy / d, dot = b.vx * nx + b.vy * ny; if (dot < 0) { b.vx -= 1.6 * dot * nx; b.vy -= 1.6 * dot * ny; } b.x = px + nx * (b.r + 3); b.y = RIM.y + ny * (b.r + 3); } }
    // backboard
    if (b.x + b.r > 496 && b.y > 80 && b.y < 210 && b.vx > 0) { b.x = 496 - b.r; b.vx *= -.6; }
    // score: passing down through rim
    if (!H.scored && b.vy > 0 && b.y > RIM.y && b.y - b.vy <= RIM.y && b.x > RIM.a + 4 && b.x < RIM.b - 4) { H.scored = true; H.score++; H.streak++; H.msg = H.streak > 2 ? 'On fire! 🔥' : ['Swish!', 'Count it!', 'Nothing but net!'][H.score % 3]; hHud(); }
    if (b.y > 410 - b.r) { b.y = 410 - b.r; b.vy *= -.5; b.vx *= .8; }
    if (b.x < -40 || b.x > 640 || H.t > 200) {
      if (!H.scored) { H.streak = 0; H.msg = ['So close.', 'Brick. It happens.', 'Adjust and go again.'][H.left % 3]; }
      H.flying = false; Object.assign(b, START, { vx: 0, vy: 0 });
      if (H.left <= 0) { H.msg = `Game over: ${H.score}/10`; setBest('hoops', H.score); hHud(); }
    }
  }
}
function hDraw() {
  if (++pf % 30 === 1) pal();
  const x = hx; x.clearRect(0, 0, 600, 440);
  const sky = x.createLinearGradient(0, 0, 0, 440); sky.addColorStop(0, P.bg); sky.addColorStop(1, P.dark ? '#0A0F2B' : '#EAF4FD'); x.fillStyle = sky; x.fillRect(0, 0, 600, 440);
  // far hills + town
  x.fillStyle = P.far; x.beginPath(); x.moveTo(0, 300); for (let i = 0; i <= 12; i++) x.lineTo(i * 50, 270 - Math.sin(i * 1.3) * 24 - (i % 3) * 10); x.lineTo(600, 410); x.lineTo(0, 410); x.fill();
  x.fillStyle = P.mid; for (let i = 0; i < 14; i++) { const w = 30 + (i * 23) % 26, h = 30 + (i * 37) % 60; x.fillRect(i * 44, 410 - h, w, h); }
  // floor
  x.fillStyle = P.btn; x.fillRect(0, FLOOR, 600, 30); x.fillStyle = 'rgba(255,253,247,.5)'; x.fillRect(0, FLOOR, 600, 2);
  // pole + board
  x.fillStyle = P.dark ? '#2A3570' : '#151B42'; x.fillRect(520, 140, 10, 272); x.fillRect(506, 150, 20, 6);
  x.fillStyle = 'rgba(255,253,247,.92)'; x.fillRect(494, 80, 12, 130); x.strokeStyle = P.dark ? '#7F92D8' : '#151B42'; x.lineWidth = 2; x.strokeRect(494, 80, 12, 130);
  // net
  x.strokeStyle = 'rgba(255,253,247,.9)'; x.lineWidth = 1.5; x.beginPath();
  for (let i = 0; i <= 5; i++) { const t = i / 5; x.moveTo(RIM.a + t * (RIM.b - RIM.a), RIM.y); x.lineTo(RIM.a + 8 + t * (RIM.b - RIM.a - 16), RIM.y + 38); }
  x.moveTo(RIM.a + 4, RIM.y + 14); x.lineTo(RIM.b - 4, RIM.y + 14); x.moveTo(RIM.a + 7, RIM.y + 28); x.lineTo(RIM.b - 7, RIM.y + 28); x.stroke();
  const b = H.ball;
  if (!H.flying && H.left > 0) {
    const v = H.drag ? H.drag.v : { x: Math.cos(H.aim.ang * Math.PI / 180) * H.aim.pow, y: Math.sin(H.aim.ang * Math.PI / 180) * H.aim.pow };
    let px = b.x, py = b.y, vx = v.x, vy = v.y; x.fillStyle = P.text;
    for (let i = 0; i < 26; i++) { for (let k = 0; k < 2; k++) { vy += .32; px += vx; py += vy; } x.globalAlpha = .7 * (1 - i / 26); x.beginPath(); x.arc(px, py, 2.6, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  // shooter (rigged athlete)
  x.globalAlpha = .14; x.fillStyle = '#000'; x.beginPath(); x.ellipse(FIG_X, FLOOR + 2, 40, 5, 0, 0, 7); x.fill(); x.globalAlpha = 1;
  drawFig(x, H.flying ? FOLLOW : SHOOT, FIG_X, FLOOR, FIG_S, false);
  // ball
  x.fillStyle = '#F08A3C'; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 7); x.fill();
  x.strokeStyle = 'rgba(21,27,66,.7)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(b.x - b.r, b.y); x.lineTo(b.x + b.r, b.y); x.moveTo(b.x, b.y - b.r); x.lineTo(b.x, b.y + b.r); x.stroke();
  x.beginPath(); x.arc(b.x - b.r * 1.35, b.y, b.r, -.7, .7); x.stroke(); x.beginPath(); x.arc(b.x + b.r * 1.35, b.y, b.r, Math.PI - .7, Math.PI + .7); x.stroke();
  // rim
  x.strokeStyle = '#E0401A'; x.lineWidth = 4; x.beginPath(); x.moveTo(RIM.a, RIM.y); x.lineTo(RIM.b + 12, RIM.y); x.stroke();
  if (H.msg) { x.font = 'italic 34px "Instrument Serif", Georgia, serif'; x.textAlign = 'center'; x.fillStyle = P.blue; x.fillText(H.msg, 300, 56); }
  if (H.left <= 0 && !H.flying) { x.font = '500 15px "Familjen Grotesk", sans-serif'; x.fillStyle = P.text; x.fillText('Press Replay for another round', 300, 84); }
}
document.addEventListener('selectstart', e => { if (H.drag) e.preventDefault(); });
hv.addEventListener('pointerdown', e => { e.preventDefault(); if (H.flying || H.left <= 0) return; const p = pos(hv, e); hv.setPointerCapture(e.pointerId); H.drag = { s: p, v: { x: 0, y: 0 } }; });
hv.addEventListener('pointermove', e => { if (!H.drag) return; const p = pos(hv, e); let vx = (H.drag.s.x - p.x) / 9, vy = (H.drag.s.y - p.y) / 9; const m = Math.hypot(vx, vy); if (m > 22) { vx *= 22 / m; vy *= 22 / m; } H.drag.v = { x: vx, y: vy }; });
hv.addEventListener('pointerup', () => { if (!H.drag) return; const v = H.drag.v; H.drag = null; if (Math.hypot(v.x, v.y) > 4) hShoot(v.x, v.y); });
hv.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (e.key === 'ArrowUp') H.aim.ang = Math.max(-85, H.aim.ang - 2); if (e.key === 'ArrowDown') H.aim.ang = Math.min(-10, H.aim.ang + 2);
  if (e.key === 'ArrowRight') H.aim.pow = Math.min(22, H.aim.pow + .4); if (e.key === 'ArrowLeft') H.aim.pow = Math.max(5, H.aim.pow - .4);
  if (e.key === ' ' || e.key === 'Enter') hShoot(Math.cos(H.aim.ang * Math.PI / 180) * H.aim.pow, Math.sin(H.aim.ang * Math.PI / 180) * H.aim.pow);
});
document.getElementById('bReplay').addEventListener('click', hReset);

/* ---------------- RALLY ---------------- */
const tv = document.getElementById('tennis'), tx = tv.getContext('2d');
let T = {};
function tReset(serve = false) { T = { p: 300, o: 300, ball: { x: 300, y: 120, vx: 1.6, vy: 3.6, z: 0 }, rally: 0, on: serve, over: false, msg: serve ? '' : 'Press Serve or tap the court', keys: {}, sp: 3.9 }; document.getElementById('tScore').textContent = 0; document.getElementById('tBest').textContent = KK.S.scores.tennis; }
function tStep() {
  if (!T.on) return;
  const b = T.ball;
  if (T.keys.L) T.p -= 9; if (T.keys.R) T.p += 9; T.p = Math.max(50, Math.min(550, T.p));
  // opponent tracks with a speed cap
  const ot = b.vy < 0 ? b.x : 300; T.o += Math.max(-5.5, Math.min(5.5, ot - T.o));
  b.x += b.vx; b.y += b.vy; b.z = Math.sin(((b.y - 40) / 360) * Math.PI) * 18;
  if (b.x < 40 || b.x > 560) { b.vx *= -1; b.x = Math.max(40, Math.min(560, b.x)); }
  if (b.vy > 0 && b.y >= 388 && b.y <= 404 && Math.abs(b.x - T.p) < 56) {
    T.rally++; T.sp = Math.min(11, T.sp * 1.06); const off = (b.x - T.p) / 56;
    b.vy = -T.sp; b.vx = off * 6 + (Math.random() - .5); document.getElementById('tScore').textContent = T.rally;
    T.msg = T.rally % 5 === 0 ? `${T.rally}! Keep it going` : '';
  }
  if (b.vy < 0 && b.y <= 52) { b.vy = T.sp; b.vx = (Math.random() - .5) * (4 + T.rally * .35); b.y = 52; }
  if (b.y > 450) { T.on = false; T.over = true; T.msg = `Rally over: ${T.rally}`; setBest('tennis', T.rally); document.getElementById('tBest').textContent = KK.S.scores.tennis; }
}
const TP_ = figPaths('swing'), TO_ = figPaths('serve');
function player(xp, y, F, flip, s) { drawFig(tx, F, xp, y, s, flip); }
function tDraw() {
  if (pf % 30 === 2) pal();
  const x = tx; x.clearRect(0, 0, 600, 440);
  x.fillStyle = P.bg; x.fillRect(0, 0, 600, 440);
  x.fillStyle = P.dark ? '#1C2C78' : '#3A6BE8'; x.fillRect(40, 20, 520, 400);
  x.strokeStyle = 'rgba(255,253,247,.9)'; x.lineWidth = 2.5; x.strokeRect(40, 20, 520, 400); x.strokeRect(90, 20, 420, 400);
  x.beginPath(); x.moveTo(90, 120); x.lineTo(510, 120); x.moveTo(90, 320); x.lineTo(510, 320); x.moveTo(300, 120); x.lineTo(300, 320); x.stroke();
  x.fillStyle = 'rgba(21,27,66,.35)'; x.fillRect(30, 222, 540, 4); x.strokeStyle = 'rgba(255,253,247,.95)'; x.lineWidth = 2; x.beginPath(); x.moveTo(30, 219); x.lineTo(570, 219); x.stroke();
  // players: opponent far (small), you near (bigger)
  player(T.o, 86, TO_, T.ball.x < T.o, .42);
  player(T.p, 432, TP_, T.ball.x < T.p, .62);
  x.globalAlpha = .18; x.fillStyle = '#FFFDF7'; x.fillRect(T.p - 56, 392, 112, 6); x.globalAlpha = 1;
  const b = T.ball;
  x.fillStyle = 'rgba(21,27,66,.3)'; x.beginPath(); x.ellipse(b.x + 4, b.y + 6, 8, 4, 0, 0, 7); x.fill();
  x.fillStyle = '#C6FF45'; x.beginPath(); x.arc(b.x, b.y - b.z, 8 + b.z / 6, 0, 7); x.fill();
  x.strokeStyle = 'rgba(21,27,66,.35)'; x.lineWidth = 1.2; x.beginPath(); x.arc(b.x - 6, b.y - b.z, 7, -.9, .9); x.stroke();
  if (T.msg) { x.font = 'italic 34px "Instrument Serif", Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#FFFDF7'; x.fillText(T.msg, 300, 206); }
}
const tMove = e => { const p = pos(tv, e); T.p = Math.max(50, Math.min(550, p.x)); };
tv.addEventListener('pointermove', tMove);
tv.addEventListener('pointerdown', e => { e.preventDefault(); tMove(e); if (!T.on) { tReset(true); } });
tv.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { T.keys.L = 1; e.preventDefault(); } if (e.key === 'ArrowRight') { T.keys.R = 1; e.preventDefault(); } if ((e.key === ' ' || e.key === 'Enter') && !T.on) { e.preventDefault(); tReset(true); } });
tv.addEventListener('keyup', e => { if (e.key === 'ArrowLeft') T.keys.L = 0; if (e.key === 'ArrowRight') T.keys.R = 0; });
document.getElementById('tReplay').addEventListener('click', () => { tReset(true); tv.focus(); });

/* ---------------- Loop: only while visible ---------------- */
let vis = false;
new IntersectionObserver(es => es.forEach(e => { vis = e.isIntersecting; }), { threshold: .05 }).observe(document.getElementById('arcade'));
function loop() { if (vis) { hStep(); tStep(); hDraw(); tDraw(); } requestAnimationFrame(loop); }
hReset(); tReset(); hDraw(); tDraw(); loop();
window.GAMES = { refresh() { hHud(); document.getElementById('tBest').textContent = KK.S.scores.tennis; } };
}
