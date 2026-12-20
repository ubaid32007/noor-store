(function () {
'use strict';

/* ---------- Helpers ---------- */
var $ = function (s, r) { return (r || document).querySelector(s); };
var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var CONFIG = { name: 'Noor Parfumerie', currency: 'PKR', freeShipping: 15000, shipping: 300 };
var fmt = function (n) { return CONFIG.currency + ' ' + Math.round(n).toLocaleString('en-US'); };
var store = {
  get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
};

function api(path, opts) {
  opts = opts || {};
  var o = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
  if (opts.body) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(opts.body); }
  return fetch(path, o).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (!r.ok) { var e = new Error(j.error || 'Something went wrong. Please try again.'); e.status = r.status; throw e; }
      return j;
    });
  });
}

/* ---------- Catalogue (loaded from the server) ---------- */
var FAMILY_DESC = {
  Floral: 'Rose, jasmine and petals, from sheer to heady.',
  Woody: 'Sandalwood, cedar and oud, dry and warm.',
  Fresh: 'Salt, citrus and green leaves, light on skin.',
  Oriental: 'Saffron, amber and incense, rich and resinous.',
  Gourmand: 'Tea, vanilla and almond, edible warmth.'
};
var PRODUCTS = [];
var FAMILIES = [];
var loaded = false;

function normalize(p, i) {
  return {
    id: p.id, name: p.name, family: p.family, gender: p.gender, desc: p.description,
    color: p.color, cap: p.cap, shape: p.shape, image: p.image, isSet: p.isSet,
    notes: p.notes, occ: p.occ, intensity: p.intensity, longevity: p.longevity, projection: p.projection,
    sizes: p.sizes.map(function (s) { return { k: s.label, p: s.price, stock: s.stock }; })
  };
}
var byId = function (id) { for (var i = 0; i < PRODUCTS.length; i++) { if (PRODUCTS[i].id === id) return PRODUCTS[i]; } return null; };
var sizeOf = function (p, k) { for (var i = 0; i < p.sizes.length; i++) { if (p.sizes[i].k === k) return p.sizes[i]; } return null; };
var minPrice = function (p) { return Math.min.apply(null, p.sizes.map(function (s) { return s.p; })); };
var inStock = function (p) { return p.sizes.some(function (s) { return s.stock > 0; }); };
var allNotes = function (p) { return p.notes.top.concat(p.notes.heart, p.notes.base); };

function loadStore() {
  return api('/api/store').then(function (d) {
    var s = d.settings;
    CONFIG.name = s.storeName; CONFIG.currency = s.currency;
    CONFIG.freeShipping = s.freeShippingOver; CONFIG.shipping = s.shippingFee;
    CONFIG.email = s.contactEmail; CONFIG.phone = s.contactPhone; CONFIG.whatsapp = s.whatsapp;
    CONFIG.hours = s.hours; CONFIG.announcement = s.announcement;
    PRODUCTS = d.products.map(normalize);
    var n = 0; PRODUCTS.forEach(function (p) { p.no = p.isSet ? 0 : ++n; });
    var seen = {}; FAMILIES = [];
    PRODUCTS.forEach(function (p) { if (!p.isSet && !seen[p.family]) { seen[p.family] = 1; FAMILIES.push({ k: p.family, d: FAMILY_DESC[p.family] || '' }); } });
    loaded = true;
  });
}

