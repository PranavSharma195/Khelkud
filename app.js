/* ==========================================================================
   KHELKUD app: one shared state, every feature reads and writes it, so a
   booking, a joined game or a club shows up everywhere at once.
   ========================================================================== */
{
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const rs = n => 'Rs. ' + Math.round(n).toLocaleString('en-IN');
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (n, base = new Date()) => { const d = new Date(base); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const niceDate = d => `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
const hr = h => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`;
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- State ---------------- */
const KEY = 'khelkud.v1';
const BLANK = () => ({ user:null, bookings:[], games:[], hosted:[], clubs:[], events:[], saved:[], scores:{ hoops:0, tennis:0 }, ach:[], notes:[], log:[], enquiries:[], unread:0, member:null });
let S;
try { S = Object.assign(BLANK(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { S = BLANK(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
window.KK = { get S() { return S; }, save, toast, notify, checkAch, rs };
window.allGames = () => [...S.hosted, ...DEMO_GAMES];

/* ---------------- Feedback: toasts, notifications, confetti ---------------- */
function toast(title, text = '', ic = '✓', kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  text = String(text).replace(/^\s*·\s*/, '');
  t.innerHTML = `<div class="ic">${esc(ic)}</div><div><b>${esc(title)}</b>${text ? `<small>${esc(text)}</small>` : ''}</div>`;
  const box = $('#toasts'); box.append(t); while (box.children.length > 2) box.firstElementChild.remove();
  setTimeout(() => t.remove(), 4200);
}
function notify(text) {
  S.notes.unshift({ text, at: Date.now() }); S.notes = S.notes.slice(0, 30); S.unread++; save(); renderBell();
}
function renderBell() {
  const c = $('#bellCount'); c.hidden = !S.unread; c.textContent = S.unread;
  $('#notifList').innerHTML = S.notes.length ? S.notes.map(n => `<li>${esc(n.text)}<time>${new Date(n.at).toLocaleString()}</time></li>`).join('') : '<li>Nothing yet. Join a game or book a court and updates land here.</li>';
}
function confetti() {
  if (reduced) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight; document.body.append(c);
  const x = c.getContext('2d'), cols = ['#C6FF45','#245BFF','#F5E9A8','#E8E2FF','#FFD7C8','#151B42'];
  const P = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * .6, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, r: Math.random() * 6 + 4, c: cols[Math.random() * 6 | 0], a: Math.random() * 6 }));
  let n = 0;
  (function step() { x.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if (++n < 110) requestAnimationFrame(step); else c.remove(); })();
}
function checkAch() {
  ACH.forEach(a => {
    const [cur, goal] = a.t(S);
    if (cur >= goal && !S.ach.includes(a.k)) {
      S.ach.push(a.k); save();
      setTimeout(() => { toast('Achievement unlocked: ' + a.n, ' · stamped in your passport', a.ic, 'tach'); confetti(); }, 350);
      notify('Achievement unlocked: ' + a.n);
    }
  });
}
function logAct(kind, text) { S.log.push({ kind, text, at: Date.now() }); save(); }

/* ---------------- Layer: drawers & modals ---------------- */
let lastFocus = null;
function openLayer(html, type = 'drawer', label = 'Details') {
  lastFocus = document.activeElement;
  $('#layer').innerHTML = `<div class="scrim" data-close></div><div class="${type}" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div>`;
  const box = $('#layer').lastElementChild;
  setTimeout(() => (box.querySelector('[autofocus],input,button') || box).focus(), 30);
  document.body.style.overflow = 'hidden';
  return box;
}
function closeLayer() { $('#layer').innerHTML = ''; document.body.style.overflow = ''; lastFocus?.focus?.(); }
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeLayer(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#layer').innerHTML) closeLayer(); });
const head = t => `<div class="drawer__h"><span class="mono">${esc(t)}</span><button class="x" data-close aria-label="Close">×</button></div>`;

/* ---------------- Router ---------------- */
const PAGES = ['home','explore','games','run','passport','community','playforward','events','membership','me','partners'];
const SPORTS_PAGES = ['explore','games','run','passport','community','playforward','partners'];
const RENDER = {};
function route() {
  if ($('#layer').innerHTML) { $('#layer').innerHTML = ''; document.body.style.overflow = ''; }
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  let page = PAGES.includes(h) ? h : null, target = null;
  if (!page) { target = document.getElementById(h); page = target?.closest('[data-page]')?.dataset.page || 'home'; }
  $$('[data-page]').forEach(p => p.classList.toggle('is-on', p.dataset.page === page));
  $$('.nav__links > a, .mobbar a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + page ? 'page' : 'false'));
  $('#mobSports').classList.toggle('on', !['home','explore','events','me'].includes(page));
  RENDER[page]?.();
  if (target) setTimeout(() => target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }), 60);
  else window.scrollTo(0, 0);
  $('#notif').hidden = true;
  setTimeout(reveal, 50);
  document.dispatchEvent(new CustomEvent('kk:page', { detail: page }));
}
addEventListener('hashchange', route);

let io;
function reveal() {
  io ??= new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.rv:not(.in)').forEach(el => io.observe(el));
}

/* ---------------- Venues helpers ---------------- */
const vPrice = v => {
  const p = v.pricing, band = b => typeof b === 'number' ? { min: b, max: b } : b;
  if (p.mode === 'slots') { const bs = ['morning','afternoon','evening'].map(k => band(p[k])).filter(Boolean); return { min: Math.min(...bs.map(b => b.min)), max: Math.max(...bs.map(b => b.max)), unit: '/ hr', exact: !!p.exact }; }
  if (p.mode === 'membership') return { min: p.monthly.min, max: p.monthly.max, unit: '/ month', member: true };
  return { min: p.hourly?.min || 0, max: p.hourly?.max || 0, unit: '/ hr', pkg: true };
};
const priceText = v => { const p = vPrice(v); return p.min === p.max ? `${rs(p.min)} ${p.unit}` : `${rs(p.min)}–${p.max.toLocaleString('en-IN')} ${p.unit}`; };
const bandRate = (v, h) => { const p = v.pricing; if (p.mode !== 'slots') return vPrice(v).min; const b = p[h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening']; return typeof b === 'number' ? b : b.max; };
const indoor = v => /indoor|hall/i.test(v.surface + v.amenities.join()) || v.sports.some(s => ['gym','yoga','martial'].includes(s));
const tierOf = v => (v.courts >= 2 || v.sports.length >= 3 || v.amenities.length >= 5) ? 'plus' : 'play';
const hoursOf = v => [parseInt(v.hours.open), parseInt(v.hours.close)];
const sportsOfVenue = v => [...new Set(v.sports.map(SPORT_OF_VENUE))];
const venueSport = v => v.sports[0];
const isBooked = (v, date, h) => S.bookings.some(b => b.venue === v.id && b.date === date && b.hours.includes(h) && b.status !== 'cancelled') ? 'you' : (hash(v.id + date + h) % 4 === 0 ? 'demo' : '');
const freeSlotsToday = v => { const [o, c] = hoursOf(v), d = iso(new Date()), now = new Date().getHours(); let n = 0; for (let h = Math.max(o, now + 1); h < c; h++) if (!isBooked(v, d, h)) n++; return n; };

/* ======================================================================
   HOME
   ====================================================================== */
function initStatic() {
  $('#navLogo').innerHTML = ART.logo(); $('#footLogo').innerHTML = ART.logo(true);
  $('#heroScene').innerHTML = ART.heroScene();
  const star = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0l2.6 7.4L20 10l-7.4 2.6L10 20l-2.6-7.4L0 10l7.4-2.6z"/></svg>';
  const m = MARQUEE.map(t => `<span>${esc(t)}</span>${star}`).join('');
  $('#marq').innerHTML = m + m;
  $('#pfTeaserArt').innerHTML = ART.kids();
  $('#pfArt').innerHTML = ART.kids();
  $('#qsSport').innerHTML = `<option value="">Any sport</option>` + SPORTS.map(s => `<option value="${s.k}">${s.n}</option>`).join('');
  $('#qsDate').value = iso(new Date()); $('#qsDate').min = iso(new Date());
  $('#quickSearch').addEventListener('submit', e => {
    e.preventDefault();
    F.sport = $('#qsSport').value; F.areas = new Set($('#qsArea').value ? [$('#qsArea').value] : []); F.date = $('#qsDate').value;
    location.hash = F.sport === 'running' ? 'run' : 'explore';
  });
  // run teaser
  const TP = 'M30 250 C 120 250, 130 70, 240 90 S 380 250, 490 80';
  $('#runTeaser').innerHTML = `<svg viewBox="-10 0 540 300" role="img" aria-label="A winding road with five running-club stops and a runner on it" class="tease"><path d="${TP}" class="tk1" stroke-width="46" fill="none" stroke-linecap="round"/><path d="${TP}" stroke="rgba(255,253,247,.7)" stroke-width="2" fill="none" stroke-dasharray="12 12"/><path id="teasePath" d="${TP}" fill="none" stroke="none"/><g id="teaseStops"></g><g id="teaseRunner"></g></svg>`;
  { const tp = $('#teasePath'), L = tp.getTotalLength(); $('#teaseStops').innerHTML = CLUBS.map((c, i) => { const q = tp.getPointAtLength(L * (.06 + i * .22)); return `<circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="12" fill="${c.col}" stroke="var(--paper)" stroke-width="5"><title>${esc(c.n)}</title></circle>`; }).join(''); }
  // splitter
  $('#spVenue').innerHTML = VENUES.filter(v => v.pricing.mode === 'slots').map(v => `<option value="${v.id}">${esc(v.name)} · ${esc(v.city)}</option>`).join('') + '<option value="">Somewhere else (type a rate)</option>';
  $('#spVenue').addEventListener('change', () => { const v = VENUES.find(x => x.id === $('#spVenue').value); if (v) $('#spRate').value = bandRate(v, 18); split(); });
  ['spRate','spPlayers'].forEach(id => $('#' + id).addEventListener('input', split));
  $('#spBook').addEventListener('click', e => { const v = VENUES.find(x => x.id === $('#spVenue').value); if (v) { e.preventDefault(); openVenue(v.id, { players: +$('#spPlayers').value }); } });
  $('#spRate').value = bandRate(VENUES[0], 18);
  split();
}
document.addEventListener('click', e => {
  const st = e.target.closest('[data-st]'); if (!st) return;
  const o = document.getElementById(st.dataset.st); const lim = st.dataset.st === 'spHours' ? [1, 6] : [1, 20];
  o.textContent = Math.min(lim[1], Math.max(lim[0], +o.textContent + +st.dataset.d)); o.dispatchEvent(new Event('change', { bubbles: true }));
  if (st.dataset.st === 'spHours') split();
});
const person = (i, me) => `<svg viewBox="-40 -172 80 180" style="animation-delay:${i * 30}ms"${me ? ' class="me"' : ''}>${ART.figure({ pose: ['stand','cheer','stand','stretch'][i % 4], s: .95, flip: i % 2 === 1 })}</svg>`;
function split() {
  const rate = Math.max(0, +$('#spRate').value || 0), h = +$('#spHours').textContent, n = +$('#spPlayers').value;
  const tot = rate * h, each = Math.ceil(tot / n);
  $('#spPlayersOut').textContent = n;
  $('#spEach').textContent = rs(each);
  $('#spTotal').textContent = `${rs(tot)} total · ${h} hr${h > 1 ? 's' : ''} · ${n} players`;
  $('#spPeople').innerHTML = Array.from({ length: n }, (_, i) => person(i, i === 0)).join('');
}

let selSport = 'futsal';
RENDER.home = () => {
  $('#sportGrid').innerHTML = SPORTS.map(s => `<button class="sport" type="button" data-sport="${s.k}" aria-pressed="${s.k === selSport}" style="--tile:${s.bg}"><span class="sport__tag">${esc(s.tag)}</span>${ART.icon(s.k)}<b>${s.n}</b></button>`).join('');
  sportPanel();
  // tiers
  $('#tierCards').innerHTML = TIERS.map(t => `<button class="tier ${t.k === selTier ? 'on' : ''}" type="button" data-tier="${t.k}" aria-pressed="${t.k === selTier}"><span class="chunk">${esc(t.sub)}</span><h3>${t.n}</h3><ul>${t.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul><div class="tier-ex">${esc(t.ex)}</div></button>`).join('');
  tierList();
  $('#homeEvents').innerHTML = HOME_EVENTS.map(id => eventCard(EVENT[id], true)).join('');
  $('#homeGameCards').innerHTML = allGames().filter(g => spotsLeft(g) > 0).slice(0, 3).map(gameCard).join('');
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sport]'); if (!b) return;
  selSport = b.dataset.sport;
  $$('[data-sport]').forEach(x => x.setAttribute('aria-pressed', x === b));
  sportPanel();
});
function sportPanel() {
  const s = SPORT[selSport];
  const vs = VENUES.filter(v => sportsOfVenue(v).includes(s.k)), gs = allGames().filter(g => g.sport === s.k);
  const clubs = s.k === 'running' ? CLUBS.length : 0;
  $('#sportPanel').innerHTML = `<div><h3 class="h-m" style="margin:0 0 8px">${s.n}</h3><p style="margin:0 0 16px;color:var(--muted)">${esc(s.tag)}</p>
    <a class="btn btn--sm" href="#${s.k === 'running' ? 'run' : 'explore'}" data-go-sport="${s.k}">${s.k === 'running' ? 'See running clubs' : 'Explore ' + s.n.toLowerCase()}</a></div>
    <div><div class="big">${vs.length}</div>listed venues${vs.length ? '' : '<br><small>Onboarding now</small>'}</div>
    <div><div class="big">${gs.length}</div>open games <small>(demo)</small></div>
    <div><div class="big">${clubs || (vs.length ? Math.min(9, vs.filter(v => v.amenities.some(a => /coach|train/i.test(a))).length) : 0)}</div>${clubs ? 'running clubs' : 'with coaching'}</div>`;
}
document.addEventListener('click', e => { const a = e.target.closest('[data-go-sport]'); if (a) { F.sport = a.dataset.goSport; } });

let selTier = 'play';
document.addEventListener('click', e => { const b = e.target.closest('[data-tier]'); if (!b) return; selTier = b.dataset.tier; $$('[data-tier]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); tierList(); });
function tierList() {
  const vs = VENUES.filter(v => tierOf(v) === selTier);
  $('#tierList').innerHTML = vs.length ? vs.slice(0, 8).map(v => `<button type="button" data-venue="${v.id}"><b>${esc(v.name)}</b><span>${esc(v.area)} · ${v.sports.join(', ')}</span></button>`).join('') + (vs.length > 8 ? `<button type="button" onclick="location.hash='explore'"><b>+${vs.length - 8} more</b><span>See them all in Explore</span></button>` : '')
    : `<div class="empty" style="grid-column:1/-1;border-color:#C6FF45;color:#C8E4FA">${ART.icon('more')}<b>Elite partners are onboarding.</b><span>Run a premium club? <a href="#venue-partners" style="color:#C6FF45">List it with us</a>.</span></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-venue]'); if (b) openVenue(b.dataset.venue); });

/* ======================================================================
   EXPLORE
   ====================================================================== */
const F = { sport:'', areas:new Set(), price:2000, amen:new Set(), io:'', date:iso(new Date()), time:'' };
const AMEN = [['Parking', /parking/i], ['Changing rooms', /changing/i], ['Cafe', /cafe/i], ['Showers', /shower/i], ['Coaching', /coach|training/i], ['Equipment hire', /rental|equipment/i]];
const TIMES = [['Morning', 6, 12], ['Afternoon', 12, 17], ['Evening', 17, 22]];
let view = 'list';
function filtered() {
  return VENUES.filter(v => {
    if (F.sport && !sportsOfVenue(v).includes(F.sport)) return false;
    if (F.areas.size && !F.areas.has(v.city)) return false;
    if (F.price < 2000 && !vPrice(v).member && vPrice(v).min > F.price) return false;
    for (const a of F.amen) { const re = AMEN.find(x => x[0] === a)[1]; if (!v.amenities.some(x => re.test(x))) return false; }
    if (F.io && (F.io === 'Indoor') !== indoor(v)) return false;
    if (F.date && (v.hours.closedDays || []).includes(parseISO(F.date).getDay())) return false;
    if (F.time) { const [, a, b] = TIMES.find(t => t[0] === F.time), [o, c] = hoursOf(v); if (c <= a || o >= b) return false; }
    return true;
  });
}
function chips(id, items, isOn, on) {
  $('#' + id).innerHTML = items.map(([k, n]) => `<button type="button" class="chip" aria-pressed="${isOn(k)}" data-k="${esc(k)}">${esc(n)}</button>`).join('');
  $('#' + id).onclick = e => { const b = e.target.closest('.chip'); if (b) { on(b.dataset.k); RENDER.explore(); } };
}
RENDER.explore = () => {
  chips('fSport', [['', 'All'], ...SPORTS.filter(s => s.k !== 'running').map(s => [s.k, s.n])], k => F.sport === k, k => F.sport = k);
  chips('fArea', AREAS.map(a => [a.k, a.n]), k => F.areas.has(k), k => F.areas.has(k) ? F.areas.delete(k) : F.areas.add(k));
  chips('fAmen', AMEN.map(a => [a[0], a[0]]), k => F.amen.has(k), k => F.amen.has(k) ? F.amen.delete(k) : F.amen.add(k));
  chips('fIO', [['', 'Either'], ['Indoor', 'Indoor'], ['Outdoor', 'Outdoor']], k => F.io === k, k => F.io = k);
  chips('fTime', [['', 'Any'], ...TIMES.map(t => [t[0], t[0]])], k => F.time === k, k => F.time = k);
  $('#fPrice').value = F.price; $('#fPriceOut').textContent = F.price >= 2000 ? 'Any' : rs(F.price);
  $('#fDate').value = F.date; $('#fDate').min = iso(new Date());
  const list = filtered();
  $('#resCount').textContent = list.length;
  const s = F.sport && SPORT[F.sport];
  const gs = s ? allGames().filter(g => g.sport === s.k && spotsLeft(g) > 0) : [];
  $('#sportExtra').innerHTML = s && !list.length && !s.vs.length ? `<div class="empty" style="margin-bottom:18px">${ART.icon(s.k)}<h3 class="chunk h-s blue" style="margin:0">No ${s.n.toLowerCase()} venues listed yet</h3><p style="margin:0;max-width:46ch">We only list venues we can verify. ${gs.length ? 'But people are already playing:' : 'Know a good one?'}</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${gs.length ? `<a class="btn btn--sm" href="#games" data-gsport="${s.k}">See ${gs.length} open ${s.n.toLowerCase()} game${gs.length > 1 ? 's' : ''}</a>` : ''}<a class="btn btn--white btn--sm" href="#venue-partners">Suggest a venue</a></div></div>`
    : (s && gs.length ? `<p style="margin:0 0 14px"><a href="#games" data-gsport="${s.k}" style="font-weight:800;color:#245BFF">${gs.length} open ${s.n.toLowerCase()} game${gs.length > 1 ? 's' : ''} need players →</a></p>` : '');
  $('#venueList').innerHTML = list.map(venueCard).join('') || (s && !s.vs.length ? '' : `<div class="empty" style="grid-column:1/-1">${ART.icon('more')}<b>Nothing matches all of that.</b><button class="btn btn--sm" type="button" onclick="document.getElementById('fReset').click()">Clear filters</button></div>`);
  $('#venueList').hidden = view !== 'list'; $('#venueMap').hidden = view !== 'map';
  if (view === 'map') drawMap(list);
};
document.addEventListener('click', e => { const a = e.target.closest('[data-gsport]'); if (a) G.sport = a.dataset.gsport; });
$('#fPrice').addEventListener('input', e => { F.price = +e.target.value; RENDER.explore(); });
$('#fDate').addEventListener('change', e => { F.date = e.target.value || iso(new Date()); RENDER.explore(); });
$('#fReset').addEventListener('click', () => { Object.assign(F, { sport:'', areas:new Set(), price:2000, amen:new Set(), io:'', date:iso(new Date()), time:'' }); RENDER.explore(); });
$('#fToggle').addEventListener('click', e => { const o = $('#filters').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', o); });
$('#vList').addEventListener('click', () => { view = 'list'; $('#vList').setAttribute('aria-pressed', true); $('#vMap').setAttribute('aria-pressed', false); RENDER.explore(); });
$('#vMap').addEventListener('click', () => { view = 'map'; $('#vMap').setAttribute('aria-pressed', true); $('#vList').setAttribute('aria-pressed', false); RENDER.explore(); });

function venueCard(v) {
  const free = freeSlotsToday(v), saved = S.saved.includes(v.id);
  return `<article class="vcard"><div class="vcard__img">${ART.court(venueSport(v), hash(v.id))}<span class="tag tag--lime">${tierOf(v) === 'plus' ? 'Plus' : 'Play'}</span><button class="save" type="button" data-save="${v.id}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from saved' : 'Save venue'}"><svg width="18" height="18" viewBox="0 0 24 24" fill="${saved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.4"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/></svg></button></div>
    <div class="vcard__b"><h3>${esc(v.name)}</h3><div class="where">${esc(v.area)}, ${esc(v.city)} · ${indoor(v) ? 'Indoor' : 'Outdoor'}</div>
    <div class="am">${v.sports.map(s => `<span style="background:#C6FF45;color:#151B42">${esc(s)}</span>`).join('')}${v.amenities.slice(0, 3).map(a => `<span>${esc(a)}</span>`).join('')}</div>
    ${vPrice(v).member ? '<span class="avail" style="background:#E8E2FF">Membership · trial on request</span>' : `<span class="avail">${free} slots free today · demo</span>`}
    <div class="vcard__f"><div class="price">${priceText(v)}<small>${vPrice(v).exact ? 'Published rate' : 'Indicative rate'} · No reviews yet</small></div><button class="btn btn--sm" type="button" data-venue="${v.id}">Book</button></div></div></article>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const id = b.dataset.save, i = S.saved.indexOf(id);
  if (i >= 0) S.saved.splice(i, 1); else { S.saved.push(id); toast('Saved', ' · find it on your dashboard', '♥'); }
  save(); const pg = $('[data-page].is-on').dataset.page; RENDER[pg]?.();
});

/* Map: stylised Kathmandu Valley, real coordinates projected */
const proj = (lat, lng) => [(lng - 85.22) / .23 * 1000, (27.78 - lat) / .16 * 700];
function drawMap(list) {
  const pins = list.map(v => { const [x, y] = proj(v.lat, v.lng); return `<g class="pin" tabindex="0" role="button" data-venue="${v.id}" aria-label="${esc(v.name)}, ${esc(v.area)}" data-tip="${esc(v.name)}|${esc(v.area)}|${esc(priceText(v))}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><path d="M0 0 C -14 -18, -14 -34, 0 -34 C 14 -34, 14 -18, 0 0Z" fill="${tierOf(v) === 'plus' ? '#C6FF45' : '#245BFF'}" stroke="#151B42" stroke-width="2.5"/><circle class="dot" cx="0" cy="-22" r="6" fill="#FFFDF7"/></g>`; }).join('');
  const lab = (t, lat, lng, s = 22) => { const [x, y] = proj(lat, lng); return `<text x="${x}" y="${y}" text-anchor="middle" font-family="Archivo Black" font-size="${s}" fill="#1642C8" opacity=".55">${t}</text>`; };
  const [cx, cy] = proj(27.705, 85.322);
  const river = [[27.78, 85.40], [27.74, 85.37], [27.71, 85.345], [27.69, 85.31], [27.665, 85.29], [27.62, 85.27]].map(p => proj(...p).map(n => n.toFixed(0)).join(' '));
  $('#venueMap').innerHTML = `<svg viewBox="0 0 1000 700" role="img" aria-label="Map of Kathmandu Valley with ${list.length} venue pins">
    <rect width="1000" height="700" fill="#C8E4FA"/>
    <path d="M0 0 H1000 V90 C 820 140, 700 40, 520 80 S 200 40, 0 120Z" fill="#B5D8F6"/><path d="M0 700 V600 C 200 560, 420 660, 600 610 S 900 580, 1000 640 V700Z" fill="#B5D8F6"/>
    <path d="M0 0 H1000 V50 C 820 90, 700 10, 520 40 S 200 10, 0 70Z" fill="#9CC6EE"/>
    <text x="40" y="40" font-family="Space Mono" font-size="14" fill="#1642C8">SHIVAPURI HILLS ▲</text><text x="700" y="680" font-family="Space Mono" font-size="14" fill="#1642C8">PHULCHOWKI ▲</text>
    <path d="M${river.join(' L')}" stroke="#245BFF" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>
    <ellipse cx="${cx}" cy="${cy}" rx="200" ry="150" fill="none" stroke="#FFFDF7" stroke-width="12"/><ellipse cx="${cx}" cy="${cy}" rx="200" ry="150" fill="none" stroke="#1642C8" stroke-width="2" stroke-dasharray="10 8"/>
    <text x="${cx + 140}" y="${cy - 150}" font-family="Space Mono" font-size="13" fill="#1642C8">RING ROAD</text>
    ${lab('KATHMANDU', 27.715, 85.305, 28)}${lab('LALITPUR', 27.662, 85.318)}${lab('BHAKTAPUR', 27.685, 85.42)}${lab('KIRTIPUR', 27.672, 85.27, 16)}${lab('BUDHANILKANTHA', 27.758, 85.36, 16)}
    ${pins}</svg><div class="maptip" id="mapTip" hidden></div>
    <p style="margin:0;padding:10px 14px;font-size:13px;border-top:2px solid #245BFF">Pins use each venue's published coordinates. <b style="color:#245BFF">Blue</b> = Play · <b style="background:#C6FF45;padding:0 4px">Lime</b> = Plus. Click a pin to book.</p>`;
  const tip = $('#mapTip');
  $$('#venueMap .pin').forEach(p => {
    p.addEventListener('pointerenter', () => { const [n, a, pr] = p.dataset.tip.split('|'); tip.innerHTML = `<b>${n}</b><br>${a}<br>${pr}`; const r = p.getBoundingClientRect(), m = $('#venueMap').getBoundingClientRect(); tip.style.left = r.left - m.left + r.width / 2 + 'px'; tip.style.top = r.top - m.top + 'px'; tip.hidden = false; });
    p.addEventListener('pointerleave', () => tip.hidden = true);
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openVenue(p.dataset.venue); } });
  });
}

/* ---------------- Booking flow ---------------- */
function openVenue(id, opt = {}) {
  const v = VENUES.find(x => x.id === id); if (!v) return;
  const B = { date: F.date || iso(new Date()), hours: [], players: opt.players || (venueSport(v) === 'badminton' ? 4 : 10) };
  const member = vPrice(v).member;
  const box = openLayer(head('Book a venue') + `<div class="drawer__b">
    <div style="border:2px solid #245BFF;border-radius:14px;overflow:hidden;height:150px">${ART.court(venueSport(v), hash(v.id))}</div>
    <div><h2 class="chunk h-s blue" style="margin:0 0 4px">${esc(v.name)}</h2><div>${esc(v.area)}, ${esc(v.city)} · ${esc(v.surface)} · ${v.courts} court${v.courts > 1 ? 's' : ''}</div></div>
    <p style="margin:0">${esc(v.blurb)}</p>
    <div class="am" style="display:flex;flex-wrap:wrap;gap:6px">${v.amenities.map(a => `<span class="tag">${esc(a)}</span>`).join('')}</div>
    <div class="facts"><div><span>Rate</span><b>${priceText(v)}</b><br><small>${vPrice(v).exact ? 'Published rate' : 'Indicative, confirm with venue'}</small></div><div><span>Hours</span><b>${v.hours.open}–${v.hours.close}</b></div><div><span>Reviews</span><b class="unv">None yet</b><br><small>Open after completed bookings</small></div><div><span>Category</span><b>${tierOf(v) === 'plus' ? 'Plus' : 'Play'}</b></div></div>
    ${v.pricing.note ? `<p style="margin:0;font-size:14px">Note from listing: ${esc(v.pricing.note)}</p>` : ''}
    <button class="btn btn--white btn--sm" type="button" data-save="${v.id}" aria-pressed="${S.saved.includes(v.id)}" style="justify-self:start">${S.saved.includes(v.id) ? '♥ Saved' : '♡ Save venue'}</button>
    <hr style="border:0;border-top:2px dashed #C8E4FA;width:100%">
    <h3 class="chunk h-s" style="margin:0">${member ? 'Request a trial session' : 'Pick a date and time'}</h3>
    <div class="days" id="bDays"></div>
    <div><div class="lbl" style="margin-bottom:6px">Hours <span class="demo-note" style="margin-left:6px">Demo availability</span></div><div class="slots" id="bSlots"></div></div>
    <div class="field"><span class="lbl">Players splitting the cost</span><div class="stepper"><button type="button" id="bMinus" aria-label="Fewer players">−</button><output id="bPlayers">${B.players}</output><button type="button" id="bPlus" aria-label="More players">+</button></div></div>
    <div class="sum" id="bSum"></div>
    <form class="form" id="bForm" novalidate>
      <div class="form2"><div class="field"><label class="lbl" for="bName">Your name</label><input class="inp" id="bName" value="${esc(S.user?.name || '')}" autocomplete="name"></div>
      <div class="field"><label class="lbl" for="bPhone">Phone</label><input class="inp" id="bPhone" type="tel" placeholder="98XXXXXXXX" value="${esc(S.user?.phone || '')}" autocomplete="tel"></div></div>
      <p class="err" id="bErr" role="alert"></p>
      <button class="btn btn--lime" type="submit" id="bGo">Request booking</button>
      <small>Prototype: this saves a booking request on your device. No payment is taken and the venue is not contacted.</small>
    </form></div>`, 'drawer', 'Book ' + v.name);
  const days = () => {
    $('#bDays', box).innerHTML = Array.from({ length: 10 }, (_, i) => { const d = addDays(i), s = iso(d), closed = (v.hours.closedDays || []).includes(d.getDay()); return `<button type="button" class="day" data-d="${s}" aria-pressed="${s === B.date}" ${closed ? 'disabled' : ''}><small>${i ? DOW[d.getDay()] : 'Today'}</small>${d.getDate()}<small>${MON[d.getMonth()]}</small></button>`; }).join('');
  };
  const slots = () => {
    const [o, c] = hoursOf(v), now = new Date(), today = B.date === iso(now);
    let h = '';
    for (let t = o; t < c; t++) { const st = isBooked(v, B.date, t), past = today && t <= now.getHours(); h += `<button type="button" class="slot" data-h="${t}" aria-pressed="${B.hours.includes(t)}" ${st || past ? 'disabled' : ''} title="${st === 'you' ? 'You booked this' : st ? 'Booked (demo)' : past ? 'Past' : rs(bandRate(v, t))}">${hr(t)}</button>`; }
    $('#bSlots', box).innerHTML = h;
  };
  const sum = () => {
    const tot = B.hours.reduce((a, t) => a + bandRate(v, t), 0);
    $('#bPlayers', box).textContent = B.players;
    $('#bSum', box).innerHTML = B.hours.length ? `<div><span>${B.hours.length} hr · ${niceDate(parseISO(B.date))} · ${B.hours.sort((a, b) => a - b).map(hr).join(', ')}</span><b>${rs(tot)}</b></div><div><span>Split ${B.players} ways</span><b>${rs(Math.ceil(tot / B.players))} each</b></div><div class="tot"><span>Total (indicative)</span><span>${rs(tot)}</span></div><div style="font-size:13px"><span>Once played, part of this booking goes to PlayForward</span><span></span></div>` : '<div>Pick at least one hour to see your price.</div>';
  };
  days(); slots(); sum();
  box.addEventListener('click', e => {
    const d = e.target.closest('.day'); if (d) { B.date = d.dataset.d; B.hours = []; days(); slots(); sum(); }
    const s = e.target.closest('.slot'); if (s) { const h = +s.dataset.h, i = B.hours.indexOf(h); i >= 0 ? B.hours.splice(i, 1) : B.hours.push(h); s.setAttribute('aria-pressed', i < 0); sum(); }
    if (e.target.id === 'bMinus') { B.players = Math.max(1, B.players - 1); sum(); }
    if (e.target.id === 'bPlus') { B.players = Math.min(22, B.players + 1); sum(); }
  });
  $('#bForm', box).addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#bName', box), phone = $('#bPhone', box), err = $('#bErr', box);
    [name, phone].forEach(x => x.classList.remove('bad'));
    let msg = '';
    if (!B.hours.length) msg = 'Pick at least one hour.';
    else if (name.value.trim().length < 2) { msg = 'Add your name so the venue knows who is coming.'; name.classList.add('bad'); }
    else if (!/^(98|97|96)\d{8}$|^0\d{1,2}-?\d{6,7}$/.test(phone.value.replace(/\s/g, ''))) { msg = 'Use a Nepali number like 98XXXXXXXX.'; phone.classList.add('bad'); }
    err.textContent = msg; if (msg) return;
    const go = $('#bGo', box); go.disabled = true; go.innerHTML = '<span class="spinner"></span> Checking slot…';
    setTimeout(() => {
      const tot = B.hours.reduce((a, t) => a + bandRate(v, t), 0);
      const bk = { id: 'KK-' + (Date.now() % 1e6).toString(36).toUpperCase(), venue: v.id, venueName: v.name, sport: SPORT_OF_VENUE(venueSport(v)), date: B.date, hours: [...B.hours].sort((a, b) => a - b), players: B.players, total: tot, status: 'upcoming', at: Date.now() };
      S.bookings.push(bk);
      S.user = S.user || { name: name.value.trim(), since: Date.now() }; S.user.phone = phone.value.trim(); if (!S.user.name) S.user.name = name.value.trim();
      save(); notify(`Booking request ${bk.id} saved for ${v.name}, ${niceDate(parseISO(bk.date))}`); renderUser();
      box.querySelector('.drawer__b').innerHTML = `<div class="ticket"><span class="ref">${bk.id} · DEMO REQUEST</span><div class="chunk">You're on the list.</div><b>${esc(v.name)}</b><br>${niceDate(parseISO(bk.date))} · ${bk.hours.map(hr).join(', ')}<hr><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${rs(tot)} total</span><span>${rs(Math.ceil(tot / bk.players))} each × ${bk.players}</span></div></div>
        <p style="margin:0">In the real product the venue confirms your slot and you pay through a Nepal-friendly payment option. Here it's saved to your dashboard so you can see how the pieces connect.</p>
        <p style="margin:0" class="hand blue">Tip: mark it as played on your dashboard to stamp your passport and add to your PlayForward contribution.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="#me" data-close>Go to my dashboard</a><a class="btn btn--white" href="#games" data-close>Find players</a></div>`;
      toast('Booking request saved', ' · ' + v.name, '✓');
    }, 800);
  });
}
window.openVenue = openVenue;

/* ======================================================================
   FIND A GAME
   ====================================================================== */
const G = { sport:'', area:'', day:'', time:'', level:'' };
const spotsLeft = g => g.total - g.joined - (S.games.includes(g.id) ? 1 : 0);
const gDate = g => addDays(g.d);
window.spotsLeft = spotsLeft;
function gameCard(g) {
  const me = S.games.includes(g.id) || g.mine, left = spotsLeft(g), filled = g.total - left;
  const dots = Array.from({ length: g.total }, (_, i) => `<i class="${i < filled - (me ? 1 : 0) ? 'f' : i < filled ? 'me' : ''}"></i>`).join('');
  return `<article class="gcard ${me ? 'joined' : ''}" data-gid="${g.id}">
    <div class="gcard__top"><span class="tag" style="background:${SPORT[g.sport].bg}">${SPORT[g.sport].n}</span><span class="tag ${g.mine ? 'tag--lime' : ''}">${g.mine ? 'Hosted by you' : 'Demo'}</span></div>
    <h3>${esc(g.title)}</h3>
    <div class="meta"><div><span>When</span><b>${niceDate(gDate(g))}, ${hr(g.h)}</b></div><div><span>Level</span><b>${esc(g.level)}</b></div><div><span>Venue</span><b>${esc(g.venue)}</b></div><div><span>Area</span><b>${esc(g.area)}</b></div><div><span>Cost</span><b>${rs(g.cost)} / person</b></div><div><span>Players</span><b>${filled} of ${g.total}</b></div></div>
    <div class="spots" aria-hidden="true">${dots}</div>
    <div class="spots-l" aria-live="polite"><b>${left}</b> spot${left === 1 ? '' : 's'} left</div>
    ${g.mine ? `<button class="btn btn--white" type="button" data-invite="${g.id}">Invite players</button>` : me ? `<button class="btn btn--white" type="button" data-leave="${g.id}">You're in · Leave game</button>` : left > 0 ? `<button class="btn" type="button" data-join="${g.id}">Join game</button>` : `<button class="btn" type="button" disabled>Game full</button>`}
  </article>`;
}
RENDER.games = () => {
  $('#gSport').innerHTML = '<option value="">All sports</option>' + SPORTS.filter(s => s.k !== 'running').map(s => `<option value="${s.k}" ${G.sport === s.k ? 'selected' : ''}>${s.n}</option>`).join('');
  ['Area','Day','Time','Level'].forEach(k => $('#g' + k).value = G[k.toLowerCase()]);
  const t = addDays(0).getDay();
  const list = allGames().filter(g => (!G.sport || g.sport === G.sport) && (!G.area || g.area === G.area) && (!G.level || g.level === G.level)
    && (!G.time || (G.time === 'am' ? g.h < 12 : G.time === 'pm' ? g.h >= 12 && g.h < 17 : g.h >= 17))
    && (!G.day || (G.day === 'today' ? g.d === 0 : G.day === 'tomorrow' ? g.d === 1 : [0, 6].includes(gDate(g).getDay()) && g.d < 7)));
  $('#gameCards').innerHTML = list.map(gameCard).join('') || `<div class="empty" style="grid-column:1/-1">${ART.icon(G.sport || 'more')}<b>No games match. Be the plot twist.</b><button class="btn btn--sm" type="button" id="emptyCreate">Create this game</button></div>`;
  $('#emptyCreate')?.addEventListener('click', createGame);
};
['gSport','gArea','gDay','gTime','gLevel'].forEach(id => $('#' + id).addEventListener('change', e => { G[id.slice(1).toLowerCase()] = e.target.value; RENDER.games(); }));
function rerender() { const pg = $('[data-page].is-on')?.dataset.page; RENDER[pg]?.(); }
document.addEventListener('click', e => {
  const j = e.target.closest('[data-join]');
  if (j) {
    const g = allGames().find(x => x.id === j.dataset.join);
    const box = openLayer(`<h2 class="serif" style="font-size:40px;line-height:1;margin:0 0 8px">Join <em class="blue">${esc(g.title)}</em>?</h2><p style="margin:0 0 14px">${niceDate(gDate(g))} at ${hr(g.h)} · ${esc(g.venue)}<br>${rs(g.cost)} per person, paid at the venue · ${esc(g.level)}</p>
      <div class="field"><label class="lbl" for="jNote">Say hi to the host (optional)</label><input class="inp" id="jNote" placeholder="I can bring a spare ball!"></div>
      <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn btn--lime" id="jGo" type="button">Confirm, I'm in</button><button class="btn btn--white" data-close type="button">Not yet</button></div><p style="font-size:13px;margin:12px 0 0">Demo game. Joining saves it to your dashboard; no one is notified.</p>`, 'modal', 'Join game');
    $('#jGo', box).addEventListener('click', () => {
      S.games.push(g.id); logAct('game', g.title); save(); closeLayer();
      notify(`You joined "${g.title}" on ${niceDate(gDate(g))}`); toast("You're in!", ` · ${spotsLeft(g)} spot${spotsLeft(g) === 1 ? '' : 's'} left`, '✓'); checkAch(); rerender(); renderUser();
      const card = $(`[data-gid="${g.id}"]`); card?.animate?.([{ transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    });
  }
  const l = e.target.closest('[data-leave]');
  if (l) { S.games = S.games.filter(x => x !== l.dataset.leave); save(); toast('You left the game', ' · your spot is open again', '↩'); rerender(); renderUser(); }
  const inv = e.target.closest('[data-invite]');
  if (inv) {
    const g = allGames().find(x => x.id === inv.dataset.invite), txt = `Join my ${SPORT[g.sport].n.toLowerCase()} game "${g.title}" on Khelkud: ${niceDate(gDate(g))}, ${hr(g.h)} at ${g.venue}. ${spotsLeft(g)} spots left!`;
    const box = openLayer(`<h2 class="chunk h-s blue" style="margin:0 0 10px">Invite players</h2><textarea class="inp" rows="4" readonly id="invTxt">${esc(txt)}</textarea><div style="display:flex;gap:10px;margin-top:12px"><button class="btn" id="invCopy" type="button">Copy invite</button><button class="btn btn--white" data-close type="button">Done</button></div>`, 'modal', 'Invite players');
    $('#invCopy', box).addEventListener('click', async () => { try { await navigator.clipboard.writeText(txt); $('#invCopy', box).textContent = 'Copied ✓'; } catch { $('#invTxt', box).select(); $('#invCopy', box).textContent = 'Select & copy'; } });
  }
});
function createGame() {
  const opts = VENUES.filter(v => v.pricing.mode === 'slots').map(v => `<option>${esc(v.name)}</option>`).join('');
  const box = openLayer(`<h2 class="serif" style="font-size:40px;line-height:1;margin:0 0 14px">Start a <em class="blue">game</em></h2>
    <form class="form" id="cg" novalidate>
      <div class="field"><label class="lbl" for="cgT">Game name</label><input class="inp" id="cgT" placeholder="Saturday doubles, all welcome" maxlength="50"></div>
      <div class="form2"><div class="field"><label class="lbl" for="cgS">Sport</label><select class="inp" id="cgS">${SPORTS.filter(s => s.k !== 'running').map(s => `<option value="${s.k}">${s.n}</option>`).join('')}</select></div>
      <div class="field"><label class="lbl" for="cgL">Level</label><select class="inp" id="cgL"><option>Beginner</option><option>Intermediate</option><option>Advanced</option><option selected>Mixed</option></select></div>
      <div class="field"><label class="lbl" for="cgD">Date</label><input class="inp" type="date" id="cgD" value="${iso(addDays(1))}" min="${iso(new Date())}"></div>
      <div class="field"><label class="lbl" for="cgH">Start time</label><select class="inp" id="cgH">${Array.from({ length: 16 }, (_, i) => `<option value="${i + 6}" ${i + 6 === 18 ? 'selected' : ''}>${hr(i + 6)}</option>`).join('')}</select></div>
      <div class="field"><label class="lbl" for="cgV">Venue</label><select class="inp" id="cgV">${opts}<option>Venue TBC</option></select></div>
      <div class="field"><label class="lbl" for="cgA">Area</label><select class="inp" id="cgA"><option>Kathmandu</option><option>Lalitpur</option><option>Bhaktapur</option></select></div>
      <div class="field"><label class="lbl" for="cgN">Total players (incl. you)</label><input class="inp" type="number" id="cgN" min="2" max="22" value="4"></div>
      <div class="field"><label class="lbl" for="cgC">Cost per person (Rs.)</label><input class="inp" type="number" id="cgC" min="0" step="10" value="200"></div></div>
      <p class="err" id="cgE" role="alert"></p>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn--lime" type="submit">Publish game</button><button class="btn btn--white" data-close type="button">Cancel</button></div>
    </form>`, 'modal', 'Create a game');
  $('#cgS', box).value = G.sport || 'badminton';
  $('#cg', box).addEventListener('submit', e => {
    e.preventDefault();
    const t = $('#cgT', box).value.trim(), n = +$('#cgN', box).value, dt = $('#cgD', box).value;
    let m = ''; if (t.length < 3) m = 'Give your game a name (3+ characters).'; else if (!(n >= 2 && n <= 22)) m = 'Players must be between 2 and 22.'; else if (!dt || parseISO(dt) < addDays(0)) m = 'Pick today or a future date.';
    $('#cgE', box).textContent = m; if (m) return;
    const d = Math.round((parseISO(dt) - addDays(0)) / 864e5);
    const g = { id: 'h' + Date.now(), mine: true, sport: $('#cgS', box).value, title: t, venue: $('#cgV', box).value, area: $('#cgA', box).value, d, h: +$('#cgH', box).value, cost: Math.max(0, +$('#cgC', box).value), total: n, joined: 1, level: $('#cgL', box).value, at: Date.now() };
    S.hosted.unshift(g); logAct('host', t); save(); closeLayer();
    notify(`Your game "${t}" is live with ${n - 1} open spots`); toast('Game published', ' · invite your people', '+'); checkAch();
    location.hash = 'games'; RENDER.games(); renderUser();
  });
}
$('#createGameBtn').addEventListener('click', createGame);

/* ======================================================================
   RUNNING CLUBS — the road
   ====================================================================== */
const R = { level:'', time:'', type:'' };
const ROAD = 'M500 40 C 920 160, 900 420, 520 520 S 80 760, 480 960 S 920 1240, 520 1400 S 80 1660, 480 1860 S 920 2120, 560 2330';
let roadBuilt = false;
RENDER.run = () => {
  const f = [['level','Beginner'],['level','Intermediate'],['level','Advanced'],['time','Morning'],['time','Evening'],['type','Social'],['type','Training']];
  $('#runFilters').innerHTML = f.map(([k, v]) => `<button type="button" class="chip" data-rf="${k}" data-v="${v}" aria-pressed="${R[k] === v}" style="background:${R[k] === v ? '#C6FF45' : 'transparent'};color:${R[k] === v ? '#151B42' : '#FFFDF7'};border-color:#C6FF45">${v}</button>`).join('');
  if (!roadBuilt) buildRoad();
  $$('.stop[data-club]').forEach(st => { const c = CLUBS.find(x => x.id === st.dataset.club); const ok = Object.entries(R).every(([k, v]) => !v || c.tags[k] === v); st.classList.toggle('dim', !ok); st.classList.toggle('joined', S.clubs.includes(c.id)); });
  $('#eventCards').innerHTML = EVENTS.filter(e => e.cat === 'run').slice(0, 3).map(e => eventCard(e)).join('');
  $('#rcMini').innerHTML ||= ART.medalSolo(ART.MEDALS[1]);
  runnerTick();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rf]'); if (b) { R[b.dataset.rf] = R[b.dataset.rf] === b.dataset.v ? '' : b.dataset.v; RENDER.run(); }
  const st = e.target.closest('.stop'); if (st) st.dataset.club ? openClub(st.dataset.club) : (location.hash = 'partners');
});
function buildRoad() {
  roadBuilt = true;
  const H = 2400;
  const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -70 L26 -10 H-26Z M0 -44 L32 14 H-32Z"/><rect x="-4" y="12" width="8" height="18"/></g>`;
  $('#road').innerHTML = `<svg class="track" viewBox="0 0 1000 ${H}" aria-hidden="true">
    <g class="trees">${[[140,300],[880,760],[120,1180],[880,1620],[130,2080],[70,620],[930,1240],[60,1820],[920,330],[900,2200]].map(([x, y], i) => i % 3 === 1 ? `<g transform="translate(${x} ${y})" opacity=".8">${ART.pagoda(0, 0, .5, 'currentColor')}</g>` : tree(x, y, .9 + (i % 3) * .25) + tree(x + 46, y + 30, .7)).join('')}</g>
    <path d="${ROAD}" class="tk1" stroke-width="150" fill="none" stroke-linecap="round"/>
    <path d="${ROAD}" class="tk2" stroke-width="78" fill="none" stroke-linecap="round"/>
    <path d="${ROAD}" class="tk1" stroke-width="74" fill="none" stroke-linecap="round"/>
    <path id="roadPath" d="${ROAD}" stroke="rgba(255,253,247,.85)" stroke-width="3" fill="none" stroke-dasharray="18 16"/>
    <path id="roadGlow" d="${ROAD}" stroke="var(--lime)" stroke-width="150" fill="none" stroke-linecap="round" opacity=".35" filter="url(#rglow)"/>
    <path id="roadDone" d="${ROAD}" stroke="var(--lime)" stroke-width="6" fill="none" stroke-linecap="round"/>
    <defs><filter id="rglow" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="18"/></filter></defs>
    <g id="roadLamps"></g>
  </svg><svg id="runner" viewBox="-60 -145 120 155" aria-hidden="true"></svg>`;
  const p = $('#roadPath'), L = p.getTotalLength();
  { // street lamps along the road that switch on as the runner passes
    let g = '';
    for (let at = 120, k = 0; at < L - 40; at += 190, k++) {
      const a = p.getPointAtLength(at), b = p.getPointAtLength(Math.min(L, at + 2)), dx = b.x - a.x, dy = b.y - a.y, m = Math.hypot(dx, dy) || 1, side = k % 2 ? 1 : -1;
      const x = a.x + (-dy / m) * 98 * side, y = a.y + (dx / m) * 98 * side;
      g += `<g class="lamp" data-at="${at.toFixed(0)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="lamp__halo" cy="-58" r="34"/><rect x="-2.5" y="-56" width="5" height="56" rx="2" class="lamp__pole"/><circle class="lamp__bulb" cy="-60" r="8"/></g>`;
    }
    $('#roadLamps').innerHTML = g;
  }
  for (const id of ['#roadDone', '#roadGlow']) { $(id).style.strokeDasharray = `${L} ${L}`; $(id).style.strokeDashoffset = L; }
  const at = fr => { const q = p.getPointAtLength(fr * L); return { x: q.x / 10, y: q.y / H * 100, raw: q }; };
  const stops = [...CLUBS, { id: '', n: 'Your club here', badge: 'plus', col: '#FFFDF7', tags: {} }];
  const fr = [.07, .25, .43, .61, .79, .975];
  let h = '';
  stops.forEach((c, i) => { const q = at(fr[i]), side = q.x > 50 ? 'l' : 'r'; h += `<button class="stop ${side}" type="button" ${c.id ? `data-club="${c.id}"` : ''} style="left:${q.x}%;top:${q.y}%" aria-label="${esc(c.n)}${c.id ? ', open club profile' : ', add your running club'}"><span class="pinb" style="background:${c.col}">${ART.badge(c.badge)}</span><span class="lab"><b>${esc(c.n)}</b><small>${c.id ? `Stop ${i + 1} · ${esc(c.tags.dist)} · ${esc(c.tags.level)}` : 'Additional clubs · list yours'}</small></span></button>`; });
  const signs = ['Running late counts as cardio, right?', 'Your pace. Your people. Your path.', 'Hot girl walks are welcome too.', 'Hydrate or diedrate.', 'Almost there. (We lied.)'];
  [.16, .34, .52, .70, .88].forEach((f, i) => { const q = at(f), side = q.x > 50 ? -1 : 1; h += `<div class="sign" style="left:${Math.min(86, Math.max(14, q.x + side * 30))}%;top:${q.y}%;--rot:${i % 2 ? 3 : -4}deg">${esc(signs[i])}</div>`; });
  for (let k = 1; k <= 9; k++) { const q = at(k / 10); h += `<span class="kmk" style="left:${q.x}%;top:${q.y}%">${k} KM</span>`; }
  $('#road').insertAdjacentHTML('beforeend', h);
  // Re-order: kms under stops
  ROAD_STATE.L = L; ROAD_STATE.p = p; ROAD_STATE.H = H;
}
const ROAD_STATE = {};
let lastLen = -1;
function runnerTick() {
  const p = ROAD_STATE.p; if (!p || !$('#run').classList.contains('is-on')) return;
  const box = $('#road').getBoundingClientRect(), prog = Math.min(1, Math.max(0, (innerHeight * .55 - box.top) / box.height));
  const len = prog * ROAD_STATE.L; if (Math.abs(len - lastLen) < .5) return;
  const q = p.getPointAtLength(len), q2 = p.getPointAtLength(Math.min(ROAD_STATE.L, len + 4));
  const run = $('#runner');
  run.style.left = q.x / 10 + '%'; run.style.top = q.y / ROAD_STATE.H * 100 + '%';
  run.innerHTML = ART.figure({ x: 0, y: 0, s: .8, pose: len / 22, flip: q2.x < q.x });
  $('#roadDone').style.strokeDashoffset = $('#roadGlow').style.strokeDashoffset = ROAD_STATE.L - len;
  $$('#roadLamps .lamp').forEach(l => l.classList.toggle('on', +l.dataset.at <= len));
  $$('#road .kmk').forEach((k, i) => k.classList.toggle('on', (i + 1) / 10 * ROAD_STATE.L <= len));
  lastLen = len;
}
addEventListener('scroll', () => requestAnimationFrame(runnerTick), { passive: true });
addEventListener('resize', () => { lastLen = -1; runnerTick(); });

