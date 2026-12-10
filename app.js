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

/* profondeur : chaque photo part du fond et traverse l'écran */
const PERSPECTIVE = 900, SPACING = 1000, ENTER = 650, LEAD = 2400, FAR = 3400;
const TRAVEL = (zItems.length - 1) * SPACING + ENTER + FAR - LEAD;
if (root.classList.contains("motion")) zItems.forEach((el) => { const im = el.querySelector("img"); if (im) im.loading = "eager"; });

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

  /* tunnel de photos sur l'axe Z */
  if (zTrack && zItems.length) {
    const p = progressOf(zTrack);
    const vw = innerWidth / 100, vh = innerHeight / 100;
    zItems.forEach((el, i) => {
      const d = p * TRAVEL - i * SPACING + LEAD;      /* distance travelled since it passed the camera */
      const z = ENTER - d;
      const fadeIn = clamp(d / 450);
      const depth = z >= 250 ? 1
        : z >= -750 ? 0.8 + 0.2 * (z + 750) / 1000      /* front 100% -> second 80% */
        : z >= -1750 ? 0.5 + 0.3 * (z + 1750) / 1000    /* second 80% -> third 50% */
        : 0.5 * clamp(1 - (-1750 - z) / 1250);           /* third 50% -> gone */
      const o = d < 0 ? 0 : Math.min(fadeIn, depth);
      const x = parseFloat(el.style.getPropertyValue('--x')) * vw;
      const yy = parseFloat(el.style.getPropertyValue('--y')) * vh;
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o <= 0.001 || z > PERSPECTIVE - 120 ? 'hidden' : 'visible';
      el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, ${z.toFixed(1)}px)`;
    });
  }
}
const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
addEventListener('scroll', request, { passive: true });
addEventListener('resize', request);
frame();

/* ---------- défilement doux (Lenis), coupé si mouvement réduit ---------- */
addEventListener('load', () => {
  if (!motionOK() || typeof window.Lenis !== 'function') return;
  const lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true });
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