/* ---------- Bottle drawing ---------- */
var uid = 0;
function shade(hex, amt) {
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  var f = function (c) { return Math.max(0, Math.min(255, Math.round(amt < 0 ? c + c * amt : c + (255 - c) * amt))); };
  return '#' + [f(r), f(g), f(b)].map(function (x) { return x.toString(16).padStart(2, '0'); }).join('');
}
var SHAPES = {
  rect: { d: 'M32 40h56a10 10 0 0 1 10 10v92a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10z', level: 72, label: { x: 44, y: 86, w: 32, h: 40 } },
  tall: { d: 'M40 40h40a8 8 0 0 1 8 8v100a8 8 0 0 1-8 8H40a8 8 0 0 1-8-8V48a8 8 0 0 1 8-8z', level: 66, label: { x: 46, y: 82, w: 28, h: 44 } },
  flask: { d: 'M44 40h32l22 30v72a10 10 0 0 1-10 10H32a10 10 0 0 1-10-10V70z', level: 78, label: { x: 44, y: 92, w: 32, h: 36 } },
  round: { d: 'M8 98a52 52 0 1 0 104 0a52 52 0 1 0-104 0z', level: 76, label: { x: 44, y: 84, w: 32, h: 40 } }
};
function bottle(p, forceSvg) {
  if (p.image && !forceSvg) return '<img class="photo" src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy">';
  if (p.isSet || p.shape === 'vials') return vials();
  var s = SHAPES[p.shape] || SHAPES.rect, id = 'b' + (uid++), L = s.label, c2 = shade(p.color, -0.3), capHi = shade(p.cap, 0.25);
  return '<svg class="bottle" viewBox="0 0 120 170" role="img" aria-label="' + esc(p.name) + ' bottle" xmlns="http://www.w3.org/2000/svg">' +
    '<defs><clipPath id="' + id + 'c"><path d="' + s.d + '"/></clipPath>' +
    '<linearGradient id="' + id + 's" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".38"/><stop offset=".38" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".24"/></linearGradient>' +
    '<linearGradient id="' + id + 'l" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + p.color + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>' +
    '<rect x="54" y="30" width="12" height="20" fill="' + capHi + '"/>' +
    '<rect x="45" y="6" width="30" height="26" rx="4" fill="' + p.cap + '"/>' +
    '<rect x="49" y="10" width="4" height="18" rx="2" fill="#FFFFFF" fill-opacity=".22"/>' +
    '<path class="b-glass" d="' + s.d + '"/>' +
    '<g clip-path="url(#' + id + 'c)"><rect x="0" y="' + s.level + '" width="120" height="' + (170 - s.level) + '" fill="url(#' + id + 'l)"/>' +
    '<rect x="0" y="' + s.level + '" width="120" height="3" fill="#FFFFFF" fill-opacity=".35"/>' +
    '<rect x="0" y="0" width="120" height="170" fill="url(#' + id + 's)"/></g>' +
    '<path class="b-outline" d="' + s.d + '"/>' +
    '<rect class="b-label" x="' + L.x + '" y="' + L.y + '" width="' + L.w + '" height="' + L.h + '" rx="2"/>' +
    '<text class="b-t" x="' + (L.x + L.w / 2) + '" y="' + (L.y + 11) + '" font-size="6" letter-spacing="1.6">NOOR</text>' +
    '<text class="b-t" x="' + (L.x + L.w / 2) + '" y="' + (L.y + L.h / 2 + 8) + '" font-size="13">N°' + (p.no || '') + '</text>' +
    '<text class="b-t" x="' + (L.x + L.w / 2) + '" y="' + (L.y + L.h - 5) + '" font-size="4.6" letter-spacing="1">EAU DE PARFUM</text>' +
    '</svg>';
}
function vials() {
  var cols = [['#D9628A', '#8C2F52'], ['#E8C766', '#8A6B1C'], ['#3E8FA3', '#1F4551']], out = '';
  var xs = [10, 46, 82], hs = [96, 112, 88];
  for (var i = 0; i < 3; i++) {
    var x = xs[i], h = hs[i], y = 160 - h, c = cols[i];
    out += '<rect x="' + (x + 8) + '" y="' + (y - 14) + '" width="12" height="16" rx="2" fill="' + c[1] + '"/>' +
      '<rect x="' + x + '" y="' + y + '" width="28" height="' + h + '" rx="7" class="b-glass"/>' +
      '<rect x="' + (x + 1) + '" y="' + (y + h * 0.4) + '" width="26" height="' + (h * 0.6 - 1) + '" rx="6" fill="' + c[0] + '"/>' +
      '<rect x="' + x + '" y="' + y + '" width="28" height="' + h + '" rx="7" class="b-outline"/>' +
      '<rect x="' + (x + 4) + '" y="' + (y + 8) + '" width="4" height="' + (h - 24) + '" rx="2" fill="#FFFFFF" fill-opacity=".3"/>';
  }
  return '<svg class="bottle" viewBox="0 0 120 170" role="img" aria-label="Sample vials" xmlns="http://www.w3.org/2000/svg">' + out + '</svg>';
}

/* ---------- State ---------- */
var state = { family: 'All', gender: 'All', sort: 'featured', q: '' };
var cart = [];
var promo = null; // {code, percent}
var saveCart = function () { store.set('noor-cart', cart); store.set('noor-promo', promo); };
var keyOf = function (id, size) { return id + '|' + size; };

// Drop anything that no longer exists and cap quantities at what is in stock.
function sanitizeCart() {
  var raw = store.get('noor-cart'), out = [];
  if (!loaded) return;
  if (Array.isArray(raw) && !cart.length) cart = raw;
  cart.forEach(function (i) {
    var p = i && byId(i.id), s = p && sizeOf(p, i.size), q = Math.floor(Number(i && i.qty));
    if (p && s && s.stock > 0 && q > 0) out.push({ id: i.id, size: i.size, qty: Math.min(20, s.stock, q) });
  });
  cart = out;
  var pr = store.get('noor-promo');
  if (!promo && pr && typeof pr.code === 'string' && pr.percent > 0) promo = { code: pr.code, percent: pr.percent };
  saveCart();
}

/* ---------- Page chrome from settings ---------- */
function renderChrome() {
  var a = $('#announce');
  if (CONFIG.announcement) { a.textContent = CONFIG.announcement; a.hidden = false; } else { a.hidden = true; }
  $('#perks').innerHTML = (CONFIG.freeShipping > 0 ? '<li>Free shipping over ' + fmt(CONFIG.freeShipping) + '</li>' : '') + '<li>Cash on delivery</li><li>Discovery set to try before you buy</li>';
  var c = [];
  if (CONFIG.email) c.push('<li>' + esc(CONFIG.email) + '</li>');
  if (CONFIG.phone) c.push('<li>' + esc(CONFIG.phone) + '</li>');
  if (CONFIG.whatsapp) c.push('<li><a href="https://wa.me/' + esc(CONFIG.whatsapp) + '" rel="noopener">Message us on WhatsApp</a></li>');
  if (CONFIG.hours) c.push('<li>' + esc(CONFIG.hours) + '</li>');
  $('#ft-contact').innerHTML = c.join('');
}