function openClub(id) {
  const c = CLUBS.find(x => x.id === id), joined = S.clubs.includes(id), evs = EVENTS.filter(e => e.club === id);
  const box = openLayer(head('Running club') + `<div class="drawer__b club-panel">
    <div style="display:flex;gap:18px;align-items:center"><div class="badge-lg" style="background:${c.col}">${ART.badge(c.badge)}</div><div><h2 class="chunk h-m blue" style="margin:0">${esc(c.n)}</h2><span class="tag">Logo placeholder</span></div></div>
    <p class="hand" style="margin:0;font-size:26px;color:#1642C8">"${esc(c.vibe)}"</p>
    <p style="margin:0;font-size:13px" class="unv">Placeholder description written by Khelkud until the club adds its own.</p>
    <div class="facts">
      <div><span>Meeting point</span><b class="unv">Awaiting verification</b></div><div><span>Schedule</span><b class="unv">Awaiting verification</b></div>
      <div><span>Typical distance</span><b>${esc(c.tags.dist)}</b> <small class="unv">placeholder</small></div><div><span>Experience level</span><b>${esc(c.tags.level)}</b> <small class="unv">placeholder</small></div>
      <div><span>Beginner friendly</span><b>${c.tags.level === 'Beginner' ? 'Yes' : c.tags.level === 'Intermediate' ? 'Mostly' : 'Build up first'}</b></div><div><span>Style</span><b>${esc(c.tags.type)} · ${esc(c.tags.time)}</b></div>
    </div>
    <div><h3 class="chunk h-s" style="margin:0 0 8px">Upcoming</h3>${evs.length ? evs.map(e => `<div class="row"><div><b>${esc(e.n)}</b><small>${niceDate(addDays(e.d))} · ${esc(e.where)} · demo</small></div></div>`).join('') : '<p class="mini-empty">No events posted yet.</p>'}</div>
    <div><h3 class="chunk h-s" style="margin:0 0 8px">Registration</h3><p style="margin:0">Membership details and official links appear here once ${esc(c.n)} verifies its profile. Until then, joining saves it to your passport and enquiries stay on your device.</p></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ${joined ? 'btn--white' : 'btn--lime'}" id="clubJoin" type="button">${joined ? 'Joined ✓ · Leave' : 'Join this club'}</button><button class="btn btn--white" id="clubAsk" type="button">Enquire</button></div>
    <form class="form" id="clubForm" hidden novalidate><div class="field"><label class="lbl" for="cq">Your question</label><textarea class="inp" id="cq" rows="3" placeholder="Do you have a beginner group?"></textarea></div><p class="err" id="cqE" role="alert"></p><button class="btn btn--sm" type="submit">Save enquiry</button></form>
  </div>`, 'drawer', c.n);
  $('#clubJoin', box).addEventListener('click', () => {
    if (S.clubs.includes(id)) { S.clubs = S.clubs.filter(x => x !== id); toast('Left ' + c.n, '', '↩'); }
    else { S.clubs.push(id); logAct('club', c.n); notify(`You joined ${c.n}. Running stamp added to your passport.`); toast('Welcome to ' + c.n, ' · passport stamped', 'K'); }
    save(); checkAch(); closeLayer(); RENDER.run(); renderUser();
  });
  $('#clubAsk', box).addEventListener('click', () => { $('#clubForm', box).hidden = false; $('#cq', box).focus(); });
  $('#clubForm', box).addEventListener('submit', e => { e.preventDefault(); const q = $('#cq', box).value.trim(); if (q.length < 5) { $('#cqE', box).textContent = 'Write a little more so the club can help.'; return; } S.enquiries.push({ to: c.n, q, at: Date.now() }); save(); $('#clubForm', box).innerHTML = '<p class="hand blue" style="margin:0">Saved! It will go to the club once their profile is verified.</p>'; });
}

