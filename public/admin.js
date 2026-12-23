(function () {
'use strict';

var $ = function (s, r) { return (r || document).querySelector(s); };
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var root = $('#root');
var currency = 'PKR';
var money = function (n) { return currency + ' ' + Math.round(n || 0).toLocaleString('en-US'); };
var when = function (iso) {
  var d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

function api(path, opts) {
  opts = opts || {};
  var o = { method: opts.method || 'GET', headers: { 'X-Requested-With': 'noor-admin' }, credentials: 'same-origin' };
  if (opts.body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(opts.body); }
  return fetch(path, o).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (j) {
      if (r.status === 401 && path !== '/api/admin/login') { showLogin(); throw new Error('Please sign in.'); }
      if (!r.ok) throw new Error(j.error || 'Something went wrong.');
      return j;
    });
  });
}
var toastT;
function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2400); }

/* ---------- Login ---------- */
function showLogin() {
  root.innerHTML = '<form class="login wrap" id="login" novalidate><h1>NOOR</h1><p class="hint">Store admin</p>' +
    '<div class="field"><label for="pw">Password</label><input class="input" id="pw" type="password" autocomplete="current-password" autofocus></div>' +
    '<p class="err" id="login-err" role="alert"></p><button class="btn primary" type="submit">Sign in</button></form>';
}