/* ---------- Hero, families ---------- */
function renderHero() {
  var pick = PRODUCTS.filter(function (p) { return !p.isSet; }).slice(0, 3);
  while (pick.length && pick.length < 3) pick.push(pick[0]);
  if (!pick.length) { $('#stage').innerHTML = ''; return; }
  var a = pick[0], b = pick[1], c = pick[2];
  var tag = function (p, cls) { return '<span class="note-tag ' + cls + '" style="--c:' + esc(p.color) + '"><i></i>' + esc((p.notes.heart[0] || p.notes.top[0] || p.family)) + '</span>'; };
  $('#stage').innerHTML =
    '<div class="b b1">' + bottle(a, true) + '</div><div class="b b2">' + bottle(b, true) + '</div><div class="b b3">' + bottle(c, true) + '</div>' +
    tag(a, 'nt1') + tag(b, 'nt2') + tag(c, 'nt3');
}
function renderFamilies() {
  $('#fam-grid').style.gridTemplateColumns = FAMILIES.length && FAMILIES.length < 5 ? 'repeat(' + FAMILIES.length + ',1fr)' : '';
  $('#fam-grid').innerHTML = FAMILIES.map(function (f) {
    var n = PRODUCTS.filter(function (p) { return p.family === f.k; }).length;
    return '<button class="fam" data-act="family" data-v="' + esc(f.k) + '"><span class="count">' + n + (n === 1 ? ' fragrance' : ' fragrances') + '</span><h3>' + esc(f.k) + '</h3><p>' + esc(f.d) + '</p></button>';
  }).join('');
}

/* ---------- Shop ---------- */
function renderChips() {
  var all = ['All'].concat(FAMILIES.map(function (f) { return f.k; }));
  $('#chips').innerHTML = all.map(function (k) {
    return '<button type="button" class="chip" data-act="chip" data-v="' + esc(k) + '" aria-pressed="' + (state.family === k) + '">' + esc(k) + '</button>';
  }).join('');
}
function visible() {
  var q = state.q.trim().toLowerCase();
  var list = PRODUCTS.filter(function (p) {
    if (state.family !== 'All' && p.family !== state.family) return false;
    if (state.gender !== 'All' && p.gender !== state.gender) return false;
    if (q) {
      var hay = (p.name + ' ' + p.family + ' ' + p.gender + ' ' + allNotes(p).join(' ') + (p.isSet ? ' sample vials set' : '')).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });
  if (state.sort === 'asc') list.sort(function (a, b) { return minPrice(a) - minPrice(b); });
  else if (state.sort === 'desc') list.sort(function (a, b) { return minPrice(b) - minPrice(a); });
  else if (state.sort === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name); });
  return list;
}
function card(p) {
  var notes = p.isSet ? 'One vial of every fragrance' : p.notes.top.slice(0, 1).concat(p.notes.heart.slice(0, 1), p.notes.base.slice(0, 1)).join(' · ').toLowerCase();
  var out = !inStock(p);
  return '<article class="card">' +
    '<button class="card-media" data-act="open-product" data-id="' + esc(p.id) + '" style="--c:' + esc(p.color) + '" aria-label="View ' + esc(p.name) + '">' + bottle(p) +
    '<span class="tag' + (out ? ' soldout' : '') + '">' + esc(out ? 'Sold out' : (p.isSet ? 'Sample set' : p.gender)) + '</span></button>' +
    '<div class="card-body"><span class="fam-line">' + esc(p.isSet ? 'Discovery' : p.family) + '</span><h3>' + esc(p.name) + '</h3><p class="notes-line">' + esc(notes) + '</p>' +
    '<div class="card-foot"><span class="price">' + (p.sizes.length > 1 ? '<small>from</small>' : '') + fmt(minPrice(p)) + '</span>' +
    '<button class="btn btn-sm" data-act="quick-add" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + ' aria-label="Add ' + esc(p.name) + ' to bag">Add to bag</button></div></div></article>';
}
function renderGrid() {
  var list = visible();
  $('#result-line').textContent = loaded ? list.length + ' fragrance' + (list.length === 1 ? '' : 's') + (state.family !== 'All' ? ' in ' + state.family : '') : '';
  if (!list.length) {
    $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1"><p>' + (PRODUCTS.length ? 'No fragrances match those filters.' : 'The collection is being updated. Please check back soon.') + '</p>' +
      (PRODUCTS.length ? '<button class="btn btn-sm" data-act="clear-filters">Clear filters</button>' : '') + '</div>';
    return;
  }
  $('#grid').innerHTML = list.map(card).join('');
}