/* ======================================================================
   COMMUNITY: passport + quiz
   ====================================================================== */
const doneCount = () => S.bookings.filter(b => b.status === 'done').length;
function xp() { return doneCount() * 30 + (S.games.length + S.hosted.length) * 20 + S.clubs.length * 20 + S.events.length * 20 + S.ach.length * 15; }
function level() { const x = xp(); const lv = Math.floor(x / 100) + 1; return { lv, x, pct: x % 100 }; }
const LEVELS = ['First Timer', 'Weekend Warrior', 'Regular', 'Local Legend', 'Valley Icon'];
const STAMP_COL = ['#245BFF','#D9481C','#1642C8','#6A4DE0','#2E7D32','#0E7C86','#C2185B','#151B42'];
function stampHTML(s, i, got, small) {
  const c = STAMP_COL[i % STAMP_COL.length], id = 'sr' + s.k + (small ? 's' : '');
  const label = small ? '' : `<svg class="ring" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="${id}" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs><circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 3"/><text font-size="10" font-weight="700" fill="currentColor"><textPath href="#${id}" textLength="268" lengthAdjust="spacing">${esc(s.n.toUpperCase())} · KATHMANDU VALLEY · ${got ? 'PLAYED' : 'NOT YET'} ·</textPath></text></svg>`;
  return `<div class="stamp ${got ? 'got' : ''}" style="--c:${c};--rot:${(i % 3 - 1) * 9}deg" title="${esc(s.n)}${got ? ': stamped' : ': not yet'}">${label}<svg class="fig" viewBox="0 0 200 200" aria-hidden="true">${ART.sportArt(s.k)}</svg><span class="sr-only">${esc(s.n)} ${got ? 'stamped' : 'not yet stamped'}</span></div>`;
}
function passportHTML() {
  const tried = sportsTried(S), L = level(), u = S.user;
  const nm = (u?.name || 'Guest player'), since = u?.since ? new Date(u.since) : null;
  const mrz = ('P<NPLKHELKUD<<' + nm.toUpperCase().replace(/[^A-Z]/g, '<') + '<'.repeat(40)).slice(0, 44);
  return `<div class="passport"><div class="pp-page">
    <div style="display:flex;justify-content:space-between;align-items:start;gap:16px"><div><small style="color:#4A5A8C">Sports Passport · <span lang="ne">खेलकुद</span></small><h3 style="margin:4px 0 0">${esc(nm)}</h3></div>${ART.mark()}</div>
    <div class="pp-id"><div class="pp-photo"><svg viewBox="-60 -172 120 182" width="104">${ART.figure({ pose: tried.includes('running') ? 1.2 : 'cheer', s: .95 })}</svg></div>
    <div>${S.member ? `<span class="pp-mem m-${S.member.tier}">${esc(MEMBERSHIP.find(m => m.k === S.member.tier).n)} · waitlist</span>` : ''}<b style="font-size:18px;display:block">Level ${L.lv} · ${LEVELS[Math.min(4, L.lv - 1)]}</b><div class="bar"><i style="width:${L.pct}%"></i></div><small>${L.x} XP, ${100 - L.pct} to the next level</small><br><small>Home turf: ${esc(u?.area || 'Kathmandu Valley')}${since ? ' · Since ' + MON[since.getMonth()] + ' ' + since.getFullYear() : ''}</small></div></div>
    <div class="pp-stats"><div><b>${tried.length}</b><span>Sports explored</span></div><div><b>${doneCount()}</b><span>Bookings played</span></div><div><b>${S.clubs.length}</b><span>Clubs joined</span></div><div><b>${S.events.length}</b><span>Runs registered</span></div><div><b>${S.games.length + S.hosted.length}</b><span>Games joined or hosted</span></div><div><b>${S.ach.length}/${ACH.length}</b><span>Achievements</span></div></div>
    ${!u ? '<button class="btn btn--sm" type="button" data-account style="margin-top:16px">Create your passport</button>' : ''}
    <div class="mrz" aria-hidden="true">${esc(mrz)}<br>${'KTM' + String(L.x).padStart(6, '0') + '<<' + tried.length + 'SPORTS' + '<'.repeat(30)}</div>
  </div>
  <div class="pp-page">
    <h3>Stamps</h3><small style="color:#4A5A8C">Play a sport once and its stamp lands here.</small>
    <div class="stamps">${SPORTS.map((s, i) => stampHTML(s, i, tried.includes(s.k))).join('')}</div>
    <h3 style="margin-top:26px">Achievements</h3>
    <div class="ach">${ACH.map(a => { const [c, g] = a.t(S), got = S.ach.includes(a.k); return `<div class="${got ? 'got' : ''}"><span class="ic">${esc(a.ic)}</span><div><b>${a.n}</b><small>${a.d}</small><div class="bar"><i style="width:${Math.min(100, c / g * 100)}%"></i></div></div><span class="st">${got ? 'Unlocked' : c + '/' + g}</span></div>`; }).join('')}</div>
  </div></div>`;
}
let quizAns = [];
function quiz() {
  const box = $('#quizBox'), i = quizAns.length;
  const prog = `<div class="qprog">${QUIZ.map((_, k) => `<i class="${k < i ? 'on' : ''}"></i>`).join('')}</div>`;
  if (i < QUIZ.length) {
    box.innerHTML = `${prog}<div class="mono" style="margin-top:16px">Question ${i + 1} of ${QUIZ.length}</div><h3 class="q">${QUIZ[i].q}</h3><div class="opts">${QUIZ[i].o.map((o, k) => `<button class="opt" type="button" data-q="${k}">${esc(o[0])}</button>`).join('')}</div>`;
    return;
  }
  const sc = {}; quizAns.forEach((a, k) => Object.entries(QUIZ[k].o[a][1]).forEach(([s, n]) => sc[s] = (sc[s] || 0) + n));
  const rank = Object.entries(sc).sort((a, b) => b[1] - a[1]), top = SPORT[rank[0][0]], second = SPORT[rank[1]?.[0] || 'futsal'];
  const why = { futsal:'Fast, loud and social. Perfect for after-work energy.', basketball:'Pick-up games, quick runs and endless trash talk.', badminton:'Easy to start, hard to master. Two or four players and you are set.', pickleball:'The friendliest racket sport going. Learn it in one session.', tennis:'Great for a steady partner and a long-term skill.', swimming:'Low impact, calm mornings and a full-body reset.', running:'Free, flexible and the community is everything.' };
  box.innerHTML = `${prog}<div style="display:grid;grid-template-columns:auto minmax(0,1fr);gap:24px;align-items:center;margin-top:20px"><div style="width:140px">${ART.icon(top.k)}</div><div><div class="mono">Your match</div><h3 class="q" style="margin:6px 0 10px">${top.n}. <em class="blue">Obviously.</em></h3><p style="margin:0 0 6px">${why[top.k] || ''}</p><p style="margin:0;font-size:14px">Runner-up: <b>${second.n}</b></p></div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px"><a class="btn" href="#${top.k === 'running' ? 'run' : 'games'}" data-gsport="${top.k}">${top.k === 'running' ? 'Meet the running clubs' : 'Find ' + top.n.toLowerCase() + ' games'}</a>${top.k !== 'running' ? `<a class="btn btn--white" href="#explore" data-go-sport="${top.k}">See venues</a>` : ''}<button class="btn btn--ghost" type="button" id="qAgain">Retake</button></div>`;
  $('#qAgain').addEventListener('click', () => { quizAns = []; quiz(); });
}
$('#quizBox').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) { quizAns.push(+b.dataset.q); quiz(); } });
RENDER.passport = () => { $('#passportView').innerHTML = passportHTML(); };
RENDER.community = () => {
  if (!$('#quizBox').innerHTML) quiz();
  window.GAMES?.refresh();
};

