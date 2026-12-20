/* ==========================================================================
   KHELKUD illustration kit, v2
   Proportional athlete silhouettes on one rig (tapered, muscled limb shapes),
   so every figure moves like a person. Paths work in SVG and on canvas.
   ========================================================================== */
const ART = (() => {
  const C = { sky:'#C8E4FA', blue:'#245BFF', deep:'#1642C8', lime:'#C6FF45', white:'#FFFDF7', butter:'#F5E9A8', lav:'#E8E2FF', peach:'#FFD7C8', ink:'#151B42', skin:'#9DBBFF' };
  const rad = d => d * Math.PI / 180;
  let UID = 0;
  const P = (p, a, l) => ({ x: p.x + Math.sin(rad(a)) * l, y: p.y + Math.cos(rad(a)) * l });
  const n1 = v => Math.round(v * 10) / 10;

  /* A limb: tapered capsule from a to b, widths wa→wb, with a muscle bulge on one side */
  function limb(a, b, wa, wb, bulge = 0, side = 1) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const m = { x: a.x + dx * .42, y: a.y + dy * .42 }, wm = (wa * .55 + wb * .45) / 2;
    const p1 = { x: a.x + nx * wa / 2, y: a.y + ny * wa / 2 }, p2 = { x: b.x + nx * wb / 2, y: b.y + ny * wb / 2 };
    const p3 = { x: b.x - nx * wb / 2, y: b.y - ny * wb / 2 }, p4 = { x: a.x - nx * wa / 2, y: a.y - ny * wa / 2 };
    const o1 = wm + (side > 0 ? bulge : bulge * .3), o2 = wm + (side < 0 ? bulge : bulge * .3);
    const c1 = { x: m.x + nx * o1, y: m.y + ny * o1 }, c2 = { x: m.x - nx * o2, y: m.y - ny * o2 };
    return `M${n1(p1.x)} ${n1(p1.y)}Q${n1(c1.x)} ${n1(c1.y)} ${n1(p2.x)} ${n1(p2.y)}L${n1(p3.x)} ${n1(p3.y)}Q${n1(c2.x)} ${n1(c2.y)} ${n1(p4.x)} ${n1(p4.y)}Z` + circ(a, wa / 2) + circ(b, wb / 2);
  }
  /* torso: one smooth shape from hips to shoulders */
  function torsoPath(hip, ang) {
    const ax = Math.sin(rad(180 + ang)), ay = Math.cos(rad(180 + ang)), nx = -ay, ny = ax;
    const at = (d, w) => [{ x: hip.x + ax * d + nx * w, y: hip.y + ay * d + ny * w }, { x: hip.x + ax * d - nx * w, y: hip.y + ay * d - ny * w }];
    const [h1, h2] = at(-4, 13), [w1, w2] = at(16, 10.5), [c1, c2] = at(31, 14.5), [s1, s2] = at(42.5, 13.5), [t1, t2] = at(50, 5);
    const f = p => `${n1(p.x)} ${n1(p.y)}`;
    return `M${f(h1)}Q${f(w1)} ${f(c1)}L${f(s1)}Q${f(t1)} ${f(t1)}L${f(t2)}Q${f(t2)} ${f(s2)}L${f(c2)}Q${f(w2)} ${f(h2)}Z`;
  }
  const circ = (c, r) => `M${n1(c.x - r)} ${n1(c.y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  function ellipse(c, rx, ry, rot) {
    const pts = []; for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry, r = rad(rot); pts.push(`${n1(c.x + x * Math.cos(r) - y * Math.sin(r))} ${n1(c.y + x * Math.sin(r) + y * Math.cos(r))}`); }
    return 'M' + pts.join('L') + 'Z';
  }

  /* Pose → body part paths. Angles: degrees from straight down, + = towards facing direction. */
  function rig(q) {
    const hip = { x: 0, y: q.bob || 0 };
    const neck = P(hip, 180 + q.t, 50), sh = P(hip, 180 + q.t, 45), headC = P(neck, 180 + q.t + (q.h || 0), 17);
    const leg = (th, sh2, ft) => { const k = P(hip, th, 44), an = P(k, sh2, 42), toe = P(an, ft ?? sh2 + 95, 17); return { k, an, toe, d: [limb(hip, k, 17, 11.5, 3, 1), limb(k, an, 11, 6.5, 3.2, -1), limb(an, toe, 7.5, 4.5, 0), circ(P(an, sh2 - 90, 2), 4.2)] }; };
    const arm = (u, f) => { const e = P(sh, u, 29), w = P(e, f, 26); return { e, w, hand: P(w, f, 4), d: [limb(sh, e, 11, 7.5, 2.2, 1), limb(e, w, 7.5, 5.2, 1.6, 1), circ(P(w, f, 4), 4.6)] }; };
    const far = { leg: leg(q.lb[0], q.lb[1], q.lb[2]), arm: arm(q.ab[0], q.ab[1]) };
    const near = { leg: leg(q.lf[0], q.lf[1], q.lf[2]), arm: arm(q.af[0], q.af[1]) };
    const torso = [torsoPath(hip, q.t), limb(P(neck, q.t, 4), P(neck, 180 + q.t, 6), 9, 8, 0)];
    const head = [ellipse(headC, 9.4, 11.2, q.t + (q.h || 0)), ellipse(P(headC, 180 + q.t - 90, 3.5), 8.8, 7.5, q.t)];
    return { far: [...far.leg.d, ...far.arm.d], body: [...near.leg.d, ...torso, ...head, ...near.arm.d], pts: { hip, neck, sh, headC, hand: near.arm.hand, handB: far.arm.hand, footF: near.leg.toe, footB: far.leg.toe, wrist: near.arm.w } };
  }

  /* Running gait, phase in radians: tuned to a real stride */
  function gait(ph) {
    const leg = p => { const th = 12 + 38 * Math.sin(p), fl = 30 + 82 * Math.max(0, Math.cos(p + .3)) ** 1.5; return [th, th - fl, th - fl + 100]; };
    const arm = p => { const u = -36 * Math.sin(p) - 4; return [u, u + 82 + 14 * Math.sin(p)]; };
    return { t: 10 + 2 * Math.sin(2 * ph), h: -6, bob: -4 * Math.cos(2 * ph), lf: leg(ph), lb: leg(ph + Math.PI), af: arm(ph + Math.PI), ab: arm(ph) };
  }

  const POSES = {
    shoot:  { t: -4, h: -12, bob: -14, lf: [8, -4, 80], lb: [-6, -14, 70], af: [172, 186], ab: [160, 200] },
    serve:  { t: -14, h: -18, bob: -4, lf: [18, 8, 100], lb: [-10, -40, 50], af: [176, 196], ab: [140, 150] },
    swing:  { t: 22, h: -4, bob: 6, lf: [42, 20, 110], lb: [-34, -28, 70], af: [100, 92], ab: [-30, 40] },
    smash:  { t: -12, h: -14, bob: -10, lf: [26, -10, 80], lb: [-26, -70, 30], af: [168, 222], ab: [120, 140] },
    kick:   { t: -14, h: 4, bob: 2, lf: [78, 88, 170], lb: [-4, 0, 95], af: [-80, -60], ab: [100, 120] },
    dink:   { t: 26, h: 6, bob: 12, lf: [46, 6, 100], lb: [-30, -40, 60], af: [60, 100], ab: [-20, 30] },
    swim:   { t: 84, h: -16, bob: 0, lf: [94, 100, 104], lb: [84, 76, 84], af: [176, 222], ab: [262, 266] },
    stand:  { t: 2, h: 0, bob: 0, lf: [5, 2, 95], lb: [-5, -3, 90], af: [12, 24], ab: [-10, -2] },
    cheer:  { t: 0, h: -12, bob: -6, lf: [10, 2, 95], lb: [-10, -6, 90], af: [158, 170], ab: [-158, -170] },
    stretch:{ t: 16, h: 0, bob: 4, lf: [40, 0, 95], lb: [-40, -40, 50], af: [-40, -10], ab: [40, 60] }
  };

  /* SVG figure. pose: name, a pose object, or a number (running phase). */
  /* Ponytail: swings with the stride. sway in degrees. */
  function ponytail(R, q, sway) {
    const h = R.pts.headC, tl = q.t + (q.h || 0);
    const b1 = P(h, 196 + tl, 10.5), b2 = P(h, 292 + tl, 8.5), tip = P(h, 282 + tl + sway, 34), c1 = P(h, 236 + tl + sway * .4, 26), c2 = P(h, 300 + tl + sway * .7, 22), tie = P(h, 250 + tl, 10);
    return `<path d="M${n1(b1.x)} ${n1(b1.y)}Q${n1(c1.x)} ${n1(c1.y)} ${n1(tip.x)} ${n1(tip.y)}Q${n1(c2.x)} ${n1(c2.y)} ${n1(b2.x)} ${n1(b2.y)}Z"/>${'<path d="' + circ(tie, 3.6) + '"/>'}`;
  }
  function figure({ x = 0, y = 0, s = 1, pose = 'stand', flip = false, body = 'var(--fig, #1642C8)', far = 'var(--fig2, #5C82FF)', accent = '', rot = 0, pony = false } = {}) {
    const q = typeof pose === 'number' ? gait(pose) : (typeof pose === 'string' ? POSES[pose] : pose);
    const R = rig(q);
    const footY = Math.max(R.pts.footF.y, R.pts.footB.y);
    let acc = '';
    if (pony) acc = `<g fill="${body}">${ponytail(R, q, typeof pose === 'number' ? 14 * Math.sin(pose * 2 + 1) : 0)}</g>`;
    return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${flip ? -s : s} ${s}) translate(0 ${n1(-86)})"><ellipse cx="0" cy="${n1(Math.max(86, footY) + 3)}" rx="30" ry="3.5" fill="currentColor" opacity=".12"/><g fill="${far}">${R.far.map(d => `<path d="${d}"/>`).join('')}</g><g fill="${body}">${R.body.map(d => `<path d="${d}"/>`).join('')}</g>${acc}</g>`;
  }

  /* Equipment */
  const ball = (kind, x, y, r = 10) => ({
    tennis: `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--ball, #C6FF45)"/><path d="M${x - r * .7} ${y - r * .7} q${r * .9} ${r * .7} 0 ${r * 1.4}" stroke="rgba(21,27,66,.35)" stroke-width="1.4" fill="none"/>`,
    basket: `<circle cx="${x}" cy="${y}" r="${r}" fill="#F08A3C"/><path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}M${x - r * .75} ${y - r * .66}q${r * .5} ${r * .66} 0 ${r * 1.32}M${x + r * .75} ${y - r * .66}q${-r * .5} ${r * .66} 0 ${r * 1.32}" stroke="#151B42" stroke-width="1.2" fill="none" opacity=".7"/>`,
    foot: `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFFDF7" stroke="#151B42" stroke-width="1.2"/><path d="M${x} ${y - r * .42}l${r * .4} ${r * .29}l-${r * .15} ${r * .47}h-${r * .5}l-${r * .15}-${r * .47}z" fill="#151B42"/>`,
    pickle: `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--ball, #C6FF45)"/><circle cx="${x - r * .35}" cy="${y - r * .2}" r="${r * .17}" fill="rgba(21,27,66,.35)"/><circle cx="${x + r * .3}" cy="${y - r * .35}" r="${r * .17}" fill="rgba(21,27,66,.35)"/><circle cx="${x + r * .1}" cy="${y + r * .35}" r="${r * .17}" fill="rgba(21,27,66,.35)"/>`
  }[kind]);
  const racket = (h, ang, len = 26, head = [11, 14], col = 'var(--fig,#1642C8)') => { const e = P(h, ang, len), c = P(h, ang, len + head[1]); return `<path d="M${n1(h.x)} ${n1(h.y)}L${n1(e.x)} ${n1(e.y)}" stroke="${col}" stroke-width="3" stroke-linecap="round"/><ellipse cx="${n1(c.x)}" cy="${n1(c.y)}" rx="${head[0]}" ry="${head[1]}" transform="rotate(${n1(-ang)} ${n1(c.x)} ${n1(c.y)})" fill="none" stroke="${col}" stroke-width="2.6"/>`; };
  const shuttle = (x, y, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-7 -16L7 -16L3.5 0L-3.5 0Z" fill="#FFFDF7" stroke="#151B42" stroke-width="1"/><circle cy="3.5" r="4" fill="#151B42"/></g>`;

  /* Sport scene: athlete + equipment, in a 200x200 box */
  function sportArt(k) {
    const f = (pose, opts = {}) => figure({ x: 100, y: 186, s: .98, pose, ...opts });
    const pts = pose => rig(typeof pose === 'number' ? gait(pose) : POSES[pose]).pts;
    const tx = (pt, s = .98) => ({ x: 100 + pt.x * s, y: 186 + (pt.y - 86) * s });
    let extra = '', fig = '';
    switch (k) {
      case 'futsal': fig = f('kick'); { const t = tx(pts('kick').footF); extra = ball('foot', t.x + 12, t.y - 6, 9); } break;
      case 'basketball': fig = figure({ x: 100, y: 192, s: .86, pose: 'shoot' }); { const h = pts('shoot').hand; extra = ball('basket', 100 + h.x * .86 + 2, 192 + (h.y - 86) * .86 - 11, 11); } break;
      case 'badminton': fig = f('smash'); { const t = tx(pts('smash').hand); extra = racket(t, 205, 20, [8, 10]) + shuttle(t.x - 18, 22, 160); } break;
      case 'pickleball': fig = f('dink'); { const t = tx(pts('dink').hand); extra = `<rect x="${t.x - 2}" y="${t.y - 4}" width="7" height="12" rx="2" fill="var(--fig,#1642C8)" transform="rotate(-40 ${t.x} ${t.y})"/><ellipse cx="${t.x + 14}" cy="${t.y - 10}" rx="10" ry="12" fill="var(--fig,#1642C8)" transform="rotate(-40 ${t.x + 14} ${t.y - 10})"/>` + ball('pickle', t.x + 36, t.y - 24, 6); } break;
      case 'tennis': fig = f('swing'); { const t = tx(pts('swing').hand); extra = racket(t, 95, 18, [10, 13]) + ball('tennis', t.x + 46, t.y - 6, 6); } break;
      case 'swimming': { const wv = 'M-10 112q12-7 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0'; fig = figure({ x: 94, y: 198, s: .9, pose: "swim", flip: true });
        extra = `<path d="${wv} V210 H-10Z" fill="var(--fig2,#5C82FF)" opacity=".38"/><path d="${wv}" stroke="var(--fig,#1642C8)" stroke-width="2.4" fill="none" opacity=".55"/><path d="M-10 140q12-6 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0" stroke="var(--fig,#1642C8)" stroke-width="2" fill="none" opacity=".3"/><g fill="var(--fig2,#5C82FF)"><circle cx="128" cy="102" r="3"/><circle cx="138" cy="94" r="2.2"/><circle cx="120" cy="92" r="1.8"/><circle cx="178" cy="106" r="2.4"/><circle cx="186" cy="99" r="1.6"/></g>`; } break;
      case 'running': fig = f(.8); break;
      default: fig = f('stretch');
    }
    return fig + extra;
  }
  const icon = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">${sportArt(k)}</svg>`;

  /* ---- Logo ---- */
  function mark(bg = '#245BFF', fg = '#FFFDF7', acc = '#C6FF45') {
    return `<svg class="logo__mark" viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="2" width="60" height="60" rx="18" fill="${bg}"/>
      <path d="M14 44 C 22 46, 26 40, 30 33 C 33 27, 38 25, 44 27" stroke="${fg}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M30 33 C 36 38, 38 44, 36 51" stroke="${fg}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M33 29 C 28 24, 22 24, 17 27" stroke="${fg}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="17" r="7.5" fill="${acc}"/>
      <path d="M8 34 h6 M6 40 h5" stroke="${acc}" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  const logo = (light = false) => `${mark(light ? '#FFFDF7' : '#245BFF', light ? '#245BFF' : '#FFFDF7', '#C6FF45')}<span class="logo__word">Khel<span lang="ne">कुद</span></span>`;

  /* ---- Club badges (60x60), refined line marks ---- */
  const BADGES = {
    artha: `<circle cx="30" cy="36" r="14" fill="none" stroke="currentColor" stroke-width="4"/><path d="M8 40H52M30 10v8M14 18l5 5M46 18l-5 5" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`,
    templ: `<path d="M12 24L30 12L48 24ZM16 36L30 25L44 36ZM20 48L30 37L40 48Z" fill="currentColor"/><path d="M30 5v7" stroke="currentColor" stroke-width="3"/>`,
    good: `<path d="M30 50C12 38 8 27 15 19c5-6 13-5 15 3c2-8 10-9 15-3c7 8 3 19-15 31Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>`,
    astra: `<path d="M30 6L35.5 23H53L39 33.5L44.5 51L30 40.5L15.5 51L21 33.5L7 23H24.5Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>`,
    peak: `<path d="M4 50L22 20L30 32L40 14L56 50Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>`,
    plus: `<path d="M30 14V46M14 30H46" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>`
  };
  const badge = k => `<svg viewBox="0 0 60 60" aria-hidden="true">${BADGES[k] || BADGES.plus}</svg>`;

  /* ---- Kathmandu silhouettes ---- */
  const stupa = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-70 0H70L60-10H-60Z"/><path d="M-52-10A52 46 0 0 1 52-10Z"/><rect x="-14" y="-74" width="28" height="22"/><path d="M-12-74L0-122L12-74Z"/><path d="M0-122V-134" stroke-width="3" stroke="currentColor"/></g>`;
  const pagoda = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-26" y="-40" width="52" height="40"/><path d="M-48-38L0-62L48-38Z"/><rect x="-18" y="-80" width="36" height="20"/><path d="M-38-78L0-100L38-78Z"/><rect x="-11" y="-112" width="22" height="14"/><path d="M-28-110L0-128L28-110Z"/><rect x="-1.5" y="-142" width="3" height="16"/></g>`;
  function city(w = 1600, seed = 1) {
    let g = '';
    for (let x = 0; x < w; x += 46) { const r = (Math.sin(x * 12.9898 + seed) * 43758.5453) % 1, hh = 40 + Math.abs(r) * 70, ww = 34 + Math.abs(r * 7 % 1) * 20; g += `<rect x="${x}" y="${-hh}" width="${n1(ww)}" height="${n1(hh)}"/><path d="M${x - 4} ${-hh}L${x + ww / 2} ${-hh - 14}L${x + ww + 4} ${-hh}Z"/>`; }
    g += stupa(w * .3, 0, .9) + pagoda(w * .62, 0, .8) + pagoda(w * .86, 0, .6) + pagoda(w * .08, 0, .55);
    return g;
  }
  function windows(w = 1600) { let g = ''; for (let x = 6; x < w; x += 46) for (let k = 0; k < 2; k++) if ((x * 7 + k * 13) % 5 < 2) g += `<rect x="${x + k * 12}" y="${-30 - k * 14}" width="6" height="8"/>`; return g; }
  function range(w, h, peaks, seed) {
    let d = `M0 ${h}`;
    for (let i = 0; i <= peaks; i++) { const x = i / peaks * w, py = h * (.15 + .55 * Math.abs(Math.sin(i * 1.7 + seed))); d += ` L${n1(x - w / peaks * .5)} ${n1(py + h * .25)} L${n1(x)} ${n1(py)}`; }
    return d + ` L${w} ${h} Z`;
  }
  function flags(x1, y1, x2, y2, n) {
    const cols = ['#245BFF', '#FFFDF7', '#E0401A', '#3FAA55', '#F5E9A8'];
    let out = `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 40} ${x2} ${y2}" stroke="currentColor" stroke-width="1.2" fill="none" opacity=".6"/>`;
    for (let i = 1; i < n; i++) { const t = i / n, mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 40, bx = (1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t * t * x2, by = (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t * t * y2; out += `<path class="flag" style="animation-delay:${-(i * .37) % 2}s" d="M${n1(bx - 9)} ${n1(by)}h18l-2 22h-14z" fill="${cols[i % 5]}" opacity=".9"/>`; }
    return out;
  }

  /* ---- The hero scene: Kathmandu morning, wind, a runner on the road ---- */
  function heroScene() {
    const W = 1600;
    const wind = Array.from({ length: 9 }, (_, i) => { const y = 120 + i * 52 + (i % 3) * 14, len = 160 + (i * 67) % 220; return `<path class="gust" style="animation-delay:${-i * 1.3}s;animation-duration:${6 + (i % 4)}s" d="M0 ${y} q ${len / 2} -18 ${len} 0 t ${len * .6} -6" />`; }).join('');
    const leaves = Array.from({ length: 10 }, (_, i) => `<path class="leaf" style="animation-delay:${-i * 1.1}s;animation-duration:${8 + (i % 5)}s;--ly:${80 + i * 50}px" d="M0 0 q6 -6 12 0 q-6 6 -12 0z"/>`).join('');
    const stars = Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 263) % W}" cy="${(i * 97) % 360}" r="${i % 7 ? 1 : 1.8}"/>`).join('');
    return `<svg class="scene" viewBox="0 0 ${W} 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient>
      <radialGradient id="sung"><stop offset="0" class="sun1"/><stop offset="1" class="sun2"/></radialGradient></defs>
      <rect width="${W}" height="900" fill="url(#skyg)"/>
      <g class="stars">${stars}</g>
      <g id="heroSky" transform="translate(1290 300)">
        <circle class="sun" r="220" fill="url(#sung)"/>
        <g class="sunbody"><g class="rays"><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(0)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(30)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(60)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(90)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(120)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(150)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(180)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(210)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(240)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(270)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(300)"/><rect x="-5" y="-128" width="10" height="34" rx="5" transform="rotate(330)"/></g><circle class="sun-disc" r="70"/></g>
        <g class="moonbody"><path class="moon-disc" d="M10 -64A64 64 0 1 0 64 22A52 52 0 1 1 10 -64Z"/><circle class="crater" cx="-22" cy="10" r="7"/><circle class="crater" cx="-4" cy="38" r="4.5"/><g class="twinkles"><path class="tw" style="animation-delay:0.00s" transform="translate(-150 -60) scale(0.9)" d="M0-10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2 -2 1 -10 0C-2 -1 -1 -2 0-10Z"/><path class="tw" style="animation-delay:-0.45s" transform="translate(-110 70) scale(0.6)" d="M0-10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2 -2 1 -10 0C-2 -1 -1 -2 0-10Z"/><path class="tw" style="animation-delay:-0.90s" transform="translate(120 -90) scale(0.7)" d="M0-10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2 -2 1 -10 0C-2 -1 -1 -2 0-10Z"/><path class="tw" style="animation-delay:-1.35s" transform="translate(160 40) scale(1.0)" d="M0-10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2 -2 1 -10 0C-2 -1 -1 -2 0-10Z"/><path class="tw" style="animation-delay:-1.80s" transform="translate(60 120) scale(0.5)" d="M0-10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2 -2 1 -10 0C-2 -1 -1 -2 0-10Z"/><path class="tw" style="animation-delay:-2.25s" transform="translate(-40 -140) scale(0.6)" d="M0-10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2 -2 1 -10 0C-2 -1 -1 -2 0-10Z"/><path class="tw" style="animation-delay:-2.70s" transform="translate(210 -30) scale(0.5)" d="M0-10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2 -2 1 -10 0C-2 -1 -1 -2 0-10Z"/><path class="tw" style="animation-delay:-3.15s" transform="translate(-200 20) scale(0.5)" d="M0-10C1 -2 2 -1 10 0C2 1 1 2 0 10C-1 2 -2 1 -10 0C-2 -1 -1 -2 0-10Z"/></g></g>
      </g>
      <g class="far"><g class="loopA"><path d="${range(W, 300, 9, 1)}" transform="translate(0 360)"/><path d="${range(W, 300, 9, 1)}" transform="translate(${W} 360)"/></g></g>
      <g class="snow"><g class="loopA"><path d="${range(W, 300, 9, 1)}" transform="translate(0 360)" clip-path="inset(0 0 72% 0)"/></g></g>
      <g class="mid"><g class="loopB"><path d="${range(W, 220, 14, 4)}" transform="translate(0 520)"/><path d="${range(W, 220, 14, 4)}" transform="translate(${W} 520)"/></g></g>
      <g class="town"><g class="loopC"><g transform="translate(0 760)">${city(W, 1)}</g><g transform="translate(${W} 760)">${city(W, 1)}</g><g class="win" transform="translate(0 760)">${windows(W)}</g><g class="win" transform="translate(${W} 760)">${windows(W)}</g></g></g>
      <g class="flagsline">${flags(880, 640, 1640, 560, 16)}</g>
      <rect class="road" y="760" width="${W}" height="140"/>
      <g class="lanes"><g class="loopD">${Array.from({ length: 40 }, (_, i) => `<rect x="${i * 80}" y="826" width="44" height="5" rx="2"/>`).join('')}</g></g>
      <path class="kerb" d="M0 762H${W}" />
      <g class="windlines">${wind}</g>
      <g class="leaves">${leaves}</g>
      <g id="heroRunner" transform="translate(1290 846) scale(1.3)"></g>
    </svg>`;
  }

  /* ---- Venue thumbnails: refined court plans ---- */
  function court(sport, seed = 0) {
    const bg = { futsal: '#245BFF', multisport: '#1642C8', badminton: '#7A90E8', cricket: '#C9B867', gym: '#E8A890', yoga: '#E8A890', martial: '#8A7FD0', adventure: '#5C82FF' }[sport] || '#245BFF';
    let l = '';
    if (sport === 'futsal' || sport === 'multisport') l = `<rect x="30" y="16" width="340" height="118" rx="2"/><path d="M200 16V134"/><circle cx="200" cy="75" r="22"/><path d="M30 46h30a30 30 0 0 1 0 58H30M370 46h-30a30 30 0 0 0 0 58h30"/>`;
    else if (sport === 'badminton') l = `<rect x="60" y="16" width="280" height="118"/><path d="M200 16V134M60 75H340M110 16V134M290 16V134M60 26H340M60 124H340"/>`;
    else if (sport === 'cricket') l = `<rect x="80" y="40" width="240" height="70"/><path d="M110 60v30M118 60v30M282 60v30M290 60v30M80 50H320M80 100H320"/>`;
    else l = `<path d="M150 75H250M140 55v40M260 55v40M128 62v26M272 62v26"/>`;
    const fig = sport === 'futsal' || sport === 'multisport' ? figure({ x: 120 + seed % 120, y: 118, s: .5, pose: 'kick', body: 'rgba(255,253,247,.9)', far: 'rgba(255,253,247,.55)' }) : sport === 'badminton' ? figure({ x: 150, y: 118, s: .5, pose: 'smash', body: 'rgba(255,253,247,.9)', far: 'rgba(255,253,247,.55)' }) : '';
    return `<svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="150" fill="${bg}"/><g fill="none" stroke="rgba(255,253,247,.55)" stroke-width="2.5">${l}</g>${fig}</svg>`;
  }

  /* ---- PlayForward illustration: kids at play, silhouettes ---- */
  function kids() {
    return `<svg viewBox="0 0 560 400" role="img" aria-label="Children playing football, basketball and running together">
      <rect width="560" height="400" rx="28" class="pf-bg"/>
      <circle cx="430" cy="110" r="64" class="pf-sun"/>
      <path d="M0 290 Q 140 255 280 278 T 560 268 V400 H0Z" class="pf-field"/>
      <g class="pf-flags">${flags(30, 50, 340, 44, 12)}</g>
      ${figure({ x: 120, y: 330, s: .95, pose: 'kick' })}${(() => { const f = rig(POSES.kick).pts.footF; return ball('foot', 120 + f.x * .95 + 12, 330 + (f.y - 86) * .95 - 4, 10); })()}
      ${figure({ x: 270, y: 318, s: .85, pose: 'cheer' })}
      ${figure({ x: 420, y: 330, s: .95, pose: 'shoot' })}${(() => { const h = rig(POSES.shoot).pts.hand; return ball('basket', 420 + h.x * .95 + 2, 330 + (h.y - 86) * .95 - 11, 11); })()}
      ${figure({ x: 350, y: 372, s: .7, pose: 2.2 })}
    </svg>`;
  }

  /* ---- The Run Collection: stackable medals (concept product render) ---- */
  const MEDALS = [
    { k:'electric', n:'Electric', top:'#3D6BFF', side:'#1642C8', hi:'#9DB5FF', shape:'round', mark:'bolt' },
    { k:'volt', n:'Volt', top:'#C6FF45', side:'#7FB800', hi:'#EBFFB8', shape:'hex', mark:'hex' },
    { k:'peach', n:'Peach', top:'#FFB79C', side:'#E07650', hi:'#FFE3D8', shape:'scallop', mark:'rings' },
    { k:'lilac', n:'Lilac', top:'#B9A8FF', side:'#6A4DE0', hi:'#E8E2FF', shape:'round', mark:'star' },
    { k:'butter', n:'Butter', top:'#FFE27A', side:'#D1A21C', hi:'#FFF4C4', shape:'octa', mark:'peak' },
    { k:'ink', n:'Midnight', top:'#2A3570', side:'#0D1236', hi:'#6E7BC0', shape:'scallop', mark:'km' }
  ];
  function medalShape(shape, r) {
    if (shape === 'hex' || shape === 'octa') { const n = shape === 'hex' ? 6 : 8; return 'M' + Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2 + Math.PI / n; return `${n1(Math.cos(t) * r)} ${n1(Math.sin(t) * r)}`; }).join('L') + 'Z'; }
    if (shape === 'scallop') { let d = ''; const n = 14; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r : r * .93; d += (i ? 'L' : 'M') + n1(Math.cos(t) * rr) + ' ' + n1(Math.sin(t) * rr); } return d + 'Z'; }
    return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  }
  function medalMark(m, r) {
    const st = `fill="none" stroke="${m.hi}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
    switch (m.mark) {
      case 'bolt': return `<path d="M8 -38L-18 6H4L-8 38L20 -8H-2Z" fill="${m.hi}"/>`;
      case 'hex': return `<path d="${medalShape('hex', r * .55)}" ${st}/><path d="${medalShape('hex', r * .3)}" fill="${m.hi}"/>`;
      case 'rings': return `<circle r="${r * .62}" ${st}/><circle r="${r * .38}" ${st}/><circle r="${r * .14}" fill="${m.hi}"/>`;
      case 'star': return `<path d="M0 -40L11 -12L41 -12L17 6L26 36L0 18L-26 36L-17 6L-41 -12L-11 -12Z" fill="${m.hi}"/>`;
      case 'peak': return `<path d="M-42 22L-14 -18L0 0L16 -30L44 22Z" fill="${m.hi}"/><path d="M16 -30L24 -16L10 -12Z" fill="#fff" opacity=".8"/>`;
      case 'km': return `<text y="12" text-anchor="middle" font-family="Archivo Black, sans-serif" font-size="34" fill="${m.hi}">KM</text><circle r="${r * .68}" ${st} stroke-dasharray="3 9"/>`;
    }
    return '';
  }
  /* One medal puck in 3/4 view. cx,cy = centre of top face; r = radius; h = thickness */
  function medal(m, cx, cy, r = 70, h = 18, opts = {}) {
    const sy = .42, shape = medalShape(m.shape, r), id = 'md' + m.k + (opts.id || '') + '_' + (++UID);
    let side = '';
    for (let k = h; k > 0; k -= 2) side += `<path d="${shape}" transform="translate(0 ${k / sy})" fill="${k > h * .8 ? m.side : `url(#${id}s)`}"/>`;
    const pegs = opts.pegs === false ? '' : [0, 120, 240].map(t => { const px = Math.cos(rad(t - 90)) * r * .62, py = Math.sin(rad(t - 90)) * r * .62; return `<g transform="translate(${n1(px)} ${n1(py)})"><ellipse rx="9" ry="9" transform="translate(0 ${10 / sy * .5})" fill="${m.side}"/><ellipse rx="9" ry="9" fill="${m.hi}"/></g>`; }).join('');
    const tab = opts.tab === false ? '' : `<g transform="translate(0 ${-r - 2})"><rect x="-22" y="-26" width="44" height="34" rx="12" fill="${m.side}" transform="translate(0 ${h / sy})"/><rect x="-22" y="-26" width="44" height="34" rx="12" fill="${m.top}"/><rect x="-13" y="-18" width="26" height="9" rx="4.5" fill="${m.side}"/></g>`;
    return `<g transform="translate(${cx} ${cy})" class="medal ${opts.cls || ''}" style="${opts.style || ''}">
      <defs><linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="${m.side}"/><stop offset=".45" stop-color="${m.top}" stop-opacity=".85"/><stop offset="1" stop-color="${m.side}"/></linearGradient>
      <radialGradient id="${id}t" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${m.hi}"/><stop offset=".45" stop-color="${m.top}"/><stop offset="1" stop-color="${m.side}"/></radialGradient></defs>
      <g transform="scale(1 ${sy})">${tab}${side}<path d="${shape}" fill="url(#${id}t)"/><path d="${medalShape(m.shape, r * .86)}" fill="none" stroke="${m.hi}" stroke-opacity=".55" stroke-width="2.5"/><g>${medalMark(m, r)}</g>${pegs}</g>
    </g>`;
  }
  /* Assembled collectible: a stacked tower on a plinth */
  function medalTower(n = 6) {
    const base = 440; let g = `<ellipse cx="0" cy="${base + 52}" rx="170" ry="26" fill="#000" opacity=".35" filter="url(#mblur)"/>`;
    g += `<path d="M-130 ${base} V${base + 30} A130 46 0 0 0 130 ${base + 30} V${base} Z" fill="#0D1236"/><ellipse cx="0" cy="${base}" rx="130" ry="46" fill="#24306A"/><ellipse cx="0" cy="${base}" rx="104" ry="36" fill="none" stroke="#4A5AA8" stroke-width="2" stroke-dasharray="4 6"/><text x="0" y="${base + 62}" text-anchor="middle" font-family="Familjen Grotesk, sans-serif" font-weight="700" font-size="13" letter-spacing="3" fill="#6E7BC0">THE RUN COLLECTION</text>`;
    for (let i = 0; i < n; i++) { const m = MEDALS[i % MEDALS.length]; g += medal(m, (i % 2 ? 3 : -3), base - 30 - i * 46, 86, 18, { id: 't' + i, tab: false, pegs: false, cls: 'stackin', style: `--i:${i}` }); }
    const top = base - 30 - n * 46 + 8;
    g += `<g class="stackin" style="--i:${n}"><ellipse cx="0" cy="${top + 10}" rx="34" ry="14" fill="#7FB800"/><ellipse cx="0" cy="${top}" rx="34" ry="14" fill="#C6FF45"/><path d="M-34 ${top} V${top + 10} A34 14 0 0 0 34 ${top + 10} V${top}" fill="#9BD400"/><ellipse cx="0" cy="${top}" rx="34" ry="14" fill="#DFFF8F"/><circle cx="0" cy="${top - 26}" r="22" fill="#C6FF45"/><circle cx="-7" cy="${top - 33}" r="7" fill="#fff" opacity=".6"/></g>`;
    return g;
  }
  function runCollection() {
    return `<svg viewBox="-260 -20 520 560" class="rc-svg" role="img" aria-label="Concept render: six colourful medals stacked into one tower on a Khelkud plinth">
      <defs><filter id="mblur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
      <radialGradient id="rcspot" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#3D6BFF" stop-opacity=".55"/><stop offset="1" stop-color="#3D6BFF" stop-opacity="0"/></radialGradient></defs>
      <circle cx="0" cy="220" r="250" fill="url(#rcspot)"/>
      ${medalTower(6)}
    </svg>`;
  }
  function medalSolo(m) { return `<svg viewBox="-110 -110 220 200" aria-hidden="true">${medal(m, 0, 10, 76, 18, { id: 's' })}</svg>`; }
  function medalCloseup() {
    const a = MEDALS[1], b = MEDALS[0], c = MEDALS[3], r = 80, sy = .42;
    const guides = [0, 120, 240].map(t => { const px = n1(Math.cos(rad(t - 90)) * r * .62), py = n1(Math.sin(rad(t - 90)) * r * .62 * sy); return `<path d="M${px} ${150 + py} V${py + 20}" stroke="#C6FF45" stroke-width="1.6" stroke-dasharray="3 5" opacity=".8"/>`; }).join('');
    return `<svg viewBox="-130 -80 260 290" aria-hidden="true" class="exploded">${guides}
      ${medal(b, 0, 150, r, 18, { id: 'xb', tab: false })}
      <g class="hoverup">${medal(a, 0, 64, r, 18, { id: 'xa', tab: false })}</g>
      <g class="hoverup hoverup--2">${medal(c, 0, -24, r, 18, { id: 'xc', tab: false, pegs: false })}</g></svg>`;
  }

  /* ---- Event key art: photo-style duotone scenes (placeholders for real photography) ---- */
  function eventArt(ev) {
    const A = ev.art || {}, tones = {
      dawn: ['#FFB79C', '#FFE9C9', '#245BFF', '#1642C8'], night: ['#0D1236', '#2A3570', '#C6FF45', '#6E8FFF'], day: ['#9DCBFF', '#E6F3FF', '#1642C8', '#245BFF'], warm: ['#F5C36B', '#FFE9BF', '#7A3F12', '#B5641E'],
      lime: ['#C6FF45', '#EBFFB8', '#1642C8', '#245BFF'], peach: ['#FFD7C8', '#FFF1EA', '#151B42', '#3D4A8E'], blue: ['#245BFF', '#5C82FF', '#FFFDF7', '#C6FF45'], ink: ['#151B42', '#2A3570', '#C6FF45', '#8EA9FF']
    }[A.tone || 'day'];
    const [s1, s2, f1, f2] = tones, id = 'ea' + ev.id + '_' + (++UID);
    let scene = '';
    if (A.k === 'run') {
      const n = A.n || 4;
      scene = `<path d="M0 230 L120 170 L190 200 L290 140 L380 190 L480 150 L600 210 V300 H0Z" fill="${f2}" opacity=".35"/>
        <path d="M-20 300 C 160 250, 330 250, 620 230 V300Z" fill="${f2}" opacity=".55"/>
        ${Array.from({ length: n }, (_, i) => figure({ x: 130 + i * 70 + (i % 2) * 18, y: 262 + (i % 3) * 6, s: .62 + (i % 3) * .06, pose: i * 1.7 + .6, body: f1, far: f2 })).join('')}
        ${A.tone === 'night' ? Array.from({ length: 18 }, (_, i) => `<circle cx="${(i * 97) % 600}" cy="${(i * 53) % 120}" r="1.6" fill="#fff" opacity=".7"/>`).join('') + `<circle cx="500" cy="60" r="26" fill="#E8E2FF" opacity=".9"/>` : `<circle cx="480" cy="80" r="40" fill="#fff" opacity=".55"/>`}`;
    } else {
      scene = `<path d="M60 300 L150 150 H450 L540 300Z" fill="${f2}" opacity=".28"/><path d="M150 150 H450 M100 225 H500 M300 150 V300" stroke="${s2}" stroke-width="3" opacity=".9"/><path d="M95 232 H505" stroke="${f1}" stroke-width="6"/><path d="M95 232 V214 M505 232 V214" stroke="${f1}" stroke-width="4"/>
        ${figure({ x: 210, y: 270, s: .8, pose: 'dink', body: f1, far: f2 })}${figure({ x: 400, y: 214, s: .55, pose: 'swing', body: f1, far: f2, flip: true })}${figure({ x: 470, y: 290, s: .9, pose: 'swing', body: f1, far: f2, flip: true })}
        <circle cx="318" cy="150" r="7" fill="#C6FF45" stroke="${f1}" stroke-width="2"/>`;
    }
    return `<svg viewBox="0 0 600 300" preserveAspectRatio="xMidYMid slice" class="evart" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
      <filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .14 0"/></filter></defs>
      <rect width="600" height="300" fill="url(#${id})"/>${scene}<rect width="600" height="300" filter="url(#${id}n)"/></svg>`;
  }

  return { MEDALS, medal, medalSolo, medalCloseup, runCollection, eventArt, C, rig, gait, POSES, figure, ball, racket, shuttle, icon, sportArt, mark, logo, badge, stupa, pagoda, city, heroScene, court, kids, flags, limb };
})();