/* ---------- Quiz ---------- */
var QUIZ = [
  { k: 'when', q: 'When will you wear it most?', o: [['day', 'Daytime, work and errands'], ['evening', 'Evenings and occasions'], ['any', 'Anywhere, every day']] },
  { k: 'mood', q: 'Which of these sounds closest?', o: [['Fresh', 'Salt, citrus, green leaves'], ['Woody', 'Sandalwood, cedar, oud'], ['Floral', 'Rose, jasmine, petals'], ['Oriental', 'Saffron, amber, incense'], ['Gourmand', 'Tea, vanilla, almond']] },
  { k: 'strength', q: 'How present should it be?', o: [['1', 'Soft, close to the skin'], ['2', 'Noticeable, not loud'], ['3', 'Fills the room']] }
];
var qs = { step: 0, ans: {} };
function renderQuiz() {
  var el = $('#quiz'), html = '';
  var prog = '<div class="q-progress" aria-hidden="true">' + QUIZ.map(function (_, i) { return '<span class="' + (i <= qs.step ? 'on' : '') + '"></span>'; }).join('') + '</div>';
  if (qs.step < QUIZ.length) {
    var q = QUIZ[qs.step];
    html = prog + '<p class="eyebrow">Question ' + (qs.step + 1) + ' of ' + QUIZ.length + '</p><h3 class="q-title" style="margin-top:8px">' + q.q + '</h3><div class="opts">' +
      q.o.map(function (o) { return '<button class="opt" data-act="quiz-answer" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
    if (qs.step > 0) html += '<button class="q-restart" data-act="quiz-restart">Start over</button>';
  } else {
    var a = qs.ans, strength = Number(a.strength);
    var scored = PRODUCTS.filter(function (p) { return !p.isSet && inStock(p); }).map(function (p) {
      var s = 0;
      if (p.family === a.mood) s += 5;
      if (a.when === 'any') s += 1; else if (p.occ.indexOf(a.when) !== -1) s += 2;
      s += 2 - Math.abs(p.intensity - strength);
      return { p: p, s: s };
    }).sort(function (x, y) { return y.s - x.s; }).slice(0, 3);
    html = prog + '<p class="eyebrow">Your matches</p><h3 class="q-title" style="margin-top:8px">' + (scored.length ? 'Start with these' : 'Nothing in stock right now') + '</h3><div class="results">' +
      scored.map(function (r) {
        var p = r.p;
        return '<div class="res"><div class="thumb" style="--c:' + esc(p.color) + '">' + bottle(p) + '</div><div><h3>' + esc(p.name) + '</h3><p>' + esc(p.family) + ' · ' + esc(allNotes(p).slice(0, 3).join(', ').toLowerCase()) + '</p><p class="price" style="color:var(--ink)">' + fmt(minPrice(p)) + '</p></div>' +
          '<div class="acts"><button class="btn btn-sm" data-act="open-product" data-id="' + esc(p.id) + '">Details</button><button class="btn btn-sm btn-primary" data-act="quick-add" data-id="' + esc(p.id) + '">Add</button></div></div>';
      }).join('') + '</div><button class="q-restart" data-act="quiz-restart">Take it again</button>';
  }
  el.innerHTML = html;
}

/* ---------- Unfolding ---------- */
function renderUnfoldSelect() {
  var cur = $('#unfold-sel').value;
  var list = PRODUCTS.filter(function (p) { return !p.isSet; });
  $('#unfold-sel').innerHTML = list.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>'; }).join('');
  if (list.length) { $('#unfold-sel').value = byId(cur) ? cur : list[0].id; renderUnfold($('#unfold-sel').value); }
  else $('#unfold-out').innerHTML = '';
}
function renderUnfold(id) {
  var p = byId(id); if (!p || p.isSet) return;
  var c1 = shade(p.color, 0.45), c2 = shade(p.color, -0.35);
  function chips(a) { return '<div class="note-chips">' + a.map(function (n) { return '<span class="note-chip">' + esc(n) + '</span>'; }).join('') + '</div>'; }
  $('#unfold-out').innerHTML =
    '<div class="timeline" style="--c1:' + c1 + ';--c2:' + c2 + '" aria-hidden="true"><span></span><span></span><span></span></div>' +
    '<div class="phases">' +
    '<div class="phase"><span class="when">First 15 minutes</span><h3>Top</h3>' + chips(p.notes.top) + '</div>' +
    '<div class="phase"><span class="when">Up to about 3 hours</span><h3>Heart</h3>' + chips(p.notes.heart) + '</div>' +
    '<div class="phase"><span class="when">3 hours and longer</span><h3>Base</h3>' + chips(p.notes.base) + '</div>' +
    '</div>';
}

/* ---------- Overlays ---------- */
var lastFocus = null, openId = null;
function openOverlay(id, opener) {
  if (!openId) lastFocus = opener || document.activeElement;
  $$('.overlay').forEach(function (o) { o.hidden = true; });
  var el = $('#' + id); el.hidden = false; openId = id;
  $('#app').inert = true; document.body.style.overflow = 'hidden';
  el.scrollTop = 0;
  var f = el.querySelector('.close,.icon-btn,input,button'); if (f) f.focus();
}
function closeOverlay() {
  $$('.overlay').forEach(function (o) { o.hidden = true; });
  openId = null; $('#app').inert = false; document.body.style.overflow = '';
  if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus();
  lastFocus = null;
}
var toastT;
function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2400); }
var XICON = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* ---------- Product modal ---------- */
var pm = { id: null, size: null, qty: 1 };
function pips(n) { var s = ''; for (var i = 1; i <= 5; i++) s += '<span class="pip' + (i <= n ? ' on' : '') + '"></span>'; return '<div class="pips" role="img" aria-label="' + n + ' out of 5">' + s + '</div>'; }
function chipList(a) { return a.map(function (n) { return '<span class="note-chip">' + esc(n) + '</span>'; }).join(' '); }
function openProduct(id, opener) {
  var p = byId(id); if (!p) return;
  var first = p.sizes.filter(function (s) { return s.stock > 0; })[0] || p.sizes[0];
  pm = { id: id, size: first.k, qty: 1 };
  var details;
  if (p.isSet) {
    details = '<div><p class="eyebrow" style="margin-bottom:8px">Includes</p><ul class="set-list">' + PRODUCTS.filter(function (x) { return !x.isSet; }).map(function (x) { return '<li class="note-chip">' + esc(x.name) + '</li>'; }).join('') + '</ul></div>';
  } else {
    details = '<dl class="pyr">' +
      '<div><dt>Top<small>first 15 minutes</small></dt><dd>' + chipList(p.notes.top) + '</dd></div>' +
      '<div><dt>Heart<small>up to 3 hours</small></dt><dd>' + chipList(p.notes.heart) + '</dd></div>' +
      '<div><dt>Base<small>3 hours and longer</small></dt><dd>' + chipList(p.notes.base) + '</dd></div></dl>' +
      '<div class="meters"><div class="meter">Longevity' + pips(p.longevity) + '</div><div class="meter">Projection' + pips(p.projection) + '</div></div>';
  }
  $('#pm').innerHTML =
    '<button class="icon-btn close" data-act="close" aria-label="Close">' + XICON + '</button>' +
    '<div class="pm-grid"><div class="pm-media" style="--c:' + esc(p.color) + '">' + bottle(p) + '</div>' +
    '<div class="pm-body"><p class="eyebrow">' + esc(p.isSet ? 'Discovery set' : p.family + ' · ' + p.gender) + '</p><h2 id="pm-title">' + esc(p.name) + '</h2><p class="lead" style="font-size:1rem">' + esc(p.desc) + '</p>' + details +
    '<fieldset><legend>Size</legend><div class="sizes">' + p.sizes.map(function (s) {
      return '<button type="button" class="size" data-act="pm-size" data-v="' + esc(s.k) + '"' + (s.stock < 1 ? ' disabled' : '') + ' aria-pressed="false">' + esc(s.k) + '<span>' + (s.stock < 1 ? 'Sold out' : fmt(s.p)) + '</span></button>';
    }).join('') + '</div></fieldset>' +
    '<p class="stock-note" id="pm-stock" role="status"></p>' +
    '<div class="buy"><div class="stepper" role="group" aria-label="Quantity"><button type="button" data-act="pm-dec" aria-label="Decrease quantity">\u2212</button><output id="pm-qty" aria-live="polite">1</output><button type="button" data-act="pm-inc" aria-label="Increase quantity">+</button></div>' +
    '<button class="btn btn-primary" data-act="pm-add" id="pm-add"></button></div></div></div>';
  updatePm();
  openOverlay('ov-product', opener);
}
function updatePm() {
  var p = byId(pm.id), s = sizeOf(p, pm.size);
  var max = Math.max(1, Math.min(20, s.stock));
  pm.qty = Math.min(Math.max(1, pm.qty), max);
  $('#pm-qty').textContent = pm.qty;
  var add = $('#pm-add');
  if (s.stock < 1) { add.textContent = 'Sold out'; add.disabled = true; }
  else { add.disabled = false; add.textContent = 'Add to bag · ' + fmt(s.p * pm.qty); }
  $('#pm-stock').textContent = s.stock > 0 && s.stock <= 5 ? 'Only ' + s.stock + ' left.' : '';
  $$('#pm .size').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === pm.size)); });
}