/* ======================================================================
   PLAYFORWARD
   ====================================================================== */
let pfLast = 0;
function pfCalc(n) {
  n = Math.max(0, Math.min(1e6, Math.floor(+n || 0)));
  const target = n * 10, out = $('#pfOut'), from = pfLast, t0 = performance.now();
  pfLast = target;
  const step = t => { const k = reduced ? 1 : Math.min(1, (t - t0) / 500), v = from + (target - from) * (1 - (1 - k) ** 3); out.textContent = rs(v); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  const kits = Math.floor(target / 1500);
  $('#pfLine').textContent = n ? `${n.toLocaleString('en-IN')} completed booking${n === 1 ? '' : 's'}, each setting aside a small planned amount.` + (kits ? ` Roughly the cost of ${kits} pair${kits === 1 ? '' : 's'} of entry-level football boots at around Rs. 1,500 each (illustrative).` : '') : 'Every booking counts. Start with one.';
  const balls = Math.min(120, Math.ceil(n / (n > 1000 ? 100 : n > 100 ? 10 : 1)));
  $('#pfJar').innerHTML = Array.from({ length: balls }, (_, i) => `<i style="animation-delay:${Math.min(i, 40) * 12}ms"></i>`).join('') + (n ? `<span class="mono" style="color:#C8E4FA;align-self:center;margin-left:6px">1 ball = ${n > 1000 ? 100 : n > 100 ? 10 : 1} booking${n > 100 ? 's' : ''}</span>` : '');
}
RENDER.playforward = () => {
  $('#pfPresets').innerHTML = [10, 100, 500, 1000].map(n => `<button type="button" class="chip" data-pf="${n}">${n.toLocaleString('en-IN')} bookings</button>`).join('');
  pfCalc($('#pfN').value);
  const mine = doneCount();
  const cell = (l, v, p) => `<div><span class="mono">${l}</span><div class="n ${p ? 'pending' : ''}">${v}</div><small>${p || ''}</small></div>`;
  $('#tracker').innerHTML = cell('Your eligible completed bookings', mine, mine ? 'In this prototype, on this device' : 'Mark a booking as played to start') + cell('Your contribution', mine ? 'Counting' : '—', 'A set share of each completed booking, reported once live') + cell('Platform contributions', 'Pre-launch', 'Reported after bookings go live')
    + cell('Funds allocated', '—', 'Not yet reported') + cell('Funds disbursed', '—', 'Not yet reported') + cell('Children supported · opportunities', '—', 'Reported only from partner records');
};
$('#pfN').addEventListener('input', e => { $('#pfRange').value = Math.min(1000, +e.target.value || 0); pfCalc(e.target.value); });
$('#pfRange').addEventListener('input', e => { $('#pfN').value = e.target.value; pfCalc(e.target.value); });
document.addEventListener('click', e => { const b = e.target.closest('[data-pf]'); if (b) { $('#pfN').value = b.dataset.pf; $('#pfRange').value = Math.min(1000, b.dataset.pf); pfCalc(b.dataset.pf); } });
$('#pfMine').addEventListener('click', () => { const n = doneCount(); $('#pfN').value = n; $('#pfRange').value = n; pfCalc(n); if (!n) toast('No completed bookings yet', ' · book a court, then mark it played on your dashboard', 'i'); });

/* ======================================================================
   DASHBOARD
   ====================================================================== */
RENDER.me = () => {
  const up = S.bookings.filter(b => b.status === 'upcoming').sort((a, b) => a.date.localeCompare(b.date)), hist = S.bookings.filter(b => b.status !== 'upcoming');
  $('#dashHello').innerHTML = S.user?.name ? `Hey, ${esc(S.user.name.split(' ')[0])}.` : 'Hey, player.';
  $('#dashKpis').innerHTML = (S.member ? `<div class="kpi kpi--mem m-${S.member.tier}"><span class="mono">Membership waitlist</span><b>${esc(MEMBERSHIP.find(m => m.k === S.member.tier).n)}</b></div>` : '') + `<div class="kpi"><span class="mono">Upcoming bookings</span><b>${up.length}</b></div><div class="kpi"><span class="mono">Games joined</span><b>${S.games.length + S.hosted.length}</b></div><div class="kpi"><span class="mono">Clubs &amp; runs</span><b>${S.clubs.length + S.events.length}</b></div><div class="kpi"><span class="mono">Games counted for PlayForward</span><b>${doneCount()}</b></div>`;
  const bRow = b => `<div class="row"><div><b>${esc(b.venueName)}</b><small>${niceDate(parseISO(b.date))} · ${b.hours.map(hr).join(', ')} · ${rs(b.total)} (${rs(Math.ceil(b.total / b.players))} each) · ${b.id}</small></div><div class="acts">${b.status === 'upcoming' ? `<button class="btn btn--lime btn--sm" type="button" data-done="${b.id}">Mark as played</button><button class="btn btn--white btn--sm" type="button" data-cancel="${b.id}">Cancel</button>` : `<span class="tag ${b.status === 'done' ? 'tag--lime' : ''}">${b.status === 'done' ? 'Played · counted for PlayForward' : 'Cancelled'}</span><button class="btn btn--white btn--sm" type="button" data-venue="${b.venue}">Rebook</button>`}</div></div>`;
  const empty = (t, href, cta) => `<p class="mini-empty">${t} <a href="${href}">${cta} →</a></p>`;
  const myGames = [...S.hosted, ...DEMO_GAMES.filter(g => S.games.includes(g.id))];
  $('#dash').innerHTML = `
    <div class="panel w8"><h3>Upcoming bookings <span class="tag">Demo requests</span></h3>${up.map(bRow).join('') || empty('No bookings yet.', '#explore', 'Find a court')}</div>
    <div class="panel"><h3>Sports Passport</h3><div class="stamps" style="grid-template-columns:repeat(4,1fr)">${SPORTS.map((s, i) => stampHTML(s, i, sportsTried(S).includes(s.k), true)).join('')}</div><a class="btn btn--sm" href="#passport" style="margin-top:12px">Open passport</a></div>
    <div class="panel w6"><h3>Joined games</h3>${myGames.map(g => `<div class="row"><div><b>${esc(g.title)}</b><small>${SPORT[g.sport].n} · ${niceDate(gDate(g))}, ${hr(g.h)} · ${esc(g.venue)}${g.mine ? ' · hosting' : ''}</small></div><div class="acts">${g.mine ? `<button class="btn btn--white btn--sm" type="button" data-invite="${g.id}">Invite</button><button class="btn btn--white btn--sm" type="button" data-unhost="${g.id}">Cancel game</button>` : `<button class="btn btn--white btn--sm" type="button" data-leave="${g.id}">Leave</button>`}</div></div>`).join('') || empty('No games yet.', '#games', 'Join one')}</div>
    <div class="panel w6"><h3>Clubs &amp; events</h3>${(S.clubs.map(id => { const c = CLUBS.find(x => x.id === id); return `<div class="row"><div><b>${esc(c.n)}</b><small>Member · ${esc(c.tags.dist)} runs</small></div><button class="btn btn--white btn--sm" type="button" onclick="location.hash='run'">View</button></div>`; }).join('') + S.events.map(id => { const e = EVENT[id]; return `<div class="row"><div><b>${esc(e.n)}</b><small>Spot saved · ${esc(e.when.day)}, ${esc(e.when.time)} (example)</small></div><button class="btn btn--white btn--sm" type="button" data-evopen="${e.id}">View</button></div>`; }).join('')) || empty('No clubs or events yet.', '#events', 'Find an event')}</div>
    <div class="panel"><h3>Saved venues</h3>${S.saved.map(id => { const v = VENUES.find(x => x.id === id); return v ? `<div class="row"><div><b>${esc(v.name)}</b><small>${esc(v.area)}</small></div><button class="btn btn--sm" type="button" data-venue="${v.id}">Book</button></div>` : ''; }).join('') || empty('Nothing saved.', '#explore', 'Browse')}</div>
    <div class="panel"><h3>Achievements</h3>${ACH.map(a => `<div class="row" style="padding:6px 0"><div><b style="font-size:14px">${S.ach.includes(a.k) ? '✓' : '○'} ${a.n}</b></div></div>`).join('')}</div>
    <div class="panel"><h3>Game scores</h3><div class="row"><div><b>Free throw best</b><small>out of 10 shots</small></div><b class="chunk blue" style="font-size:28px">${S.scores.hoops}</b></div><div class="row"><div><b>Longest rally</b><small>tennis</small></div><b class="chunk blue" style="font-size:28px">${S.scores.tennis}</b></div><a class="btn btn--sm" href="#arcade">Play</a></div>
    <div class="panel w6"><h3>Booking history</h3>${hist.map(bRow).join('') || '<p class="mini-empty">Played and cancelled bookings show up here.</p>'}</div>
    <div class="panel w6"><h3>Profile settings</h3><form class="form" id="profForm" novalidate>
      <div class="form2"><div class="field"><label class="lbl" for="pName">Name</label><input class="inp" id="pName" value="${esc(S.user?.name || '')}"></div><div class="field"><label class="lbl" for="pArea">Home area</label><select class="inp" id="pArea">${['Kathmandu Valley','Kathmandu','Lalitpur','Bhaktapur'].map(a => `<option ${S.user?.area === a ? 'selected' : ''}>${a}</option>`).join('')}</select></div>
      <div class="field"><label class="lbl" for="pFav">Favourite sport</label><select class="inp" id="pFav">${SPORTS.map(s => `<option value="${s.k}" ${S.user?.fav === s.k ? 'selected' : ''}>${s.n}</option>`).join('')}</select></div><div class="field"><label class="lbl" for="pPhone">Phone</label><input class="inp" id="pPhone" type="tel" value="${esc(S.user?.phone || '')}"></div></div>
      <p class="err" id="pErr" role="alert"></p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn--sm" type="submit">Save profile</button><button class="btn btn--ghost btn--sm" type="button" id="resetAll">Reset demo data</button></div></form></div>`;
  $('#profForm').addEventListener('submit', e => { e.preventDefault(); const n = $('#pName').value.trim(); if (n.length < 2) { $('#pErr').textContent = 'Name needs at least 2 characters.'; return; } S.user = Object.assign(S.user || { since: Date.now() }, { name: n, area: $('#pArea').value, fav: $('#pFav').value, phone: $('#pPhone').value.trim() }); save(); renderUser(); RENDER.me(); toast('Profile saved', '', '✓'); });
  $('#resetAll').addEventListener('click', () => { const b = openLayer(`<h2 class="chunk h-s blue" style="margin:0 0 10px">Reset everything?</h2><p>This clears your bookings, games, clubs, stamps and scores on this device.</p><div style="display:flex;gap:10px"><button class="btn" id="rsGo" type="button">Yes, reset</button><button class="btn btn--white" data-close type="button">Keep it</button></div>`, 'modal', 'Reset'); $('#rsGo', b).addEventListener('click', () => { S = BLANK(); save(); closeLayer(); renderUser(); RENDER.me(); toast('Fresh start', '', '↺'); }); });
};
document.addEventListener('click', e => {
  const d = e.target.closest('[data-done]');
  if (d) { const b = S.bookings.find(x => x.id === d.dataset.done); b.status = 'done'; b.doneAt = Date.now(); save(); notify(`${b.venueName} marked as played. It now counts toward PlayForward.`); toast('Game played!', ' · counted for PlayForward · stamp added', '♥'); checkAch(); RENDER.me(); renderUser(); }
  const c = e.target.closest('[data-cancel]');
  if (c) { const b = S.bookings.find(x => x.id === c.dataset.cancel); b.status = 'cancelled'; save(); toast('Booking cancelled', '', '↩'); RENDER.me(); renderUser(); }
  const u = e.target.closest('[data-unhost]');
  if (u) { S.hosted = S.hosted.filter(g => g.id !== u.dataset.unhost); save(); toast('Game cancelled', '', '↩'); rerender(); }
});

/* ======================================================================
   PARTNERS
   ====================================================================== */
RENDER.partners = () => {
  const needs = ['Group bookings', 'Recurring sessions', 'Sports days', 'Tournaments', 'Inter-college events'];
  if (!$('#cNeeds').innerHTML) $('#cNeeds').innerHTML = needs.map(n => `<button type="button" class="chip" aria-pressed="false">${n}</button>`).join('');
  if (!$('#vSport').innerHTML) $('#vSport').innerHTML = SPORTS.filter(s => s.k !== 'running').map(s => `<option>${s.n}</option>`).join('');
};
$('#cNeeds').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });
function validate(form, rules, errEl) {
  let msg = '';
  rules.forEach(([id, test, m]) => { const el = $('#' + id); const ok = test(el.value.trim()); el.classList.toggle('bad', !ok); if (!ok && !msg) msg = m; });
  $('#' + errEl).textContent = msg; return !msg;
}
const phoneOK = v => /^(98|97|96)\d{8}$|^0\d{1,2}-?\d{6,7}$/.test(v.replace(/\s/g, ''));
$('#colForm').addEventListener('submit', e => {
  e.preventDefault();
  if (!validate(e.target, [['cName', v => v.length > 2, 'Add your institution name.'], ['cPerson', v => v.length > 1, 'Who should we talk to?'], ['cEmail', v => /^\S+@\S+\.\S+$/.test(v), 'That email looks off.'], ['cPhone', phoneOK, 'Use a Nepali number like 98XXXXXXXX.']], 'cErr')) return;
  S.enquiries.push({ type: 'college', name: $('#cName').value.trim(), needs: $$('#cNeeds [aria-pressed=true]').map(b => b.textContent), at: Date.now() }); save();
  e.target.innerHTML = `<span class="mono">Colleges &amp; institutions</span><h2 class="chunk h-m blue" style="margin:0">Thanks! Saved.</h2><p style="margin:0">In this prototype your enquiry is saved on this device only. In production, our partnerships team would reply within two working days.</p>`;
  toast('Enquiry saved', ' · not sent (prototype)', '✓');
});
$('#venue-partners').addEventListener('submit', e => {
  e.preventDefault();
  if (!validate(e.target, [['vName', v => v.length > 2, 'Add your venue name.'], ['vArea', v => v.length > 2, 'Where is it?'], ['vCourts', v => +v >= 1, 'At least one court.'], ['vPerson', v => v.length > 1, 'Add your name.'], ['vPhone', phoneOK, 'Use a Nepali number like 98XXXXXXXX.']], 'vErr')) return;
  S.enquiries.push({ type: 'venue', name: $('#vName').value.trim(), at: Date.now() }); save();
  e.target.innerHTML = `<span class="mono lime">Venue owners</span><h2 class="chunk h-m" style="margin:0;color:#C8E4FA">Request saved.</h2><p style="margin:0;color:#DCE7FF">Next step in the real product: we call to verify your details and rates, then you set availability. Prototype only, nothing was sent.</p>`;
  toast('Listing request saved', ' · not sent (prototype)', '✓');
});

