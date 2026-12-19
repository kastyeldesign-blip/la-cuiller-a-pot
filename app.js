/* La Cuiller à Pot, comportements de la page. */

/* ------------------------------------------------------------------
   AVIS CLIENTS
   Remplacez ces exemples par de vrais avis (Tripadvisor, Google…).
   author / date / source : laissez null tant qu'ils ne sont pas connus,
   le nom s'affiche alors comme un champ à compléter.
   ATTENTION : textes et noms ci-dessous sont des exemples (sample: true).
   Remplacez-les par de vrais avis avant la mise en ligne.
------------------------------------------------------------------- */
const REVIEWS = [
  { text: 'La carte avait changé, et c’était encore meilleur.', author: 'Camille R.', sample: true },
  { text: 'Tout arrive du marché, et ça se goûte.', author: 'Thomas B.', sample: true },
  { text: 'Une formule du midi qui vaut le détour.', author: 'Léa M.', sample: true },
  { text: 'Petite salle, grande cuisine.', author: 'Julien K.', sample: true },
  { text: 'Le dessert à lui seul justifie la réservation.', author: 'Sophie W.', sample: true },
  { text: 'On s’y sent attendu dès la porte.', author: 'Marc H.', sample: true },
];

/* Horaires de service (minutes depuis minuit), jours ouverts : 2 = mardi … 6 = samedi */
const SERVICES = [[12 * 60, 13 * 60 + 30], [19 * 60, 21 * 60 + 30]];
const OPEN_DAYS = [2, 3, 4, 5, 6];
const DAY_NAMES = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- avis : rendu depuis le tableau ---------- */
(function renderReviews() {
  const track = document.querySelector('[data-reviews]');
  if (!track) return;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const item = (r, hidden) => `<li class="review"${hidden ? ' aria-hidden="true"' : ''}><blockquote><p>« ${esc(r.text)} »</p></blockquote><p class="review__by">${
    r.author ? esc(r.author) + (r.date ? `, ${esc(r.date)}` : '') : '<span class="fill" data-fill="review-author">Nom du client</span>'
  }</p></li>`;
  track.innerHTML = REVIEWS.map((r) => item(r, false)).join('') + REVIEWS.map((r) => item(r, true)).join('');
})();

/* ---------- boucle avec pause (survol, focus, bouton, hors écran) ---------- */
document.querySelectorAll('[data-loop]').forEach((el) => {
  const btn = el.closest('section').querySelector('[data-loop-toggle]');
  const s = { seen: false, hover: false, focus: false, held: reduced.matches };
  const sync = () => {
    el.classList.toggle('is-running', s.seen && !s.hover && !s.focus && !s.held);
    if (btn) { btn.textContent = s.held ? 'Lecture' : 'Pause'; btn.setAttribute('aria-pressed', String(s.held)); }
  };
  btn?.addEventListener('click', () => { s.held = !s.held; sync(); });
  [['pointerenter', 'hover', true], ['pointerleave', 'hover', false], ['focusin', 'focus', true], ['focusout', 'focus', false]]
    .forEach(([t, k, v]) => el.addEventListener(t, () => { s[k] = v; sync(); }));
  new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; sync(); }).observe(el);
  sync();
});

/* ---------- ouvert / fermé, heure de Paris ---------- */
function parisNow() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
  return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() };
}
const fmt = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;

function nextOpening(day, min) {
  if (OPEN_DAYS.includes(day)) {
    const next = SERVICES.find(([a]) => min < a);
    if (next) return `réouverture à ${fmt(next[0])}`;
  }
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    if (OPEN_DAYS.includes(d)) return `réouverture ${i === 1 ? 'demain' : DAY_NAMES[d]} à ${fmt(SERVICES[0][0])}`;
  }
  return '';
}