/* ---------- Cart ---------- */
function totals() {
  var sub = 0, count = 0;
  cart.forEach(function (i) { var p = byId(i.id), s = p && sizeOf(p, i.size); if (s) { sub += s.p * i.qty; count += i.qty; } });
  var disc = promo ? Math.round(sub * promo.percent / 100) : 0, after = sub - disc;
  var ship = count === 0 ? 0 : (CONFIG.freeShipping > 0 && after >= CONFIG.freeShipping ? 0 : CONFIG.shipping);
  return { sub: sub, count: count, disc: disc, after: after, ship: ship, total: after + ship };
}
function addToCart(id, size, qty) {
  var p = byId(id), s = p && sizeOf(p, size);
  if (!s || s.stock < 1) { toast('That size is sold out.'); return false; }
  var key = keyOf(id, size), f = cart.filter(function (i) { return keyOf(i.id, i.size) === key; })[0];
  var want = (f ? f.qty : 0) + qty, cap = Math.min(20, s.stock);
  if (want > cap) { want = cap; toast('Only ' + cap + ' available.'); }
  if (f) f.qty = want; else cart.push({ id: id, size: size, qty: want });
  saveCart(); renderCart();
  return true;
}
function refocus(act, key) {
  var els = $$('#cart [data-act="' + act + '"]');
  for (var i = 0; i < els.length; i++) { if (els[i].dataset.key === key) { els[i].focus(); return; } }
}
var promoMsg = { t: '', ok: false };
function renderCart(focusAct, focusKey) {
  var t = totals(); $('#bag-count').textContent = t.count;
  var el = $('#cart');
  var head = '<div class="d-head"><h2 id="cart-title">Your bag</h2><button class="icon-btn close" data-act="close" aria-label="Close bag">' + XICON + '</button></div>';
  if (!cart.length) {
    el.innerHTML = head + '<div class="d-empty"><p>Your bag is empty.</p><button class="btn btn-primary" data-act="close-shop">Browse fragrances</button></div>';
    return;
  }
  var remaining = CONFIG.freeShipping - t.after, pct = CONFIG.freeShipping > 0 ? Math.min(100, Math.round(t.after / CONFIG.freeShipping * 100)) : 100;
  var shipNote = CONFIG.freeShipping > 0 ? (remaining > 0 ? 'Add ' + fmt(remaining) + ' more for free shipping.' : 'Your order ships free.') : '';
  var lines = cart.map(function (i) {
    var p = byId(i.id), s = sizeOf(p, i.size), k = keyOf(i.id, i.size);
    return '<div class="line"><div class="thumb" style="--c:' + esc(p.color) + '">' + bottle(p) + '</div><div><h3>' + esc(p.name) + '</h3><p class="sub">' + esc(i.size) + ' · ' + fmt(s.p) + '</p>' +
      '<div class="ctl"><div class="stepper" role="group" aria-label="Quantity for ' + esc(p.name) + '"><button data-act="c-dec" data-key="' + esc(k) + '" aria-label="Decrease quantity">\u2212</button><output>' + i.qty + '</output><button data-act="c-inc" data-key="' + esc(k) + '" aria-label="Increase quantity">+</button></div>' +
      '<button class="link-btn" data-act="c-remove" data-key="' + esc(k) + '">Remove</button></div></div><div class="price">' + fmt(s.p * i.qty) + '</div></div>';
  }).join('');
  el.innerHTML = head +
    (shipNote ? '<div><p class="ship-note">' + shipNote + '</p><div class="ship-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div></div>' : '') +
    '<div class="lines">' + lines + '</div>' +
    '<form class="promo" id="promo-form" autocomplete="off"><label class="sr-only" for="promo-input">Promo code</label><input class="input" id="promo-input" placeholder="Promo code" value="' + (promo ? esc(promo.code) : '') + '"><button class="btn btn-sm" type="submit">Apply</button></form>' +
    '<p class="msg ' + (promoMsg.ok ? 'ok' : 'err') + '" id="promo-msg" role="status">' + esc(promoMsg.t) + '</p>' +
    '<div class="sums"><div><span>Subtotal</span><span>' + fmt(t.sub) + '</span></div>' +
    (t.disc ? '<div><span>Discount (' + esc(promo.code) + ')</span><span>\u2212' + fmt(t.disc) + '</span></div>' : '') +
    '<div><span>Shipping</span><span>' + (t.ship ? fmt(t.ship) : 'Free') + '</span></div>' +
    '<div class="total"><span>Total</span><span>' + fmt(t.total) + '</span></div></div>' +
    '<button class="btn btn-primary" data-act="checkout">Checkout</button>';
  if (focusAct) refocus(focusAct, focusKey);
}
function changeQty(key, delta) {
  var it = cart.filter(function (i) { return keyOf(i.id, i.size) === key; })[0]; if (!it) return;
  var s = sizeOf(byId(it.id), it.size);
  var next = it.qty + delta;
  if (next < 1) { cart = cart.filter(function (i) { return i !== it; }); saveCart(); renderCart(); return; }
  var cap = Math.min(20, s.stock);
  if (next > cap) { next = cap; toast('Only ' + cap + ' available.'); }
  it.qty = next; saveCart(); renderCart(delta > 0 ? 'c-inc' : 'c-dec', key);
}