/* ======================================================================
   ACCOUNT
   ====================================================================== */
function renderUser() {
  const a = $('#avatarBtn'); a.textContent = S.user?.name ? S.user.name.trim()[0].toUpperCase() : '?';
  a.setAttribute('aria-label', S.user?.name ? `Your dashboard (${S.user.name})` : 'Sign in or sign up');
  renderBell();
}
function account() {
  let mode = 'up';
  const box = openLayer(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">${ART.mark()}<button class="x" data-close aria-label="Close">×</button></div>
    <div class="seg" role="group" aria-label="Account" style="margin-bottom:16px"><button type="button" data-m="up" aria-pressed="true">Sign up</button><button type="button" data-m="in" aria-pressed="false">Sign in</button></div>
    <h2 class="chunk h-s blue" style="margin:0 0 12px" id="acT">Get your Sports Passport</h2>
    <form class="form" id="acF" novalidate><div class="field" id="acNameF"><label class="lbl" for="acN">Name</label><input class="inp" id="acN" autocomplete="name"></div>
    <div class="field"><label class="lbl" for="acE">Email</label><input class="inp" id="acE" type="email" autocomplete="email"></div>
    <div class="field"><label class="lbl" for="acP">Password</label><input class="inp" id="acP" type="password" autocomplete="new-password"></div>
    <p class="err" id="acErr" role="alert"></p><button class="btn btn--lime" type="submit" id="acGo">Create account</button>
    <small>Prototype: there's no server. Your name stays on this device; the password is checked for length and then thrown away.</small></form>`, 'modal', 'Account');
  box.addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (!m) return; mode = m.dataset.m; $$('[data-m]', box).forEach(b => b.setAttribute('aria-pressed', b === m)); $('#acNameF', box).hidden = mode === 'in'; $('#acT', box).textContent = mode === 'in' ? 'Welcome back' : 'Get your Sports Passport'; $('#acGo', box).textContent = mode === 'in' ? 'Sign in' : 'Create account'; });
  $('#acF', box).addEventListener('submit', e => {
    e.preventDefault();
    const n = $('#acN', box).value.trim(), em = $('#acE', box).value.trim(), pw = $('#acP', box).value;
    let m = ''; if (mode === 'up' && n.length < 2) m = 'Add your name.'; else if (!/^\S+@\S+\.\S+$/.test(em)) m = 'That email looks off.'; else if (pw.length < 8) m = 'Passwords need 8+ characters.';
    $('#acErr', box).textContent = m; if (m) return;
    S.user = Object.assign(S.user || { since: Date.now() }, { name: mode === 'up' ? n : (S.user?.name || em.split('@')[0]), email: em });
    save(); closeLayer(); renderUser(); notify('Welcome to Khelkud! Your Sports Passport is ready.'); toast(mode === 'up' ? 'Passport created' : 'Signed in', '', '✓'); rerender();
  });
}
document.addEventListener('click', e => { if (e.target.closest('[data-account]')) account(); });
$('#avatarBtn').addEventListener('click', () => S.user ? (location.hash = 'me') : account());
$('#bell').addEventListener('click', e => { e.stopPropagation(); const n = $('#notif'); n.hidden = !n.hidden; e.currentTarget.setAttribute('aria-expanded', !n.hidden); if (!n.hidden) { S.unread = 0; save(); renderBell(); } });
document.addEventListener('click', e => { if (!e.target.closest('#notif,#bell')) $('#notif').hidden = true; });