/* ---------- Shell ---------- */
var view = 'orders';
function shell() {
  root.innerHTML = '<header class="top"><div class="wrap"><span class="brand">NOOR<small>ADMIN</small></span>' +
    '<nav class="tabs" aria-label="Admin sections">' +
    [['orders', 'Orders'], ['products', 'Products'], ['promos', 'Promo codes'], ['reviews', 'Reviews'], ['subscribers', 'Subscribers'], ['settings', 'Settings']].map(function (t) {
      return '<button class="tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') +
    '</nav><a class="btn sm" href="/" target="_blank" rel="noopener">View store</a><button class="btn sm" data-act="logout">Sign out</button></div></header>' +
    '<main class="wrap" id="main"></main><div class="overlay" id="ov" hidden></div>';
  go(view);
}
function go(v) {
  view = v;
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
    if (b.dataset.tab === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  ({ orders: ordersView, products: productsView, promos: promosView, reviews: reviewsView, subscribers: subscribersView, settings: settingsView })[v]();
}
function openSheet(html) { var ov = $('#ov'); ov.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>'; ov.hidden = false; document.body.style.overflow = 'hidden'; var f = ov.querySelector('input,select,textarea,button'); if (f) f.focus(); }
function closeSheet() { var ov = $('#ov'); if (ov) { ov.hidden = true; ov.innerHTML = ''; } document.body.style.overflow = ''; }

/* ---------- Orders ---------- */
var ofilter = { status: '', q: '' };
var STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
function ordersView() {
  var main = $('#main');
  main.innerHTML = '<div id="stats"></div>' +
    '<div class="bar"><div class="field grow"><label for="oq">Search</label><input class="input" id="oq" placeholder="Order number, name, phone or city" value="' + esc(ofilter.q) + '"></div>' +
    '<div class="field"><label for="os">Status</label><select class="select" id="os"><option value="">All</option>' +
    STATUSES.map(function (s) { return '<option value="' + s + '"' + (ofilter.status === s ? ' selected' : '') + '>' + s[0].toUpperCase() + s.slice(1) + '</option>'; }).join('') +
    '</select></div><a class="btn" href="/api/admin/orders.csv">Export CSV</a></div><div id="otable"></div>';
  loadStats(); loadOrders();
}
function loadStats() {
  api('/api/admin/stats').then(function (s) {
    var low = s.low.length ? '<div class="alert"><strong>Low stock:</strong> ' + s.low.map(function (l) { return esc(l.name) + ' ' + esc(l.label) + ' (' + l.stock + ')'; }).join(', ') + '</div>' : '';
    $('#stats').innerHTML = '<div class="stats">' +
      '<div class="stat"><b>' + s.pending + '</b><span>New orders to confirm</span></div>' +
      '<div class="stat"><b>' + s.today.n + '</b><span>Orders today</span></div>' +
      '<div class="stat"><b>' + money(s.today.revenue) + '</b><span>Sales today</span></div>' +
      '<div class="stat"><b>' + money(s.totals.revenue) + '</b><span>Sales, all time (' + s.totals.n + ' orders)</span></div></div>' + low;
  }).catch(function () { });
}
function loadOrders() {
  var qs = '?limit=200&status=' + encodeURIComponent(ofilter.status) + '&q=' + encodeURIComponent(ofilter.q);
  api('/api/admin/orders' + qs).then(function (rows) {
    var el = $('#otable'); if (!el) return;
    if (!rows.length) { el.innerHTML = '<div class="card empty">No orders found.</div>'; return; }
    el.innerHTML = '<div class="tablewrap"><table><thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>City</th><th class="num">Items</th><th class="num">Total</th><th>Status</th><th>Paid</th></tr></thead><tbody>' +
      rows.map(function (o) {
        return '<tr class="click" data-order="' + o.id + '"><td><strong>' + esc(o.ref) + '</strong></td><td>' + esc(when(o.created_at)) + '</td><td>' + esc(o.name) + '<br><span class="hint">' + esc(o.phone) + '</span></td><td>' + esc(o.city) + '</td><td class="num">' + o.item_count + '</td><td class="num">' + money(o.total) + '</td><td><span class="pill ' + esc(o.status) + '">' + esc(o.status) + '</span></td><td><span class="pill ' + (o.paid ? 'yes' : '') + '">' + (o.paid ? 'Paid' : 'Unpaid') + '</span></td></tr>';
      }).join('') + '</tbody></table></div>';
  }).catch(function (e) { toast(e.message); });
}
function openOrder(id) {
  api('/api/admin/orders/' + id).then(function (o) {
    var wa = o.phone.replace(/\D/g, '');
    if (wa.length === 11 && wa[0] === '0') wa = '92' + wa.slice(1); // Pakistan local format
    openSheet('<h2>' + esc(o.ref) + '</h2>' +
      '<dl class="kv"><dt>Placed</dt><dd>' + esc(when(o.created_at)) + '</dd>' +
      '<dt>Customer</dt><dd>' + esc(o.name) + '</dd>' +
      '<dt>Phone</dt><dd>' + esc(o.phone) + ' · <a href="https://wa.me/' + esc(wa) + '" target="_blank" rel="noopener">WhatsApp</a></dd>' +
      (o.email ? '<dt>Email</dt><dd>' + esc(o.email) + '</dd>' : '') +
      '<dt>Address</dt><dd>' + esc(o.address) + ', ' + esc(o.city) + '</dd>' +
      '<dt>Payment</dt><dd>' + esc(o.payment) + '</dd>' +
      (o.notes ? '<dt>Customer note</dt><dd>' + esc(o.notes) + '</dd>' : '') +
      (o.promo ? '<dt>Promo</dt><dd>' + esc(o.promo) + '</dd>' : '') +
      (o.gift_wrap ? '<dt>Gift</dt><dd>Gift wrap requested' + (o.gift_note ? ' · message: “' + esc(o.gift_note) + '”' : '') + '</dd>' : '') + '</dl>' +
      '<div class="lines">' + o.items.map(function (i) { return '<div><span>' + i.qty + ' × ' + esc(i.name) + ' · ' + esc(i.size) + '</span><span>' + money(i.unit_price * i.qty) + '</span></div>'; }).join('') +
      '<div><span>Subtotal</span><span>' + money(o.subtotal) + '</span></div>' +
      (o.discount ? '<div><span>Discount</span><span>\u2212' + money(o.discount) + '</span></div>' : '') +
      '<div><span>Shipping</span><span>' + (o.shipping ? money(o.shipping) : 'Free') + '</span></div>' +
      (o.gift_wrap ? '<div><span>Gift wrap</span><span>' + (o.gift_fee ? money(o.gift_fee) : 'Free') + '</span></div>' : '') +
      '<div><span>Total</span><span>' + money(o.total) + '</span></div></div>' +
      '<form id="order-form" data-id="' + o.id + '" novalidate><div class="row"><div class="field"><label for="o-status">Status</label><select class="select" id="o-status">' +
      STATUSES.map(function (s) { return '<option value="' + s + '"' + (o.status === s ? ' selected' : '') + (o.status === 'cancelled' && s !== 'cancelled' ? ' disabled' : '') + '>' + s[0].toUpperCase() + s.slice(1) + '</option>'; }).join('') +
      '</select></div><div class="field checks" style="align-self:end"><label><input type="checkbox" id="o-paid"' + (o.paid ? ' checked' : '') + '> Payment received</label></div></div>' +
      '<div class="field" style="margin-top:12px"><label for="o-note">Private note</label><textarea id="o-note" maxlength="500">' + esc(o.admin_note) + '</textarea></div>' +
      '<p class="hint" style="margin-top:8px">Cancelling an order puts its items back in stock.</p>' +
      '<p class="err" id="o-err" role="alert"></p>' +
      '<div class="row" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn" data-act="close">Close</button><button type="submit" class="btn primary">Save changes</button></div></form>');
  }).catch(function (e) { toast(e.message); });
}

/* ---------- Products ---------- */
var products = [];
function productsView() {
  var main = $('#main');
  main.innerHTML = '<div class="bar"><h2 style="font-size:2rem;flex:1 1 auto">Products</h2><button class="btn primary" data-act="new-product">Add product</button></div><div id="ptable"></div>';
  api('/api/admin/products').then(function (list) {
    products = list;
    var el = $('#ptable'); if (!el) return;
    if (!list.length) { el.innerHTML = '<div class="card empty">No products yet. Add your first one.</div>'; return; }
    el.innerHTML = '<div class="tablewrap"><table><thead><tr><th>Product</th><th>Family</th><th>Sizes and stock</th><th>Status</th></tr></thead><tbody>' +
      list.map(function (p) {
        return '<tr class="click" data-product="' + esc(p.id) + '"><td><span class="thumb" style="background:' + esc(p.color) + '"></span><strong>' + esc(p.name) + '</strong></td><td>' + esc(p.family) + '</td><td>' +
          p.sizes.map(function (s) { return esc(s.label) + ': ' + money(s.price) + ' · <span style="color:' + (s.stock === 0 ? 'var(--err)' : s.stock <= 5 ? 'var(--warn)' : 'inherit') + '">' + s.stock + ' in stock</span>'; }).join('<br>') +
          '</td><td><span class="pill ' + (p.active ? 'yes' : 'off') + '">' + (p.active ? 'Live' : 'Hidden') + '</span></td></tr>';
      }).join('') + '</tbody></table></div>';
  }).catch(function (e) { toast(e.message); });
}
function sizeRow(s) {
  s = s || { label: '', price: '', stock: '' };
  return '<div class="size-row"><div class="field"><label>Size</label><input class="input sz-label" maxlength="40" placeholder="50 ml" value="' + esc(s.label) + '"></div>' +
    '<div class="field"><label>Price</label><input class="input sz-price" type="number" min="0" step="1" value="' + esc(s.price) + '"></div>' +
    '<div class="field"><label>Stock</label><input class="input sz-stock" type="number" min="0" step="1" value="' + esc(s.stock) + '"></div>' +
    '<button type="button" class="btn sm danger rm" data-act="rm-size">Remove</button></div>';
}
function openProduct(id) {
  var p = id ? products.filter(function (x) { return x.id === id; })[0] : null;
  p = p || { brand: 'Noor', name: '', family: 'Floral', gender: 'Unisex', description: '', color: '#8B5FA8', cap: '#3D2D5C', shape: 'rect', image: '', notes: { top: [], heart: [], base: [] }, occ: ['day', 'evening'], intensity: 2, longevity: 3, projection: 3, isSet: false, active: true, sort: products.length, sizes: [{ label: '50 ml', price: '', stock: 10 }, { label: '100 ml', price: '', stock: 10 }] };
  var opt = function (list, cur) { return list.map(function (v) { return '<option' + (v[0] === cur ? ' selected' : '') + ' value="' + v[0] + '">' + v[1] + '</option>'; }).join(''); };
  openSheet('<h2>' + (id ? 'Edit product' : 'New product') + '</h2><form id="product-form" data-id="' + esc(id || '') + '" novalidate>' +
    '<div class="field" style="margin-bottom:12px"><label for="p-brand">Brand</label><input class="input" id="p-brand" maxlength="60" list="brand-list" value="' + esc(p.brand || 'Noor') + '"><datalist id="brand-list"><option>Noor</option><option>Dior</option><option>Chanel</option><option>Creed</option><option>Tom Ford</option><option>Lattafa</option><option>Armaf</option></datalist><span class="hint">Use Noor for your own line. Any other name appears in the Designer section.</span></div>' +
    '<div class="grid2"><div class="field"><label for="p-name">Name</label><input class="input" id="p-name" maxlength="80" value="' + esc(p.name) + '"></div>' +
    '<div class="field"><label for="p-family">Scent family</label><input class="input" id="p-family" maxlength="30" list="fam-list" value="' + esc(p.family) + '"><datalist id="fam-list"><option>Floral</option><option>Woody</option><option>Fresh</option><option>Oriental</option><option>Gourmand</option><option>Discovery</option></datalist></div></div>' +
    '<div class="field" style="margin-top:12px"><label for="p-desc">Description</label><textarea id="p-desc" maxlength="600">' + esc(p.description) + '</textarea></div>' +
    '<div class="grid3" style="margin-top:12px"><div class="field"><label for="p-gender">For</label><select class="select" id="p-gender">' + opt([['Women', 'Women'], ['Men', 'Men'], ['Unisex', 'Unisex']], p.gender) + '</select></div>' +
    '<div class="field"><label for="p-shape">Bottle drawing</label><select class="select" id="p-shape">' + opt([['rect', 'Rectangle'], ['tall', 'Tall'], ['flask', 'Flask'], ['round', 'Round'], ['vials', 'Sample vials']], p.shape) + '</select></div>' +
    '<div class="field"><label for="p-sort">Display order</label><input class="input" id="p-sort" type="number" min="0" value="' + esc(p.sort) + '"></div></div>' +
    '<div class="grid2" style="margin-top:12px"><div class="field"><label for="p-color">Liquid colour</label><input class="swatch" id="p-color" type="color" value="' + esc(p.color) + '"></div>' +
    '<div class="field"><label for="p-cap">Cap colour</label><input class="swatch" id="p-cap" type="color" value="' + esc(p.cap) + '"></div></div>' +
    '<div class="field" style="margin-top:12px"><label for="p-file">Product photo</label>' +
    '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img id="p-prev" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:10px;border:1px solid var(--line);background:var(--surface-2,#1a1412);' + (p.image ? '' : 'display:none') + '" src="' + esc(p.image) + '">' +
    '<div style="display:flex;flex-direction:column;gap:6px;flex:1 1 220px;min-width:0"><input class="input" id="p-file" type="file" accept="image/jpeg,image/png,image/webp"><span class="hint" id="p-up-msg">Choose a photo from your phone or computer. It is resized and saved automatically.</span></div></div>' +
    '<label for="p-image" style="margin-top:10px">Or paste a photo link</label><input class="input" id="p-image" maxlength="500" placeholder="https://…/photo.jpg" value="' + esc(p.image) + '"><span class="hint">Leave both empty to show the drawn bottle.</span></div>' +
    '<div class="grid3" style="margin-top:12px"><div class="field"><label for="p-top">Top notes</label><input class="input" id="p-top" placeholder="Saffron, Bergamot" value="' + esc(p.notes.top.join(', ')) + '"></div>' +
    '<div class="field"><label for="p-heart">Heart notes</label><input class="input" id="p-heart" value="' + esc(p.notes.heart.join(', ')) + '"></div>' +
    '<div class="field"><label for="p-base">Base notes</label><input class="input" id="p-base" value="' + esc(p.notes.base.join(', ')) + '"></div></div>' +
    '<div class="grid3" style="margin-top:12px"><div class="field"><label for="p-int">Strength (1 to 3)</label><input class="input" id="p-int" type="number" min="1" max="3" value="' + esc(p.intensity) + '"></div>' +
    '<div class="field"><label for="p-long">Longevity (1 to 5)</label><input class="input" id="p-long" type="number" min="1" max="5" value="' + esc(p.longevity) + '"></div>' +
    '<div class="field"><label for="p-proj">Projection (1 to 5)</label><input class="input" id="p-proj" type="number" min="1" max="5" value="' + esc(p.projection) + '"></div></div>' +
    '<div class="checks" style="margin-top:12px"><span class="lbl">Suits</span><label><input type="checkbox" id="p-day"' + (p.occ.indexOf('day') > -1 ? ' checked' : '') + '> Daytime</label><label><input type="checkbox" id="p-eve"' + (p.occ.indexOf('evening') > -1 ? ' checked' : '') + '> Evening</label>' +
    '<label><input type="checkbox" id="p-set"' + (p.isSet ? ' checked' : '') + '> This is a sample or gift set</label><label><input type="checkbox" id="p-active"' + (p.active ? ' checked' : '') + '> Show in the store</label></div>' +
    '<div class="sizes-ed" id="sizes" style="margin-top:16px"><span class="lbl">Sizes, prices and stock</span>' + p.sizes.map(sizeRow).join('') + '</div>' +
    '<button type="button" class="btn sm" data-act="add-size" style="margin-top:8px;align-self:flex-start">Add size</button>' +
    '<p class="err" id="p-err" role="alert"></p>' +
    '<div class="row" style="margin-top:16px;justify-content:space-between"><div>' + (id ? '<button type="button" class="btn danger" data-act="del-product" data-id="' + esc(id) + '">Delete</button>' : '') + '</div><div style="display:flex;gap:10px"><button type="button" class="btn" data-act="close">Cancel</button><button type="submit" class="btn primary">Save product</button></div></div></form>');
}
function readProductForm() {
  var v = function (id) { return $('#' + id).value; };
  var occ = []; if ($('#p-day').checked) occ.push('day'); if ($('#p-eve').checked) occ.push('evening');
  var sizes = Array.prototype.map.call(document.querySelectorAll('.size-row'), function (r) {
    return { label: r.querySelector('.sz-label').value.trim(), price: r.querySelector('.sz-price').value, stock: r.querySelector('.sz-stock').value };
  });
  return {
    brand: v('p-brand'), name: v('p-name'), family: v('p-family'), gender: v('p-gender'), description: v('p-desc'), shape: v('p-shape'),
    color: v('p-color'), cap: v('p-cap'), image: v('p-image'), notesTop: v('p-top'), notesHeart: v('p-heart'), notesBase: v('p-base'),
    intensity: v('p-int'), longevity: v('p-long'), projection: v('p-proj'), sort: v('p-sort'), occ: occ,
    isSet: $('#p-set').checked, active: $('#p-active').checked, sizes: sizes
  };
}

/* ---------- Promos ---------- */
function promosView() {
  $('#main').innerHTML = '<div class="bar"><h2 style="font-size:2rem;flex:1 1 auto">Promo codes</h2></div>' +
    '<form class="card" id="promo-form" novalidate style="margin-bottom:16px"><div class="row" style="align-items:end"><div class="field"><label for="pc-code">Code</label><input class="input" id="pc-code" maxlength="40" placeholder="EID15"></div>' +
    '<div class="field"><label for="pc-pct">Discount %</label><input class="input" id="pc-pct" type="number" min="1" max="90" value="10"></div>' +
    '<div class="field"><label for="pc-max">Max uses (0 = unlimited)</label><input class="input" id="pc-max" type="number" min="0" value="0"></div>' +
    '<button class="btn primary" type="submit" style="flex:0 0 auto">Save code</button></div><p class="err" id="pc-err" role="alert"></p></form><div id="pctable"></div>';
  api('/api/admin/promos').then(function (list) {
    var el = $('#pctable'); if (!el) return;
    if (!list.length) { el.innerHTML = '<div class="card empty">No promo codes yet.</div>'; return; }
    el.innerHTML = '<div class="tablewrap"><table><thead><tr><th>Code</th><th class="num">Discount</th><th class="num">Used</th><th>Status</th><th></th></tr></thead><tbody>' +
      list.map(function (p) {
        return '<tr><td><strong>' + esc(p.code) + '</strong></td><td class="num">' + p.percent + '%</td><td class="num">' + p.uses + (p.max_uses ? ' / ' + p.max_uses : '') + '</td><td><span class="pill ' + (p.active ? 'yes' : 'off') + '">' + (p.active ? 'Active' : 'Paused') + '</span></td>' +
          '<td style="text-align:right;white-space:nowrap"><button class="btn sm" data-act="toggle-promo" data-code="' + esc(p.code) + '" data-pct="' + p.percent + '" data-max="' + p.max_uses + '" data-active="' + (p.active ? 1 : 0) + '">' + (p.active ? 'Pause' : 'Resume') + '</button> <button class="btn sm danger" data-act="del-promo" data-code="' + esc(p.code) + '">Delete</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  }).catch(function (e) { toast(e.message); });
}

/* ---------- Settings ---------- */
function settingsView() {
  api('/api/admin/settings').then(function (s) {
    currency = s.currency || currency;
    var f = function (id, label, val, extra) { return '<div class="field"><label for="s-' + id + '">' + label + '</label><input class="input" id="s-' + id + '" value="' + esc(val) + '" ' + (extra || '') + '></div>'; };
    $('#main').innerHTML = '<h2 style="font-size:2rem;margin-bottom:16px">Settings</h2><form class="card" id="settings-form" novalidate style="display:flex;flex-direction:column;gap:14px;max-width:760px">' +
      '<div class="grid2">' + f('storeName', 'Store name', s.storeName, 'maxlength="60"') + f('currency', 'Currency label', s.currency, 'maxlength="6"') + '</div>' +
      '<div class="grid2">' + f('shippingFee', 'Shipping fee', s.shippingFee, 'type="number" min="0"') + f('freeShippingOver', 'Free shipping over (0 = never)', s.freeShippingOver, 'type="number" min="0"') + '</div>' +
      '<div class="grid2">' + f('contactEmail', 'Contact email', s.contactEmail, 'maxlength="120"') + f('contactPhone', 'Contact phone', s.contactPhone, 'maxlength="40"') + '</div>' +
      '<div class="grid2">' + f('whatsapp', 'WhatsApp number (with country code, e.g. 923001234567)', s.whatsapp, 'maxlength="20"') + f('hours', 'Opening hours', s.hours, 'maxlength="120"') + '</div>' +
      f('announcement', 'Announcement bar (leave empty to hide)', s.announcement, 'maxlength="160" placeholder="Free delivery this weekend"') +
      '<div class="field"><label for="s-bankDetails">Bank transfer details (shown to customers who choose bank transfer)</label><textarea id="s-bankDetails" maxlength="600">' + esc(s.bankDetails) + '</textarea></div>' +
      f('giftWrapFee', 'Gift wrap fee (0 = free)', s.giftWrapFee, 'type="number" min="0"') +
      '<div class="field"><label for="s-returnsPolicy">Returns policy (shown on the Returns page and product pages)</label><textarea id="s-returnsPolicy" maxlength="1500">' + esc(s.returnsPolicy) + '</textarea></div>' +
      '<div class="field"><label for="s-authenticityText">Authenticity promise (shown on the Authenticity page). Only keep what is true for your stock.</label><textarea id="s-authenticityText" maxlength="1500">' + esc(s.authenticityText) + '</textarea></div>' +
      f('tzOffset', 'Your time zone, hours from UTC (Pakistan is 5)', s.tzOffset, 'type="number" min="-12" max="14" step="0.5"') +
      '<p class="err" id="s-err" role="alert"></p><div><button class="btn primary" type="submit">Save settings</button></div></form>' +
      '<div class="card" id="alerts-card" style="max-width:760px;margin-top:18px"><h3 style="font-size:1.3rem;margin-bottom:8px">Order alerts</h3><div id="alerts-body" class="hint">Checking…</div></div>';
    loadAlerts();
  }).catch(function (e) { toast(e.message); });
}

/* ---------- Order alerts ---------- */
function loadAlerts() {
  api('/api/admin/alerts').then(function (a) {
    var el = $('#alerts-body'); if (!el) return;
    var on = [];
    if (a.telegram) on.push('Telegram'); if (a.email) on.push('Email to you'); if (a.webhook) on.push('Webhook');
    var cust = a.customerEmail ? 'Customers who give an email also get a confirmation.' : 'Customer confirmation emails are off.';
    if (!on.length) {
      el.innerHTML = '<p><strong>No alerts are set up.</strong> New orders only appear in the Orders tab.</p><p class="hint" style="margin-top:6px">Easiest option is Telegram: open @BotFather in Telegram, send /newbot, then add TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in the hosting settings. ' + esc(cust) + '</p>';
    } else {
      el.innerHTML = '<p><strong>On:</strong> ' + esc(on.join(', ')) + '. ' + esc(cust) + '</p><p style="margin-top:10px"><button class="btn sm" type="button" data-act="alert-test">Send a test alert</button></p><p class="hint" id="alert-msg" style="margin-top:8px"></p>';
    }
  }).catch(function () {});
}

/* ---------- Reviews ---------- */
function reviewsView() {
  $('#main').innerHTML = '<div class="bar"><h2 style="font-size:2rem;flex:1 1 auto">Reviews</h2></div><p class="hint" style="margin-bottom:12px">Customer reviews stay hidden until you approve them. Verified means the customer gave an order number and phone that match an order containing this fragrance.</p><div id="rtable"></div>';
  api('/api/admin/reviews').then(function (rows) {
    var el = $('#rtable'); if (!el) return;
    if (!rows.length) { el.innerHTML = '<div class="card">No reviews yet.</div>'; return; }
    el.innerHTML = '<div class="tablewrap"><table><thead><tr><th>Fragrance</th><th>Review</th><th>Status</th><th></th></tr></thead><tbody>' + rows.map(function (r) {
      var stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
      return '<tr><td>' + esc(r.product || r.product_id) + '<br><small>' + esc(when(r.created_at)) + '</small></td>' +
        '<td><strong>' + stars + '</strong> ' + esc(r.title) + '<br>' + esc(r.body) + '<br><small>' + esc(r.name) + (r.verified ? ' · verified buyer' : '') + '</small></td>' +
        '<td>' + (r.approved ? 'Published' : '<strong>Waiting</strong>') + '</td>' +
        '<td style="white-space:nowrap"><button class="btn sm" data-act="review-toggle" data-id="' + r.id + '" data-approved="' + (r.approved ? '1' : '0') + '">' + (r.approved ? 'Hide' : 'Publish') + '</button> ' +
        '<button class="btn sm" data-act="review-del" data-id="' + r.id + '">Delete</button></td></tr>';
    }).join('') + '</tbody></table></div>';
  }).catch(function (e) { toast(e.message); });
}

/* ---------- Subscribers ---------- */
function subscribersView() {
  $('#main').innerHTML = '<div class="bar"><h2 style="font-size:2rem;flex:1 1 auto">Newsletter subscribers</h2></div><div id="stable"></div>';
  api('/api/admin/subscribers').then(function (rows) {
    var el = $('#stable'); if (!el) return;
    if (!rows.length) { el.innerHTML = '<div class="card">No subscribers yet.</div>'; return; }
    el.innerHTML = '<p class="hint" style="margin-bottom:12px">' + rows.length + ' subscriber' + (rows.length === 1 ? '' : 's') + '. Select the box below and copy all addresses.</p>' +
      '<textarea readonly style="width:100%;min-height:90px;margin-bottom:14px" onfocus="this.select()">' + esc(rows.map(function (r) { return r.email; }).join(', ')) + '</textarea>' +
      '<div class="tablewrap"><table><thead><tr><th>Email</th><th>Joined</th><th></th></tr></thead><tbody>' + rows.map(function (r) {
        return '<tr><td>' + esc(r.email) + '</td><td>' + esc(when(r.created_at)) + '</td><td><button class="btn sm" data-act="sub-del" data-email="' + esc(r.email) + '">Remove</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  }).catch(function (e) { toast(e.message); });
}

/* ---------- Events ---------- */
document.addEventListener('click', function (e) {
  var ov = $('#ov'); if (ov && e.target === ov) { closeSheet(); return; }
  var tab = e.target.closest('[data-tab]'); if (tab) { go(tab.dataset.tab); return; }
  var row = e.target.closest('tr[data-order]'); if (row) { openOrder(row.dataset.order); return; }
  var prow = e.target.closest('tr[data-product]'); if (prow) { openProduct(prow.dataset.product); return; }
  var t = e.target.closest('[data-act]'); if (!t) return;
  switch (t.dataset.act) {
    case 'logout': api('/api/admin/logout', { method: 'POST', body: {} }).then(showLogin).catch(showLogin); break;
    case 'close': closeSheet(); break;
    case 'new-product': openProduct(null); break;
    case 'add-size': $('#sizes').insertAdjacentHTML('beforeend', sizeRow()); break;
    case 'rm-size': if (document.querySelectorAll('.size-row').length > 1) t.closest('.size-row').remove(); else toast('A product needs at least one size.'); break;
    case 'del-product':
      if (t.dataset.confirm !== '1') { t.dataset.confirm = '1'; t.textContent = 'Click again to delete'; break; }
      api('/api/admin/products/' + encodeURIComponent(t.dataset.id), { method: 'DELETE' }).then(function () { closeSheet(); toast('Product deleted'); productsView(); }).catch(function (er) { toast(er.message); });
      break;
    case 'review-toggle':
      api('/api/admin/reviews/' + t.dataset.id, { method: 'PATCH', body: { approved: t.dataset.approved !== '1' } }).then(function () { toast('Review updated'); reviewsView(); }).catch(function (er) { toast(er.message); });
      break;
    case 'review-del':
      if (t.dataset.confirm !== '1') { t.dataset.confirm = '1'; t.textContent = 'Sure?'; break; }
      api('/api/admin/reviews/' + t.dataset.id, { method: 'DELETE' }).then(reviewsView).catch(function (er) { toast(er.message); });
      break;
    case 'alert-test':
      t.disabled = true;
      api('/api/admin/alerts/test', { method: 'POST', body: {} }).then(function (r) {
        var m = $('#alert-msg'); if (m) m.textContent = (r.sent.length ? 'Sent to: ' + r.sent.join(', ') + '. ' : '') + (r.errors.length ? 'Problem: ' + r.errors.join('; ') : '');
      }).catch(function (er) { var m = $('#alert-msg'); if (m) m.textContent = er.message; }).then(function () { t.disabled = false; });
      break;
    case 'sub-del':
      api('/api/admin/subscribers/' + encodeURIComponent(t.dataset.email), { method: 'DELETE' }).then(subscribersView).catch(function (er) { toast(er.message); });
      break;
    case 'toggle-promo':
      api('/api/admin/promos/' + encodeURIComponent(t.dataset.code), { method: 'PUT', body: { percent: Number(t.dataset.pct), max_uses: Number(t.dataset.max), active: t.dataset.active !== '1' } }).then(promosView).catch(function (er) { toast(er.message); });
      break;
    case 'del-promo':
      if (t.dataset.confirm !== '1') { t.dataset.confirm = '1'; t.textContent = 'Sure?'; break; }
      api('/api/admin/promos/' + encodeURIComponent(t.dataset.code), { method: 'DELETE' }).then(promosView).catch(function (er) { toast(er.message); });
      break;
  }
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

var searchT;
document.addEventListener('input', function (e) {
  if (e.target.id === 'oq') { clearTimeout(searchT); searchT = setTimeout(function () { ofilter.q = e.target.value.trim(); loadOrders(); }, 250); }
});
function shrinkPhoto(file) {
  return new Promise(function (resolve, reject) {
    var fr = new FileReader();
    fr.onerror = function () { reject(new Error('Could not read that file.')); };
    fr.onload = function () {
      var im = new Image();
      im.onerror = function () { reject(new Error('That file is not a usable image.')); };
      im.onload = function () {
        var max = 1400, sc = Math.min(1, max / Math.max(im.width, im.height));
        var c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (b) { b ? resolve({ blob: b, preview: fr.result }) : reject(new Error('Could not process the photo.')); }, 'image/jpeg', 0.86);
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
document.addEventListener('change', function (e) {
  if (e.target.id === 'p-file' && e.target.files && e.target.files[0]) {
    var msg = $('#p-up-msg'); msg.textContent = 'Uploading…';
    shrinkPhoto(e.target.files[0]).then(function (r) {
      return fetch('/api/admin/upload', { method: 'POST', credentials: 'same-origin', headers: { 'X-Requested-With': 'noor-admin', 'Content-Type': 'image/jpeg' }, body: r.blob })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (j) { if (!res.ok) throw new Error(j.error || 'Upload failed.'); return j; }); })
        .then(function (j) { $('#p-image').value = j.url; var pv = $('#p-prev'); pv.src = r.preview; pv.style.display = ''; msg.textContent = 'Photo uploaded. Press Save product to keep it.'; });
    }).catch(function (er) { msg.textContent = er.message; });
    return;
  }
  if (e.target.id === 'os') { ofilter.status = e.target.value; loadOrders(); }
});

document.addEventListener('submit', function (e) {
  e.preventDefault();
  var id = e.target.id;
  var err = function (sel, m) { var el = $(sel); if (el) el.textContent = m; };
  if (id === 'login') {
    api('/api/admin/login', { method: 'POST', body: { password: $('#pw').value } }).then(function () { boot(); }).catch(function (er) { err('#login-err', er.message); });
  } else if (id === 'order-form') {
    api('/api/admin/orders/' + e.target.dataset.id, { method: 'PATCH', body: { status: $('#o-status').value, paid: $('#o-paid').checked, admin_note: $('#o-note').value } })
      .then(function () { closeSheet(); toast('Order updated'); loadOrders(); loadStats(); }).catch(function (er) { err('#o-err', er.message); });
  } else if (id === 'product-form') {
    var pid = e.target.dataset.id, body = readProductForm();
    api(pid ? '/api/admin/products/' + encodeURIComponent(pid) : '/api/admin/products', { method: pid ? 'PUT' : 'POST', body: body })
      .then(function () { closeSheet(); toast('Product saved'); productsView(); }).catch(function (er) { err('#p-err', er.message); });
  } else if (id === 'promo-form') {
    var code = $('#pc-code').value.trim().toUpperCase();
    if (!code) { err('#pc-err', 'Enter a code.'); return; }
    api('/api/admin/promos/' + encodeURIComponent(code), { method: 'PUT', body: { percent: Number($('#pc-pct').value), max_uses: Number($('#pc-max').value) } })
      .then(function () { toast('Promo code saved'); promosView(); }).catch(function (er) { err('#pc-err', er.message); });
  } else if (id === 'settings-form') {
    var g = function (k) { return $('#s-' + k).value; };
    var body2 = {};
    ['storeName', 'currency', 'shippingFee', 'freeShippingOver', 'contactEmail', 'contactPhone', 'whatsapp', 'hours', 'announcement', 'bankDetails', 'giftWrapFee', 'returnsPolicy', 'authenticityText', 'tzOffset'].forEach(function (k) { body2[k] = g(k); });
    api('/api/admin/settings', { method: 'PUT', body: body2 }).then(function () { currency = body2.currency; toast('Settings saved'); }).catch(function (er) { err('#s-err', er.message); });
  }
});

function boot() {
  api('/api/admin/me').then(function () {
    return api('/api/admin/settings').then(function (s) { currency = s.currency || currency; });
  }).then(shell).catch(function () { showLogin(); });
}
boot();
})();