/* ---------- Checkout ---------- */
function summaryHTML() {
  var t = totals();
  return '<div class="summary"><h3>Order summary</h3>' + cart.map(function (i) {
    var p = byId(i.id), s = sizeOf(p, i.size);
    return '<div class="sum-line"><span>' + esc(p.name) + ' · ' + esc(i.size) + ' × ' + i.qty + '</span><span>' + fmt(s.p * i.qty) + '</span></div>';
  }).join('') +
    '<div class="sum-line"><span>Subtotal</span><span>' + fmt(t.sub) + '</span></div>' +
    (t.disc ? '<div class="sum-line"><span>Discount</span><span>\u2212' + fmt(t.disc) + '</span></div>' : '') +
    '<div class="sum-line"><span>Shipping</span><span>' + (t.ship ? fmt(t.ship) : 'Free') + '</span></div>' +
    '<div class="sum-line" style="font-weight:600;font-size:1.05rem"><span>Total</span><span>' + fmt(t.total) + '</span></div></div>';
}
function openCheckout() {
  if (!cart.length) return;
  $('#co').innerHTML =
    '<button class="icon-btn close" data-act="close" aria-label="Close">' + XICON + '</button>' +
    '<div class="co"><form id="co-form" novalidate><div><h2 id="co-title">Checkout</h2><p class="lead" style="font-size:1rem">Delivery details</p></div>' +
    '<div class="field"><label for="f-name">Full name</label><input class="input" id="f-name" autocomplete="name" maxlength="80"><span class="err-t" id="e-name"></span></div>' +
    '<div class="row2"><div class="field"><label for="f-phone">Phone</label><input class="input" id="f-phone" type="tel" autocomplete="tel" maxlength="24"><span class="err-t" id="e-phone"></span></div>' +
    '<div class="field"><label for="f-email">Email (optional)</label><input class="input" id="f-email" type="email" autocomplete="email" maxlength="120"><span class="err-t" id="e-email"></span></div></div>' +
    '<div class="field"><label for="f-addr">Delivery address</label><input class="input" id="f-addr" autocomplete="street-address" maxlength="250"><span class="err-t" id="e-addr"></span></div>' +
    '<div class="field"><label for="f-city">City</label><input class="input" id="f-city" autocomplete="address-level2" maxlength="60"><span class="err-t" id="e-city"></span></div>' +
    '<div class="field"><label for="f-notes">Order note (optional)</label><textarea class="input" id="f-notes" maxlength="300" placeholder="Gift message, delivery instructions"></textarea></div>' +
    '<div class="hp" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" tabindex="-1" autocomplete="off"></div>' +
    '<fieldset class="pay"><legend>Payment</legend>' +
    '<label><input type="radio" name="pay" value="Cash on delivery" checked><span>Cash on delivery<small>Pay the courier when your order arrives.</small></span></label>' +
    '<label><input type="radio" name="pay" value="Bank transfer"><span>Bank transfer<small>Account details appear after you place the order.</small></span></label></fieldset>' +
    '<p class="form-err" id="co-error" role="alert" hidden></p>' +
    '<button class="btn btn-primary" type="submit" id="co-submit">Place order</button></form>' +
    summaryHTML() + '</div>';
  openOverlay('ov-checkout');
}
function setErr(id, msg) { var i = $('#f-' + id), e = $('#e-' + id); e.textContent = msg; if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); }
function showFormError(msg) { var e = $('#co-error'); if (!e) return; e.textContent = msg; e.hidden = !msg; }