/* ---------------- Boot ---------------- */
window.KK.refreshUser = renderUser;
window.KK.rerender = rerender;
/* ======================================================================
   THEME, NAV, AMBIENT RUNNERS
   ====================================================================== */
function syncTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#themeBtn').setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  $('#themeBtn').setAttribute('aria-pressed', dark);
}
$('#themeBtn').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('khelkud.theme', next); } catch (e) {}
  syncTheme();
});
syncTheme();
const navEl = $('.nav');
const navSolid = () => navEl.classList.toggle('solid', scrollY > 24 || !!document.querySelector('#events.is-on, #membership.is-on'));
addEventListener('scroll', navSolid, { passive: true }); addEventListener('hashchange', () => setTimeout(navSolid, 0)); navSolid(); setTimeout(navSolid, 100);
initStatic();
$('#spBook').addEventListener('click', () => { if (!VENUES.find(x => x.id === $('#spVenue').value)) { $('#venueList')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); toast('Pick a listed venue', ' · or browse the list below', 'i'); } });
{
  const hr0 = $('#heroRunner'), tp = $('#teasePath'), tr = $('#teaseRunner'), TL = tp ? tp.getTotalLength() : 0;
  let homeVis = true, teaseVis = false, t0 = performance.now();
  new IntersectionObserver(es => es.forEach(e => { if (e.target.id === 'hero') homeVis = e.isIntersecting; else teaseVis = e.isIntersecting; }), { threshold: .01 })
    .observe($('#hero'));
  new IntersectionObserver(es => es.forEach(e => { teaseVis = e.isIntersecting; }), { threshold: .01 }).observe($('#runTeaser'));
  const draw = now => {
    const t = (now - t0) / 1000, onHome = $('#home').classList.contains('is-on');
    if (onHome && homeVis && hr0) hr0.innerHTML = ART.figure({ pose: t * 9.5 });
    if (onHome && teaseVis && tr && TL) {
      const f = (t * .07) % 1, q = tp.getPointAtLength(f * TL), q2 = tp.getPointAtLength(Math.min(TL, f * TL + 3));
      tr.innerHTML = ART.figure({ x: q.x, y: q.y + 4, s: .42, pose: t * 9, flip: q2.x < q.x });
    }
    if (!reduced) requestAnimationFrame(draw);
  };
  const placeRunner = () => { const x = innerWidth < 700 ? 900 : innerWidth < 1100 ? 1180 : 1290; hr0?.setAttribute('transform', `translate(${x} 846) scale(${innerWidth < 700 ? .72 : 1.3})`); $('#heroSky')?.setAttribute('transform', innerWidth < 700 ? `translate(${x + 40} 470) scale(.6)` : `translate(${x - 10} 300)`); };
  placeRunner(); addEventListener('resize', placeRunner);
  if (hr0) hr0.innerHTML = ART.figure({ pose: 1.1 });
  if (reduced) { if (tr && TL) { const q = tp.getPointAtLength(TL * .35); tr.innerHTML = ART.figure({ x: q.x, y: q.y + 4, s: .42, pose: 1.1 }); } }
  else requestAnimationFrame(draw);
}