function updateStatus() {
  const el = document.querySelector('[data-status]');
  if (!el) return;
  const { day, min } = parisNow();
  const service = OPEN_DAYS.includes(day) && SERVICES.find(([a, b]) => min >= a && min < b);
  el.dataset.state = service ? 'open' : 'closed';
  el.querySelector('[data-status-state]').textContent = service ? 'Ouvert' : 'Fermé';
  el.querySelector('[data-status-detail]').textContent = service ? `, service jusqu’à ${fmt(service[1])}` : `, ${nextOpening(day, min)}`;
  document.querySelectorAll('[data-week] li').forEach((li) => li.toggleAttribute('data-today', Number(li.dataset.day) === day));
}
updateStatus();
setInterval(updateStatus, 60 * 1000);

/* ---------- onglets de la carte ---------- */
(function tabs() {
  const list = document.querySelector('.carte__tabs');
  if (!list) return;
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); select(tabs[(i + k + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
  select(tabs[0]);
  document.querySelectorAll('[data-open-tab]').forEach((a) => a.addEventListener('click', () => select(document.getElementById(a.dataset.openTab))));
})();

/* ---------- menu mobile ---------- */
(function menu() {
  const nav = document.querySelector('[data-nav]');
  const btn = nav.querySelector('[data-menu]');
  const set = (open) => { nav.toggleAttribute('data-open', open); btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Fermer' : 'Menu'; };
  btn.addEventListener('click', () => set(!nav.hasAttribute('data-open')));
  nav.querySelectorAll('.nav__links a').forEach((a) => a.addEventListener('click', () => set(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.hasAttribute('data-open')) { set(false); btn.focus(); } });
})();

/* ---------- teinte continue + lien actif ---------- */
(function tones() {
  const links = [...document.querySelectorAll('.nav__links a')];
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    document.body.dataset.tone = e.target.dataset.tone || 'base';
    const id = e.target.id;
    links.forEach((a) => {
      const on = !!id && a.getAttribute('href') === `#${id}` && !a.dataset.openTab && !a.dataset.section;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }), { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('[data-tone]:not(body)').forEach((s) => io.observe(s));
})();

/* ---------- mouvements liés au défilement ---------- */
const motionOK = () => !reduced.matches;
if (motionOK()) root.classList.add('motion');

/* mots de la citation du chef */
const quote = document.querySelector('[data-words]');
if (quote && motionOK()) {
  const words = quote.textContent.trim().split(/\s+/);
  quote.setAttribute('aria-label', quote.textContent.trim());
  quote.innerHTML = words.map((w, i) => `<span class="word" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
  quote.style.setProperty('--n', words.length);
}

const nav = document.querySelector('[data-nav]');
const hero = document.querySelector('.hero');
const heroLetters = [...document.querySelectorAll('.hero__letters .w > span')];
const chef = document.querySelector('.chef');
const chefTrack = document.querySelector('.chef__track');
const zflow = document.querySelector('[data-zflow]');
const zTrack = zflow?.querySelector('.zflow__track');
const zTitle = zflow?.querySelector('.zflow__title');
const zItems = zflow ? [...zflow.querySelectorAll('.zflow__item')] : [];
const zCards = zflow ? [...zflow.querySelectorAll('.zflow__card')] : [];
const zCardVars = zCards.map((el) => ['--o', '--fx', '--fy', '--fr'].map((n) => parseFloat(el.style.getPropertyValue(n))));

/* profondeur : chaque photo part du fond et traverse l'écran */
const PERSPECTIVE = 900, SPACING = 1000, ENTER = 650, LEAD = 0, FAR = 3400;
/* la section épinglée se joue en deux temps : d'abord les quatre assiettes, ensuite les plats */
/* section 3 en trois temps : arrivée des assiettes, leur départ en profondeur, puis les plats */
/* les quatre assiettes entrent d'elles-mêmes (IN_MS) dès que la section arrive ; le défilement ne pilote que la suite */
const IN_MS = 1900, CARDS_OUT_FROM = 0.08, CARDS_OUT = 0.15, DISHES_FROM = 0.17;
const zs = { target: 0, cur: 0, last: 0, running: false, ready: false, slots: null, inStart: -1 };
/* même fondu en profondeur pour toutes les photos : 100 % devant, 80 %, puis 50 %, puis plus rien */
const depthFade = (z) => (z >= 250 ? 1
  : z >= -750 ? 0.8 + 0.2 * (z + 750) / 1000
  : z >= -1750 ? 0.5 + 0.3 * (z + 1750) / 1000
  : 0.5 * clamp(1 - (-1750 - z) / 1250));
const TRAVEL = (zItems.length - 1) * SPACING + ENTER + FAR - LEAD;
if (root.classList.contains("motion")) [...zCards, ...zItems].forEach((el) => { const im = el.querySelector("img"); if (im) im.loading = "eager"; });

function progressOf(track) {
  const r = track.getBoundingClientRect();
  const span = r.height - innerHeight;
  return span > 0 ? clamp(-r.top / span) : 0;
}

let lastY = scrollY, ticking = false;
function frame() {
  ticking = false;
  const y = scrollY;

  /* barre de navigation : se cache en descendant, revient en remontant */
  nav.classList.toggle('is-scrolled', y > 24);
  if (!nav.hasAttribute('data-open')) {
    if (y > lastY + 4 && y > innerHeight * 0.6) nav.classList.add('is-hidden');
    else if (y < lastY - 4 || y < 80) nav.classList.remove('is-hidden');
  }
  lastY = y;

  if (!motionOK()) return;

  /* le mot du héros se disperse en sortant */
  const exit = clamp(y / (hero.offsetHeight * 0.85));
  heroLetters.forEach((s) => s.style.setProperty('--exit', exit.toFixed(4)));

  /* la phrase du chef s'allume mot à mot */
  if (chef && chefTrack) chef.style.setProperty('--p', progressOf(chefTrack).toFixed(4));

  /* section 3 : la progression du défilement est lissée puis rendue par sa propre boucle */
  if (zTrack && (zCards.length || zItems.length)) {
    zs.target = progressOf(zTrack);
    if (!zs.ready) { zs.ready = true; zs.cur = zs.target; }
    /* l'entrée se déclenche dès que 40 % de la section est à l'écran, et se rejoue si l'on remonte au-dessus */
    const zTop = zTrack.getBoundingClientRect().top;
    if (zs.inStart < 0 && zTop < innerHeight * 0.6) zs.inStart = performance.now();
    else if (zs.inStart >= 0 && zTop > innerHeight) zs.inStart = -1;
    kickZ();
  }
}

function measureZ() {
  const W = zCards[0]?.offsetParent?.offsetWidth || innerWidth;
  zs.slots = zCards.map((el) => ({
    cx: el.offsetLeft + el.offsetWidth / 2, cy: el.offsetTop + el.offsetHeight / 2,
    w: W, h: el.offsetHeight,
  }));
}
const smooth = (t) => t * t * (3 - 2 * t);
function drawZ(P, now) {
  if (!zs.slots) measureZ();
  /* 1. les quatre assiettes descendent du haut et se répartissent, en courbe, jusqu'à leur place */
  const arrive = zs.inStart < 0 ? 0 : clamp((now - zs.inStart) / IN_MS);
  zCards.forEach((el, i) => {
    const s = zs.slots[i];
    const [o, , , fr] = zCardVars[i];
    const t = clamp((arrive - i * 0.12) / 0.64);
    const e = smooth(t), k = 1 - e;
    /* départ : au-dessus du cadre, au centre ; la courbe descend d'abord, puis s'ouvre vers chaque place */
    const sx = s.w / 2 + (i - 1.5) * 14 - s.cx, sy = -(s.h / 2 + 60) - s.cy;
    const qx = sx * 0.9, qy = sy * 0.12;
    const x = k * k * sx + 2 * k * e * qx, y = k * k * sy + 2 * k * e * qy;
    /* 2. ce sont les premières à réagir au défilement : elles reculent dans la profondeur et s'effacent */
    const u = smooth(clamp((P - CARDS_OUT_FROM - i * 0.025) / CARDS_OUT));
    const z = -u * 3200;
    const op = o * clamp(t * 2.2) * Math.min(1, depthFade(z) / depthFade(0));
    el.style.opacity = op.toFixed(3);
    el.style.visibility = op <= 0.001 ? 'hidden' : 'visible';
    el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(1)}px) rotate(${(fr * k).toFixed(3)}deg) scale(${(0.82 + 0.18 * e).toFixed(4)})`;
  });

  /* 3. puis les plats du cadre « Dishes » prennent le relais, traversent la profondeur et s'effacent */
  const p = clamp((P - DISHES_FROM) / (1 - DISHES_FROM));
  const vw = innerWidth / 100, vh = innerHeight / 100;
  zItems.forEach((el, i) => {
    const d = p * TRAVEL - i * SPACING + LEAD;
    const z = ENTER - d;
    const o = d < 0 ? 0 : Math.min(clamp(d / 450), depthFade(z));
    const x = parseFloat(el.style.getPropertyValue('--x')) * vw;
    const yy = parseFloat(el.style.getPropertyValue('--y')) * vh;
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o <= 0.001 || z > PERSPECTIVE - 120 ? 'hidden' : 'visible';
    el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, ${z.toFixed(1)}px)`;
  });
}
function tickZ(now) {
  const dt = zs.last ? Math.min(0.05, (now - zs.last) / 1000) : 1 / 60;
  zs.last = now;
  const diff = zs.target - zs.cur;
  zs.cur = Math.abs(diff) < 0.0003 ? zs.target : zs.cur + diff * (1 - Math.exp(-dt * 6));
  drawZ(zs.cur, now);
  const entering = zs.inStart >= 0 && now - zs.inStart < IN_MS + 50;
  if (zs.cur !== zs.target || entering) requestAnimationFrame(tickZ);
  else { zs.running = false; zs.last = 0; }
}
function kickZ() { if (!zs.running) { zs.running = true; requestAnimationFrame(tickZ); } }
const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } kickDeck(); };
addEventListener('scroll', request, { passive: true });
addEventListener('resize', () => { measureDeck(); zs.slots = null; request(); });

/* ---------- les assiettes du héros : arrivent en flot, suivent la souris, s'effacent au défilement ---------- */
const deck = document.querySelector('[data-deck]');
const cards = deck ? [...deck.querySelectorAll('.deck__card')] : [];
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const FLOW_MS = 1300, FLOW_STAGGER = 120;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const lim = (v, m) => Math.max(-m, Math.min(m, v));
/* un ressort amorti par axe et par photo : chacune a son propre poids, dépasse à peine, puis se pose */
const spring = () => ({ x: 0, v: 0 });
const AXES = ['rx', 'ry', 'rz', 'tx', 'ty'];
function step(sp, target, k, dt) {
  const c = 2 * Math.sqrt(k) * 0.7;                 /* amortissement : un léger rebond, jamais de tremblement */
  sp.v += (k * (target - sp.x) - c * sp.v) * dt;
  sp.x += sp.v * dt;
  return Math.abs(sp.v) > 0.02 || Math.abs(target - sp.x) > 0.02;
}
const ds = { start: -1, last: 0, running: false, dirty: false, slots: [], px: 0, py: 0, vx: 0, vy: 0, t: 0, inside: false };

function measureDeck() {
  ds.slots = cards.map((el, i) => {
    const cx = el.offsetLeft + el.offsetWidth / 2, cy = el.offsetTop + el.offsetHeight / 2;
    const prev = ds.slots[i];
    return {
      cx, cy,
      k: 60 + i * 14,                                 /* raideur : les photos ne réagissent pas toutes au même rythme */
      depth: 0.7 + i * 0.18,
      s: prev?.s || Object.fromEntries(AXES.map((n) => [n, spring()])),
    };
  });
}

function drawDeck(now) {
  const dt = ds.last ? Math.min(0.034, (now - ds.last) / 1000) : 1 / 60;
  ds.last = now;
  const heroH = hero.offsetHeight, y = scrollY;
  const fade = 1 - clamp((y / heroH - 0.2) / 0.45);                   /* restent en place et s'effacent en quittant le héros */
  /* la vitesse du geste retombe d'elle-même quand la souris s'arrête */
  const decay = Math.exp(-dt * 5);
  ds.vx *= decay; ds.vy *= decay;
  const box = deck.getBoundingClientRect();
  let busy = false;
  cards.forEach((el, i) => {
    const s = ds.slots[i], sp = s.s;
    const e = ds.start < 0 ? 0 : easeOut(clamp((now - ds.start - i * FLOW_STAGGER) / FLOW_MS));
    if (e < 1) busy = true;
    /* cibles : la photo se tourne vers le pointeur et se balance selon la vitesse du geste */
    let trx = 0, tryy = 0, ttx = 0, tty = 0, trz = 0;
    if (ds.inside) {
      const ax = (ds.px - (box.left + s.cx)) / innerWidth, ay = (ds.py - (box.top + s.cy)) / innerHeight;
      tryy = lim(ax * 26, 13);
      trx = lim(-ay * 22, 10);
      ttx = lim(ax * 28 * s.depth, 22);
      tty = lim(ay * 20 * s.depth, 16);
      trz = lim(ax * 3, 2.5);
    }
    trz += lim(ds.vx * 0.0035 * s.depth, 8);
    const targets = { rx: trx, ry: tryy, rz: trz, tx: ttx, ty: tty };
    for (const n of AXES) if (step(sp[n], targets[n], s.k, dt)) busy = true;
    /* le flot d'entrée : une courbe depuis le bas de l'écran */
    const k = 1 - e;
    const fx = k * k * (-innerWidth * 0.45 - i * 40) + 2 * k * e * (-innerWidth * 0.12);
    const fy = k * k * (innerHeight * 0.7 + i * 30) + 2 * k * e * (-innerHeight * 0.18);
    const fr = (-50 + i * 6) * k;
    const sc = 0.72 + 0.28 * e;
    const o = clamp(e * 3) * fade;
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o <= 0.001 ? 'hidden' : 'visible';
    el.style.transform =
      `translate3d(${(sp.tx.x + fx).toFixed(2)}px, ${(sp.ty.x + fy).toFixed(2)}px, 0) ` +
      `perspective(1100px) rotateX(${sp.rx.x.toFixed(3)}deg) rotateY(${sp.ry.x.toFixed(3)}deg) ` +
      `rotate(${(sp.rz.x + fr).toFixed(3)}deg) scale(${sc.toFixed(4)})`;
  });
  return busy;
}

function tickDeck(now) {
  const more = drawDeck(now) || ds.dirty;
  ds.dirty = false;
  if (more && scrollY < hero.offsetHeight * 1.1) requestAnimationFrame(tickDeck);
  else { ds.running = false; ds.last = 0; }
}
function kickDeck() {
  if (!cards.length || !motionOK() || ds.start < 0) return;
  ds.dirty = true;
  if (!ds.running) { ds.running = true; requestAnimationFrame(tickDeck); }
}
function startDeck() {
  if (!cards.length || !motionOK()) return;
  measureDeck();
  ds.start = performance.now() + 120;
  kickDeck();
}
addEventListener('pointermove', (e) => {
  if (!finePointer.matches || e.pointerType !== 'mouse') return;
  const t = e.timeStamp, gap = (t - ds.t) / 1000;
  if (ds.inside && gap > 0 && gap < 0.1) {
    ds.vx = ds.vx * 0.7 + ((e.clientX - ds.px) / gap) * 0.3;
    ds.vy = ds.vy * 0.7 + ((e.clientY - ds.py) / gap) * 0.3;
  }
  ds.px = e.clientX; ds.py = e.clientY; ds.t = t; ds.inside = true;
  kickDeck();
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { ds.inside = false; kickDeck(); });

/* ---------- ouverture : le carré de fond s'agrandit jusqu'à devenir la page ---------- */
const loader = document.querySelector('.loader');
function reveal() {
  const tile = loader?.querySelector('.loader__tile');
  const square = tile?.querySelector('.loader__square');
  const mark = tile?.querySelector('.loader__mark');
  if (!square || !root.classList.contains('is-loading')) { root.classList.remove('is-loading'); startDeck(); return; }
  /* fige la respiration là où elle en est */
  const from = parseFloat(getComputedStyle(tile).scale) || 1;
  tile.style.animation = 'none';
  tile.style.scale = String(from);
  /* la cuillère redescend par où elle est entrée (le cadre de l'icône la masque), puis le carré grandit */
  const SINK_MS = 460;
  const spoon = mark?.querySelector('g');
  if (spoon) {
    spoon.style.animation = 'none';
    spoon.animate([{ transform: 'none' }, { transform: 'translateY(300px)' }], { duration: SINK_MS, easing: 'cubic-bezier(0.55, 0, 0.8, 0.25)', fill: 'forwards' });
  }
  const cover = (Math.hypot(innerWidth, innerHeight) / (square.offsetWidth * from)) * 1.04;
  const radius = getComputedStyle(square).borderRadius;
  const grow = square.animate(
    [{ scale: 1, borderRadius: radius }, { scale: cover, borderRadius: '0px' }],
    { duration: 950, delay: SINK_MS + 20, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }
  );
  grow.finished.then(() => {
    root.classList.remove('is-loading');
    loader.remove();
    startDeck();
  });
}
if (root.classList.contains('is-loading')) {
  const ready = Promise.all([
    document.fonts?.ready,
    ...cards.map((el) => el.querySelector('img')?.decode().catch(() => {})),
  ]);
  const atLeast = new Promise((r) => setTimeout(r, 1300));
  const atMost = new Promise((r) => setTimeout(r, 3500));
  Promise.race([Promise.all([ready, atLeast]), atMost]).then(reveal);
} else {
  startDeck();
}
frame();

/* ---------- le chef : son nom ouvre un panneau qui glisse depuis la droite ---------- */
let lenisRef = null;
const chefPanel = document.getElementById('chef-panel');
const chefName = document.querySelector('.chef__name');
if (chefPanel && chefName && typeof chefPanel.showModal === 'function') {
  const sheet = chefPanel.querySelector('.chef-panel__sheet');
  let closing = false;
  const openChef = () => {
    if (chefPanel.open) return;
    root.style.setProperty("--sbw", `${innerWidth - root.clientWidth}px`);
    chefPanel.showModal();
    lenisRef?.stop();
    /* deux images plus tard, pour que la transition parte bien de l'état fermé */
    requestAnimationFrame(() => requestAnimationFrame(() => chefPanel.classList.add('is-open')));
  };
  const finish = () => {
    if (!closing) return;
    closing = false;
    chefPanel.close();
    lenisRef?.start();
    chefName.focus({ preventScroll: true });
  };
  const closeChef = () => {
    if (!chefPanel.open || closing) return;
    closing = true;
    chefPanel.classList.remove('is-open');
    if (!motionOK()) return finish();
    const onEnd = (e) => { if (e.target === sheet && e.propertyName === 'translate') { sheet.removeEventListener('transitionend', onEnd); finish(); } };
    sheet.addEventListener('transitionend', onEnd);
    setTimeout(finish, 900);
  };
  chefName.addEventListener('click', openChef);
  chefPanel.querySelector('.chef-panel__close')?.addEventListener('click', closeChef);
  chefPanel.addEventListener('cancel', (e) => { e.preventDefault(); closeChef(); });
  chefPanel.addEventListener('click', (e) => { if (e.target === chefPanel) closeChef(); });
}

/* ---------- défilement doux (Lenis), coupé si mouvement réduit ---------- */
addEventListener('load', () => {
  if (!motionOK() || typeof window.Lenis !== 'function') return;
  const lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
  lenisRef = lenis;
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
  lenis.on('scroll', request);
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { offset: a.getAttribute('href') === '#accueil' ? 0 : -8, duration: 1.4 });
    history.replaceState(null, '', a.getAttribute('href'));
  }));
});

reduced.addEventListener?.('change', () => location.reload());