function submitOrder() {
  var v = function (id) { return $('#f-' + id).value.trim(); };
  var ok = true;
  var chk = function (id, badv, msg) { if (badv) { setErr(id, msg); if (ok) $('#f-' + id).focus(); ok = false; } else setErr(id, ''); };
  chk('name', v('name').length < 2, 'Enter your full name.');
  chk('phone', !/^[+0-9][0-9\s\-]{8,}$/.test(v('phone')), 'Enter a phone number with at least 9 digits.');
  chk('email', v('email') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')), 'Enter a valid email or leave it empty.');
  chk('addr', v('addr').length < 6, 'Enter your full delivery address.');
  chk('city', v('city').length < 2, 'Enter your city.');
  if (!ok) return;
  showFormError('');
  var btn = $('#co-submit'); btn.disabled = true; btn.textContent = 'Placing order…';
  var snapshot = cart.map(function (i) { var p = byId(i.id); return { name: p.name, size: i.size, qty: i.qty }; });
  api('/api/orders', {
    method: 'POST',
    body: {
      items: cart.map(function (i) { return { id: i.id, size: i.size, qty: i.qty }; }),
      customer: { name: v('name'), phone: v('phone'), email: v('email'), address: v('addr'), city: v('city'), notes: v('notes') },
      payment: $('input[name="pay"]:checked').value,
      promo: promo ? promo.code : '',
      website: $('#f-website').value
    }
  }).then(function (r) {
    var first = v('name').split(/\s+/)[0];
    var addr = v('addr') + ', ' + v('city');
    var wa = r.whatsapp ? 'https://wa.me/' + encodeURIComponent(r.whatsapp) + '?text=' + encodeURIComponent('Hello, I placed order ' + r.ref + '.') : '';
    $('#co').innerHTML = '<button class="icon-btn close" data-act="close" aria-label="Close">' + XICON + '</button>' +
      '<div class="done"><p class="eyebrow">Order received</p><h2 id="co-title">Thank you, ' + esc(first) + '</h2>' +
      '<p class="ref">' + esc(r.ref) + '</p>' +
      '<p style="color:var(--muted)">' + snapshot.map(function (i) { return esc(i.name) + ' · ' + esc(i.size) + ' × ' + i.qty; }).join('<br>') + '</p>' +
      '<p><strong>Total ' + fmt(r.total) + '</strong> · ' + esc(r.payment) + '</p>' +
      (r.bankDetails ? '<div class="bank-box">' + esc(r.bankDetails) + '</div>' : '') +
      '<p style="color:var(--muted)">Delivering to ' + esc(addr) + '. We will confirm your order shortly. Keep your order number to track it.</p>' +
      '<div class="cta-row">' + (wa ? '<a class="btn" href="' + esc(wa) + '" rel="noopener">Message us on WhatsApp</a>' : '') +
      '<button class="btn btn-primary" data-act="close-shop">Continue shopping</button></div></div>';
    cart = []; promo = null; promoMsg = { t: '', ok: false }; saveCart(); renderCart();
    loadStore().then(renderAll).catch(function () { });
    var f = $('#co .close'); if (f) f.focus();
  }).catch(function (e) {
    var b = $('#co-submit'); if (b) { b.disabled = false; b.textContent = 'Place order'; }
    if (e.status === 409) {
      // Stock changed since the page loaded: refresh the catalogue and the bag.
      loadStore().then(function () { sanitizeCart(); renderAll(); var s = $('#co .summary'); if (s) s.outerHTML = summaryHTML(); }).catch(function () { });
    }
    if (/promo/i.test(e.message)) { promo = null; saveCart(); renderCart(); var s2 = $('#co .summary'); if (s2) s2.outerHTML = summaryHTML(); }
    showFormError(e.message);
  });
}

/* ---------- Order tracking ---------- */
function openTrack(opener) {
  $('#tr').innerHTML = '<button class="icon-btn close" data-act="close" aria-label="Close">' + XICON + '</button>' +
    '<div class="track-wrap"><h2 id="tr-title">Track your order</h2><p class="lead" style="font-size:1rem">Enter your order number and the phone number you ordered with.</p>' +
    '<form id="track-form" novalidate style="display:flex;flex-direction:column;gap:14px">' +
    '<div class="field"><label for="t-ref">Order number</label><input class="input" id="t-ref" placeholder="NP-123456" autocomplete="off" maxlength="20"></div>' +
    '<div class="field"><label for="t-phone">Phone number</label><input class="input" id="t-phone" type="tel" autocomplete="tel" maxlength="24"></div>' +
    '<p class="form-err" id="t-error" role="alert" hidden></p>' +
    '<button class="btn btn-primary" type="submit">Check status</button></form><div id="t-out" aria-live="polite"></div></div>';
  openOverlay('ov-track', opener);
}
function lookupOrder() {
  var ref = $('#t-ref').value.trim(), phone = $('#t-phone').value.trim(), err = $('#t-error');
  err.hidden = true; $('#t-out').innerHTML = '';
  if (!ref || !phone) { err.textContent = 'Enter both your order number and phone number.'; err.hidden = false; return; }
  api('/api/track?ref=' + encodeURIComponent(ref) + '&phone=' + encodeURIComponent(phone)).then(function (o) {
    var flow = ['pending', 'confirmed', 'shipped', 'delivered'], labels = { pending: 'Received', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered' };
    var idx = flow.indexOf(o.status);
    var steps = o.status === 'cancelled' ? '<p><strong>This order was cancelled.</strong></p>' :
      '<div class="steps">' + flow.map(function (s, i) { return '<div class="' + (i <= idx ? 'on' : '') + '">' + labels[s] + '</div>'; }).join('') + '</div>';
    $('#t-out').innerHTML = '<div class="summary"><h3>' + esc(o.ref) + '</h3>' + steps +
      o.items.map(function (i) { return '<div class="sum-line"><span>' + esc(i.name) + ' · ' + esc(i.size) + ' × ' + i.qty + '</span><span>' + fmt(i.unit_price * i.qty) + '</span></div>'; }).join('') +
      '<div class="sum-line" style="font-weight:600"><span>Total (' + esc(o.payment) + ')</span><span>' + fmt(o.total) + '</span></div>' +
      '<p class="sub" style="color:var(--muted);font-size:.88rem">Payment: ' + (o.paid ? 'received' : 'not yet received') + '</p></div>';
  }).catch(function (e) { err.textContent = e.message; err.hidden = false; });
}

/* ---------- Events ---------- */
function goShop(family) {
  if (family) { state.family = family; renderChips(); renderGrid(); }
  closeOverlay();
  var s = $('#shop'); if (s) s.scrollIntoView();
}
document.addEventListener('click', function (e) {
  var ov = e.target.closest && e.target.closest('.overlay');
  if (ov && e.target === ov) { closeOverlay(); return; }
  var t = e.target.closest('[data-act]'); if (!t) return;
  var a = t.dataset.act;
  if (t.tagName === 'A') e.preventDefault();
  switch (a) {
    case 'open-product': openProduct(t.dataset.id, t); break;
    case 'quick-add': {
      var p = byId(t.dataset.id);
      var s = p.sizes.filter(function (x) { return x.stock > 0; })[0];
      if (s && addToCart(p.id, s.k, 1)) toast(p.name + ' added to bag');
      break;
    }
    case 'open-cart': renderCart(); openOverlay('ov-cart', t); break;
    case 'open-track': $('#nav').classList.remove('open'); openTrack(t); break;
    case 'close': closeOverlay(); break;
    case 'close-shop': goShop(); break;
    case 'family': goShop(t.dataset.v); break;
    case 'chip': state.family = t.dataset.v; renderChips(); renderGrid(); break;
    case 'clear-filters':
      state = { family: 'All', gender: 'All', sort: 'featured', q: '' };
      $('#q').value = ''; $('#gender').value = 'All'; $('#sort').value = 'featured'; renderChips(); renderGrid(); break;
    case 'retry': boot(); break;
    case 'pm-size': pm.size = t.dataset.v; updatePm(); break;
    case 'pm-inc': pm.qty += 1; updatePm(); break;
    case 'pm-dec': pm.qty = Math.max(1, pm.qty - 1); updatePm(); break;
    case 'pm-add':
      if (addToCart(pm.id, pm.size, pm.qty)) { toast(byId(pm.id).name + ' added to bag'); renderCart(); openOverlay('ov-cart'); }
      break;
    case 'c-inc': changeQty(t.dataset.key, 1); break;
    case 'c-dec': changeQty(t.dataset.key, -1); break;
    case 'c-remove': cart = cart.filter(function (i) { return keyOf(i.id, i.size) !== t.dataset.key; }); saveCart(); renderCart(); break;
    case 'checkout': openCheckout(); break;
    case 'quiz-answer': {
      qs.ans[QUIZ[qs.step].k] = t.dataset.v; qs.step++; renderQuiz();
      var f = $('#quiz .opt,#quiz .btn'); if (f) f.focus(); break;
    }
    case 'quiz-restart': qs = { step: 0, ans: {} }; renderQuiz(); break;
  }
});
document.addEventListener('submit', function (e) {
  e.preventDefault();
  if (e.target.id === 'co-form') submitOrder();
  if (e.target.id === 'track-form') lookupOrder();
  if (e.target.id === 'promo-form') {
    var code = $('#promo-input').value.trim();
    if (!code) { promo = null; promoMsg = { t: '', ok: false }; saveCart(); renderCart(); return; }
    api('/api/promo', { method: 'POST', body: { code: code } }).then(function (r) {
      promo = { code: r.code, percent: r.percent }; promoMsg = { t: 'Code ' + r.code + ' applied: ' + r.percent + '% off.', ok: true };
    }).catch(function (err) {
      promo = null; promoMsg = { t: err.message, ok: false };
    }).then(function () { saveCart(); renderCart(); });
  }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openId) closeOverlay(); });
$('#q').addEventListener('input', function (e) { state.q = e.target.value; renderGrid(); });
$('#gender').addEventListener('change', function (e) { state.gender = e.target.value; renderGrid(); });
$('#sort').addEventListener('change', function (e) { state.sort = e.target.value; renderGrid(); });
$('#unfold-sel').addEventListener('change', function (e) { renderUnfold(e.target.value); });
$('#menu-btn').addEventListener('click', function () {
  var o = $('#nav').classList.toggle('open'); this.setAttribute('aria-expanded', String(o));
});
$('#nav').addEventListener('click', function (e) { if (e.target.tagName === 'A') { $('#nav').classList.remove('open'); $('#menu-btn').setAttribute('aria-expanded', 'false'); } });

/* ---------- Boot ---------- */
function renderAll() {
  renderChrome(); renderHero(); renderFamilies(); renderChips(); renderGrid(); renderQuiz(); renderUnfoldSelect(); renderCart();
}
function boot() {
  $('#grid').innerHTML = '<p class="loading">Loading the collection…</p>';
  loadStore().then(function () { sanitizeCart(); renderAll(); }).catch(function () {
    $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1"><p>We could not load the collection. Check your connection and try again.</p><button class="btn btn-sm" data-act="retry">Try again</button></div>';
  });
}
boot();
})();