/* ======================================================================
   NAV: Sports dropdown + mobile sheet
   ====================================================================== */
function closeDD() {}
$('#mobSports').addEventListener('click', () => {
  openLayer(head('Menu') + `<div class="drawer__b"><nav class="sheet-links" aria-label="All pages">${$('#sportsMenu').innerHTML}</nav></div>`, 'drawer', 'Menu');
});

/* ======================================================================
   EVENTS
   ====================================================================== */
S.events = S.events.filter(id => EVENT[id]);
const EVF = { cat: 'all', type: '' };
const whenTxt = e => `${e.when.day}, ${e.when.time}`;
const feeTxt = e => e.fee == null ? 'To be announced' : e.fee;
const spotsTxt = e => e.spots == null ? 'To be announced' : e.spots + ' spots';
function eventCard(e, mini = false) {
  const saved = S.events.includes(e.id), C2 = EVENT_CATS[e.cat];
  const facts = e.cat === 'run' ? [['Distance', e.dist], ['Level', e.level], ['Start', e.where]] : [['Format', e.format], ['Level', e.level], ['Where', e.where]];
  return `<article class="evc evc--${e.cat}${mini ? ' evc--mini' : ''}${e.featured && !mini ? ' evc--feat' : ''}">
    <button class="evc__img" type="button" data-evopen="${e.id}" aria-label="Open ${esc(e.n)} details">${ART.eventArt(e)}<span class="evc__cat">${esc(C2.short)} · ${esc(C2.types[e.type])}</span><span class="evc__ex">Example</span></button>
    <div class="evc__b">
      <p class="evc__when">${esc(whenTxt(e))}</p>
      <h3 class="evc__n">${esc(e.n)}<span>${esc(e.sub)}</span></h3>
      ${mini ? `<p class="evc__where">${esc(e.where)}</p>` : `<p class="evc__blurb">${esc(e.blurb)}</p><dl class="evc__f">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>Fee</dt><dd>${esc(feeTxt(e))}</dd></div></dl>`}
      <div class="evc__a">${mini ? `<button class="btn btn--sm" type="button" data-evopen="${e.id}">View event</button>` : `<button class="btn btn--sm ${saved ? 'btn--white' : ''}" type="button" data-evreg="${e.id}">${saved ? 'Spot saved ✓' : 'Register now'}</button><button class="btn btn--ghost btn--sm" type="button" data-evopen="${e.id}">Details</button>`}</div>
    </div></article>`;
}
function openEvent(id) {
  const e = EVENT[id], C2 = EVENT_CATS[e.cat], saved = S.events.includes(id);
  const rows = e.cat === 'run'
    ? [['When', whenTxt(e) + ' (example)'], ['Starting location', e.where], ['Route', e.route], ['Distance', e.dist], ['Difficulty', e.level], ['Registration fee', feeTxt(e)], ['Spots', spotsTxt(e)]]
    : [['When', whenTxt(e) + ' (example)'], ['Location', e.where], ['Venue', e.venue], ['Format', e.format], ['Level', e.level], ['Registration fee', feeTxt(e)], ['Slots', spotsTxt(e)]];
  const box = openLayer(head(C2.n) + `<div class="drawer__b evd">
    <div class="evd__img">${ART.eventArt(e)}</div>
    <div><span class="tag">${esc(C2.types[e.type])}</span> <span class="tag">Example event</span></div>
    <h2 class="evd__n">${esc(e.n)}<span>${esc(e.sub)}</span></h2>
    <p class="evd__blurb">${esc(e.blurb)}</p>
    <div class="facts">${rows.map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
    <div class="evd__note"><b>Registration isn't open yet.</b> Save your spot and we'll put it on your dashboard. Once this event is confirmed, you'll get the real date, route and fee before anything is booked or paid.</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ${saved ? 'btn--white' : ''}" type="button" id="evdReg">${saved ? 'Spot saved ✓ · Remove' : 'Save my spot'}</button><a class="btn btn--ghost" href="#membership">Member early access</a></div>
  </div>`, 'drawer', e.n);
  $('#evdReg', box).addEventListener('click', () => { toggleEvent(id); closeLayer(); });
}
function toggleEvent(id) {
  const e = EVENT[id];
  if (S.events.includes(id)) { S.events = S.events.filter(x => x !== id); toast('Spot removed', e.n, '↩'); }
  else { S.events.push(id); logAct('event', e.n); notify(`Spot saved for ${e.n}. We'll confirm the date and details here first.`); toast('Spot saved', e.n + ' · on your dashboard', 'K'); }
  save(); checkAch(); renderUser(); refreshEvents();
}
function refreshEvents() {
  const on = $('[data-page].is-on')?.dataset.page;
  if (on === 'events') RENDER.events(); if (on === 'run') RENDER.run(); if (on === 'home') RENDER.home(); if (on === 'me') RENDER.me();
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-evopen]'); if (o) { e.preventDefault(); openEvent(o.dataset.evopen); return; }
  const r = e.target.closest('[data-evreg]'); if (r) { const id = r.dataset.evreg; S.events.includes(id) ? toggleEvent(id) : openEvent(id); return; }
  const c = e.target.closest('[data-evcat]'); if (c) { EVF.cat = c.dataset.evcat; EVF.type = ''; if (location.hash === '#events') RENDER.events(); }
  const t = e.target.closest('[data-evtype]'); if (t) { EVF.type = EVF.type === t.dataset.evtype ? '' : t.dataset.evtype; RENDER.events(); }
});
let rcBuilt = false;
RENDER.events = () => {
  // calendar
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const dayOf = e => DAYS.findIndex(dn => e.when.day.includes(dn));
  const mins = t => { const m = /(\d+):(\d+)\s*(am|pm)/i.exec(t); return m ? (+m[1] % 12 + (m[3].toLowerCase() === 'pm' ? 12 : 0)) * 60 + +m[2] : 0; };
  const inCat = e => EVF.cat === 'all' || e.cat === EVF.cat;
  const chip = e => `<button type="button" class="cal__ev cal__ev--${e.cat}${S.events.includes(e.id) ? ' saved' : ''}" data-evopen="${e.id}"><span class="t">${esc(e.when.time)}</span><b>${esc(e.n)}</b><small>${esc(e.sub)} · ${esc(e.where)}</small></button>`;
  $('#calGrid').innerHTML = DAYS.map((dn, k) => { const evs = EVENTS.filter(e => inCat(e) && dayOf(e) === k).sort((a, b) => mins(a.when.time) - mins(b.when.time)); return `<div class="cal__day${evs.length ? '' : ' cal__day--empty'}${k > 4 ? ' wkend' : ''}"><div class="cal__dh"><b>${dn.slice(0, 3)}</b><span>${dn}</span></div><div class="cal__list">${evs.map(chip).join('') || '<p class="cal__rest">Rest day. Or a game of your own.</p>'}</div></div>`; }).join('');
  const ong = EVENTS.filter(e => inCat(e) && dayOf(e) < 0);
  $('#calOngoing').innerHTML = ong.map(e => `<button type="button" class="cal__bar cal__bar--${e.cat}" data-evopen="${e.id}"><b>${esc(e.n)}</b><span>${esc(e.when.day)}</span></button>`).join('');
  const nx = EVENT['ev-sunday'];
  $('#evTear').innerHTML ||= `<div class="tp tp3"></div><div class="tp tp2"></div><div class="tp tp1"><i class="rings"></i><div class="tp__day">SUN</div><div class="tp__time">${esc(nx.when.time)}</div><div class="tp__n">${esc(nx.n)}</div><div class="tp__s">${esc(nx.sub)} · ${esc(nx.where)}</div><button class="btn btn--sm" type="button" data-evopen="${nx.id}">View event</button><span class="tp__ex">Example</span></div>`;
  const cats = [['all', 'Everything'], ['run', 'Run Club'], ['pickle', 'Pickleball League']];
  $('#evCat').innerHTML = cats.map(([k, n]) => `<button type="button" data-evcat="${k}" aria-pressed="${EVF.cat === k}">${n}</button>`).join('');
  const types = EVF.cat === 'all' ? [] : Object.entries(EVENT_CATS[EVF.cat].types);
  $('#evType').innerHTML = types.map(([k, n]) => `<button type="button" class="chip" data-evtype="${k}" aria-pressed="${EVF.type === k}">${n}</button>`).join('');
  const list = cat => EVENTS.filter(e => e.cat === cat && (!EVF.type || e.type === EVF.type));
  $('#run-club').hidden = EVF.cat === 'pickle'; $('#run-collection').hidden = EVF.cat === 'pickle'; $('#pickleball-league').hidden = EVF.cat === 'run';
  $('#runEvents').innerHTML = list('run').map(e => eventCard(e)).join('') || '<p class="mini-empty">No events of this type yet.</p>';
  $('#pickleEvents').innerHTML = list('pickle').map(e => eventCard(e)).join('') || '<p class="mini-empty">No events of this type yet.</p>';
  if (!rcBuilt) {
    rcBuilt = true;
    $('#rcStage').innerHTML = ART.runCollection();
    $('#rcRow').innerHTML = ART.MEDALS.map((m, i) => `<figure class="rc__m" style="--i:${i}">${ART.medalSolo(m)}<figcaption>${esc(m.n)}</figcaption></figure>`).join('');
    $('#rcX').innerHTML = ART.medalCloseup();
    new IntersectionObserver((es, ob) => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('built'); ob.unobserve(x.target); } }), { threshold: .3 }).observe($('#rcStage'));
  }
};

/* ======================================================================
   MEMBERSHIP
   ====================================================================== */
const mark3 = v => v === true ? '<span class="yes" aria-label="Included">✓</span>' : v === false ? '<span class="no" aria-label="Not included">–</span>' : esc(v);
const mcard = m => `<div class="mcard" aria-hidden="true"><div class="mcard__shine"></div><div class="mcard__top"><span class="mcard__logo">${ART.mark()}</span><span class="mcard__no">${m.no}</span></div><div class="mcard__name">${esc(m.n.toUpperCase())}</div><div class="mcard__lvl">${esc(m.lvl.toUpperCase())}</div><div class="mcard__tag">${esc(m.tag.toUpperCase())}</div></div>`;
RENDER.membership = () => {
  $('#memFan').innerHTML ||= MEMBERSHIP.map((m, k) => `<div class="fan fan--${k} mt--${m.metal}">${mcard(m)}</div>`).join('');
  $('#memTiers').innerHTML = MEMBERSHIP.map(m => { const mine = S.member?.tier === m.k; return `<article class="mt mt--${m.metal}${m.k === 'allstar' ? ' mt--mid' : ''}${mine ? ' mt--mine' : ''}">
    ${mine ? '<span class="mt__flag">Your level</span>' : ''}${mcard(m)}
    <div class="mt__b"><p class="mt__pos">${esc(m.pos)}</p><h2 class="mt__n">${esc(m.n)}</h2><p class="mt__d">${esc(m.d)}</p>
      <ul class="mt__p">${m.perks.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      <div class="mt__price">${m.price ? esc(m.price) : 'Pricing coming soon'}</div>
      <button class="btn ${mine ? 'btn--white' : ''}" type="button" data-mjoin="${m.k}">${mine ? 'On the waitlist ✓' : 'Join now'}</button></div></article>`; }).join('');
  $('#memCompare').innerHTML = `<table><caption class="sr-only">Proposed benefits by membership level</caption><thead><tr><th scope="col">Benefit (proposed)</th>${MEMBERSHIP.map(m => `<th scope="col" class="c-${m.metal}">${esc(m.n)}<small>${esc(m.lvl)}</small></th>`).join('')}</tr></thead><tbody>${MEMBER_COMPARE.map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(v => `<td>${mark3(v)}</td>`).join('')}</tr>`).join('')}<tr><th scope="row">Price</th>${MEMBERSHIP.map(m => `<td>${m.price ? esc(m.price) : 'Coming soon'}</td>`).join('')}</tr></tbody></table>`;
};
document.addEventListener('click', e => {
  const j = e.target.closest('[data-mjoin]'); if (!j) return;
  const m = MEMBERSHIP.find(x => x.k === j.dataset.mjoin);
  const box = openLayer(`<div style="display:flex;justify-content:space-between;align-items:start;gap:12px"><div><span class="tag">${esc(m.lvl)}</span><h2 class="h-m" style="margin:10px 0 6px">${esc(m.n)}: ${esc(m.tag.toLowerCase())}</h2></div><button class="x" data-close aria-label="Close">×</button></div>
    <p>Memberships aren't open yet, and nothing is charged. Join the waitlist and your chosen level shows on your dashboard and passport. We'll share pricing and confirmed benefits before launch.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="button" id="mjGo">${S.member?.tier === m.k ? 'Leave the waitlist' : 'Join the ' + esc(m.n) + ' waitlist'}</button><button class="btn btn--white" type="button" data-close>Not now</button></div>`, 'modal', 'Join ' + m.n);
  $('#mjGo', box).addEventListener('click', () => {
    if (S.member?.tier === m.k) { S.member = null; toast('Left the waitlist', '', '↩'); }
    else { if (!S.user) { closeLayer(); toast('Create your passport first', 'then join the waitlist', 'i'); account(); return; } S.member = { tier: m.k, at: Date.now() }; notify(`You're on the ${m.n} waitlist. We'll share pricing before launch.`); toast(`You're on the ${m.n} waitlist`, 'shown on your passport', '★'); }
    save(); closeLayer(); RENDER.membership(); renderUser();
  });
});

/* socials */
const SOC_ICON = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2.2 4.4 5 4.6"/>',
  facebook: '<path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4A20 20 0 0 0 15.3 4c-2.3 0-3.8 1.4-3.8 3.9v2.6H9v3h2.5V21"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.2 9.2v5.6l4.8-2.8z" fill="currentColor"/>',
  strava: '<path d="M10.5 3 4.8 14h3.4l2.3-4.4 2.3 4.4h3.4z"/><path d="m15.2 14-1.7 3.3-1.7-3.3h-2l3.7 7 3.7-7z"/>'
};
$('#socials').innerHTML = SOCIALS.map(c => `<${c.url ? `a href="${esc(c.url)}" target="_blank" rel="noopener"` : 'button type="button" data-soc'} class="soc__i soc--${c.k}" aria-label="${esc(c.n)}${c.url ? '' : ', coming soon'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SOC_ICON[c.k]}</svg><span><b>${esc(c.n)}</b><small>${c.url ? esc(c.what) : 'Coming soon'}</small></span></${c.url ? 'a' : 'button'}>`).join('');
document.addEventListener('click', e => { const b = e.target.closest('[data-soc]'); if (b) toast('Our social pages are launching soon', 'follow links will appear here', '✦'); });

checkAch(); renderUser(); route();
}
