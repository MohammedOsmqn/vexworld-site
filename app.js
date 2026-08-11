

/* ================================================================
   NOTE: cart / wishlist live in memory only (reset on reload) —
   swap for localStorage on your live deploy if you want persistence.
   "Pay Now" is a front-end simulation; real M-Pesa/card payments
   need a backend (Daraja API / Stripe / Flutterwave).
================================================================ */

const PRODUCTS = [
  { id:'p1', name:'To Thee Wor!d Tee', variant:'Black', price:1350, color:'black' },
  { id:'p2', name:'To Thee Wor!d Tee', variant:'White', price:1350, color:'white' },
  { id:'p3', name:'To Thee Wor!d Tee', variant:'Grey',  price:1350, color:'grey' },
  { id:'p4', name:'To Thee Wor!d Tee', variant:'Red',   price:1350, color:'red' },
  { id:'p5', name:'To Thee Wor!d Tee', variant:'Blue',  price:1350, color:'blue' },
];
const SIZES = ['M','L','XL','XXL'];
const LOOKBOOK_IMAGES = ['lookbook-03','lookbook-06'];

const money = n => 'KES ' + n.toLocaleString();
const frontSrc = p => `tee-${p.color}-front.jpg`;
const backSrc  = p => `tee-${p.color}-back.jpg`;

/* ---------- render shop grid ---------- */
const SWATCH_HEX = { black:'#1a1917', white:'#f2efe9', grey:'#9c988f', red:'#a5391f', blue:'#3d5a80' };
const filterState = { colors: new Set(), sort: 'featured' };

function getFilteredProducts(){
  let list = PRODUCTS.slice();
  if (filterState.colors.size > 0) list = list.filter(p => filterState.colors.has(p.color));
  if (filterState.sort === 'price-asc') list.sort((a,b) => a.price - b.price);
  else if (filterState.sort === 'price-desc') list.sort((a,b) => b.price - a.price);
  else if (filterState.sort === 'az') list.sort((a,b) => a.variant.localeCompare(b.variant));
  return list;
}

function renderFilterBar(){
  const colorWrap = document.getElementById('colorFilters');
  const colors = [...new Set(PRODUCTS.map(p => p.color))];
  colorWrap.innerHTML = colors.map(c => `<button type="button" class="swatch" data-color="${c}" style="background:${SWATCH_HEX[c]}" title="${c}"></button>`).join('');
  colorWrap.querySelectorAll('.swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      const c = sw.dataset.color;
      if (filterState.colors.has(c)) filterState.colors.delete(c); else filterState.colors.add(c);
      sw.classList.toggle('active');
      renderProducts();
    });
  });
  document.getElementById('sortSelect').addEventListener('change', e => {
    filterState.sort = e.target.value;
    renderProducts();
  });
  document.getElementById('filterClear').addEventListener('click', () => {
    filterState.colors.clear();
    filterState.sort = 'featured';
    document.getElementById('sortSelect').value = 'featured';
    colorWrap.querySelectorAll('.swatch').forEach(sw => sw.classList.remove('active'));
    renderProducts();
  });
}

function renderProducts(){
  const list = getFilteredProducts();
  const grid = document.getElementById('productGrid');
  const empty = document.getElementById('filterEmpty');
  document.getElementById('filterCount').textContent = `${list.length} piece${list.length===1?'':'s'}`;

  if (list.length === 0) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  grid.innerHTML = list.map((p, i) => `
    <div class="pcard reveal" data-id="${p.id}" style="transition-delay:${Math.min(i,6)*70}ms">
      <div class="pcard-media">
        <button type="button" class="wish-dot${wishlist.has(p.id)?' active':''}" data-wish="${p.id}"><svg viewBox="0 0 16 16" width="13" height="13"><path d="M8 13.8s-5.6-3.4-5.6-7.3A2.9 2.9 0 0 1 8 4.7a2.9 2.9 0 0 1 5.6 1.8c0 3.9-5.6 7.3-5.6 7.3Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg></button>
        <img class="front" src="${frontSrc(p)}" alt="${p.name} — ${p.variant}" loading="lazy">
        <img class="back" src="${backSrc(p)}" alt="${p.name} — ${p.variant} back" loading="lazy">
      </div>
      <div class="pcard-info">
        <div class="pcard-top-row">
          <span class="pcard-name">${p.name} — ${p.variant}</span>
          <span class="pcard-price">${money(p.price)}</span>
        </div>
        <div class="pcard-spec">240GSM · COTTON · NBO</div>
      </div>
      <button type="button" class="quick-add" data-add="${p.id}">Add To Bag</button>
    </div>
  `).join('');

  grid.querySelectorAll('.pcard').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.wish-dot') || e.target.closest('.quick-add')) return;
      openModal(card.dataset.id);
    });
  });
  grid.querySelectorAll('.wish-dot').forEach(btn => {
    btn.addEventListener('click', e => { e.stopPropagation(); toggleWish(btn.dataset.wish, btn); });
  });
  grid.querySelectorAll('[data-add]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      addToCart(btn.dataset.add, SIZES[0]);
    });
  });
  observeReveals();
}

function renderLookbook(){
  const grid = document.getElementById('lookGrid');
  grid.innerHTML = LOOKBOOK_IMAGES.map((id, i) => `
    <a href="${id}-thumb.jpg" target="_blank" rel="noopener noreferrer" class="reveal" style="transition-delay:${i*60}ms">
      <img src="${id}-thumb.jpg" alt="VEXWOR!D lookbook" loading="lazy">
    </a>
  `).join('');
  observeReveals();
}

/* ---------- wishlist ---------- */
const wishlist = new Set();
function toggleWish(id, btn){
  if (wishlist.has(id)) { wishlist.delete(id); btn.classList.remove('active'); }
  else { wishlist.add(id); btn.classList.add('active'); }
  document.getElementById('wishCount').textContent = wishlist.size;
}
document.getElementById('wishOpenBtn').addEventListener('click', () => {
  if (wishlist.size === 0) return;
  const names = [...wishlist].map(id => PRODUCTS.find(p=>p.id===id)?.variant).join(', ');
  alert('Saved units: ' + names);
});

/* ---------- quick view modal ---------- */
let activeProduct = null, activeSize = SIZES[0];
const modalBg = document.getElementById('modalBg');
function openModal(id){
  activeProduct = PRODUCTS.find(p => p.id === id);
  activeSize = SIZES[0];
  document.getElementById('modalImgFront').src = frontSrc(activeProduct);
  document.getElementById('modalImgBack').src = backSrc(activeProduct);
  document.getElementById('modalImgFront').classList.add('front');
  document.getElementById('modalImgBack').classList.remove('front');
  document.querySelectorAll('.modal-view-toggle button').forEach(b => b.classList.toggle('active', b.dataset.view==='front'));
  document.getElementById('modalImgBack').style.opacity = 0;
  document.getElementById('modalName').textContent = `${activeProduct.name} — ${activeProduct.variant}`;
  document.getElementById('modalMeta').textContent = `UNIT — ${activeProduct.variant.toUpperCase()} · NO RESTOCK`;
  document.getElementById('modalPrice').textContent = money(activeProduct.price);
  const sizesEl = document.getElementById('modalSizes');
  sizesEl.innerHTML = SIZES.map(s => `<button type="button" class="size-pill ${s===activeSize?'active':''}" data-size="${s}">${s}</button>`).join('');
  sizesEl.querySelectorAll('.size-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      activeSize = btn.dataset.size;
      sizesEl.querySelectorAll('.size-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
  modalBg.classList.add('show');
}
document.getElementById('modalClose').addEventListener('click', () => modalBg.classList.remove('show'));
modalBg.addEventListener('click', e => { if (e.target === modalBg) modalBg.classList.remove('show'); });
document.getElementById('modalAddBtn').addEventListener('click', () => { addToCart(activeProduct.id, activeSize); modalBg.classList.remove('show'); });
document.querySelectorAll('.modal-view-toggle button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.modal-view-toggle button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('modalImgBack').style.opacity = btn.dataset.view === 'back' ? 1 : 0;
  });
});

/* ---------- cart ---------- */
let cart = [];
function addToCart(id, size){
  const existing = cart.find(i => i.id === id && i.size === size);
  if (existing) existing.qty++; else cart.push({ id, size, qty: 1 });
  renderCart();
  openCart();
}
function renderCart(){
  const body = document.getElementById('cartBody');
  document.getElementById('cartCount').textContent = cart.reduce((a,i) => a+i.qty, 0);
  if (cart.length === 0){ body.innerHTML = '<div class="cart-empty">Your bag is empty.</div>'; document.getElementById('cartTotal').textContent = money(0); return; }
  let total = 0;
  body.innerHTML = cart.map((item, idx) => {
    const p = PRODUCTS.find(pp => pp.id === item.id);
    const lineTotal = p.price * item.qty; total += lineTotal;
    return `<div class="cart-item">
      <div class="cart-item-art"><img src="${frontSrc(p)}" alt=""></div>
      <div style="flex:1">
        <div class="cart-item-name">${p.name}</div>
        <div class="cart-item-meta">${p.variant} · Size ${item.size}</div>
        <div class="cart-item-row">
          <div class="qty-ctrl"><button data-qty="dec" data-idx="${idx}">–</button><span>${item.qty}</span><button data-qty="inc" data-idx="${idx}">+</button></div>
          <div class="cart-item-price">${money(lineTotal)}</div>
        </div>
        <div class="remove-item" data-remove="${idx}">Remove</div>
      </div></div>`;
  }).join('');
  document.getElementById('cartTotal').textContent = money(total);
  body.querySelectorAll('[data-qty]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = +btn.dataset.idx;
      if (btn.dataset.qty === 'inc') cart[idx].qty++;
      else { cart[idx].qty--; if (cart[idx].qty <= 0) cart.splice(idx,1); }
      renderCart();
    });
  });
  body.querySelectorAll('[data-remove]').forEach(btn => btn.addEventListener('click', () => { cart.splice(+btn.dataset.remove,1); renderCart(); }));
}
function cartTotal(){ return cart.reduce((s,i) => { const p = PRODUCTS.find(pp=>pp.id===i.id); return s+p.price*i.qty; }, 0); }

/* ---------- drawers ---------- */
const overlayBg = document.getElementById('overlayBg'), cartDrawer = document.getElementById('cartDrawer'), checkoutDrawer = document.getElementById('checkoutDrawer');
function openCart(){ cartDrawer.classList.add('show'); overlayBg.classList.add('show'); }
function closeCart(){ cartDrawer.classList.remove('show'); overlayBg.classList.remove('show'); }
function openCheckout(){ if (cart.length===0) return; document.getElementById('checkoutTotal').textContent = money(cartTotal()); cartDrawer.classList.remove('show'); checkoutDrawer.classList.add('show'); overlayBg.classList.add('show'); }
function closeCheckout(){ checkoutDrawer.classList.remove('show'); overlayBg.classList.remove('show'); }
document.getElementById('cartOpenBtn').addEventListener('click', openCart);
document.getElementById('cartCloseBtn').addEventListener('click', closeCart);
document.getElementById('checkoutOpenBtn').addEventListener('click', openCheckout);
document.getElementById('checkoutCloseBtn').addEventListener('click', closeCheckout);
overlayBg.addEventListener('click', () => { closeCart(); closeCheckout(); });
document.querySelectorAll('.pay-toggle button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.pay-toggle button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panelMpesa').classList.toggle('show', btn.dataset.pay==='mpesa');
    document.getElementById('panelCard').classList.toggle('show', btn.dataset.pay==='card');
  });
});
document.getElementById('payBtn').addEventListener('click', () => {
  const name = document.getElementById('ckName').value, phone = document.getElementById('ckPhone').value, address = document.getElementById('ckAddress').value;
  if (!name || !phone || !address){ alert('Please fill in your name, phone, and delivery address.'); return; }
  document.getElementById('checkoutBody').innerHTML = `<div class="confirm-screen"><p class="eyebrow">Order Received</p><h3>You're in the Wor!d.</h3><p>We've noted your order for ${name}. Real payment processing needs a backend — ask when you're ready to go live.</p></div>`;
  document.querySelector('#checkoutDrawer .drawer-foot').style.display = 'none';
  cart = []; renderCart();
});

/* ---------- search ---------- */
const searchBg = document.getElementById('searchBg'), searchInput = document.getElementById('searchInput');
document.getElementById('searchOpenBtn').addEventListener('click', () => { searchBg.classList.add('show'); setTimeout(()=>searchInput.focus(),300); renderSearch(''); });
document.getElementById('searchCloseBtn').addEventListener('click', () => searchBg.classList.remove('show'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') searchBg.classList.remove('show'); });
searchInput.addEventListener('input', () => renderSearch(searchInput.value));
function renderSearch(q){
  q = q.trim().toLowerCase();
  const matches = PRODUCTS.filter(p => (p.name+' '+p.variant).toLowerCase().includes(q));
  const results = document.getElementById('searchResults');
  results.innerHTML = matches.length
    ? matches.map(p => `<div class="search-row" data-go="${p.id}"><span>${p.name} — ${p.variant}</span><span>${money(p.price)}</span></div>`).join('')
    : `<div class="search-row" style="border:none;color:var(--faint);">No pieces match "${q}".</div>`;
  results.querySelectorAll('[data-go]').forEach(row => row.addEventListener('click', () => { searchBg.classList.remove('show'); openModal(row.dataset.go); }));
}

/* ---------- newsletter ---------- */
function handleNewsletter(form){
  form.addEventListener('submit', e => {
    e.preventDefault();
    form.innerHTML = '<span style="font-size:13px;">You\'re on the list.</span>';
  });
}
handleNewsletter(document.getElementById('newsletterForm'));
handleNewsletter(document.getElementById('npForm'));

/* ---------- newsletter popup (once, after scroll depth) ---------- */
const npBg = document.getElementById('npBg');
let npShown = false;
document.getElementById('npClose').addEventListener('click', () => npBg.classList.remove('show'));
npBg.addEventListener('click', e => { if (e.target === npBg) npBg.classList.remove('show'); });
window.addEventListener('scroll', () => {
  if (npShown) return;
  if (window.scrollY > document.body.scrollHeight * 0.35){
    npShown = true;
    setTimeout(() => npBg.classList.add('show'), 400);
  }
}, { passive:true });

/* ---------- mobile menu ---------- */
const mobileMenu = document.getElementById('mobileMenu');
document.getElementById('menuOpenBtn').addEventListener('click', () => mobileMenu.classList.add('show'));
document.getElementById('menuCloseBtn').addEventListener('click', () => mobileMenu.classList.remove('show'));
mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileMenu.classList.remove('show')));

/* ---------- nav hide-on-scroll-down + logo-to-center on scroll (mobile) ---------- */
let lastY = 0;
const header = document.getElementById('siteHeader');
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (y > lastY && y > 200) header.classList.add('hidden'); else header.classList.remove('hidden');
  header.classList.toggle('scrolled', y > 80);
  lastY = y;
}, { passive:true });

/* ---------- scroll parallax (hero + editorial imagery) ---------- */
const heroMedia = document.querySelector('.hero-media');
const editorialSection = document.querySelector('.editorial');
let parallaxTicking = false;
function updateParallax(){
  const vh = window.innerHeight;
  if (heroMedia) {
    const y = window.scrollY;
    if (y < vh) heroMedia.style.transform = `translateY(${Math.min(y * 0.12, 70)}px)`;
  }
  if (editorialSection && editorialImg) {
    const r = editorialSection.getBoundingClientRect();
    if (r.bottom > 0 && r.top < vh) {
      const progress = (vh - r.top) / (vh + r.height);
      const clamped = Math.max(0, Math.min(1, progress));
      editorialImg.style.transform = `translateY(${(clamped - 0.5) * 50}px) scale(1.08)`;
    }
  }
  parallaxTicking = false;
}
window.addEventListener('scroll', () => {
  if (!parallaxTicking) { requestAnimationFrame(updateParallax); parallaxTicking = true; }
}, { passive:true });

/* ---------- word-stagger reveal for section titles ---------- */
document.querySelectorAll('.section-title').forEach(el => {
  const words = el.textContent.trim().split(' ');
  el.innerHTML = words.map((w, i) =>
    `<span style="display:inline-block;opacity:0;transform:translateY(16px);transition:opacity .7s var(--ease) ${i*80}ms, transform .7s var(--ease) ${i*80}ms;">${w}</span>`
  ).join(' ');
});
const titleIo = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (en.isIntersecting) {
      en.target.querySelectorAll('span').forEach(s => { s.style.opacity = 1; s.style.transform = 'translateY(0)'; });
      titleIo.unobserve(en.target);
    }
  });
}, { threshold:0.4 });
document.querySelectorAll('.section-title').forEach(el => titleIo.observe(el));

/* ---------- cursor follower (desktop only) ---------- */
const cursorDot = document.getElementById('cursorDot'), cursorRing = document.getElementById('cursorRing');
let mx=0,my=0,rx=0,ry=0;
window.addEventListener('mousemove', e => { mx=e.clientX; my=e.clientY; cursorDot.style.left=mx+'px'; cursorDot.style.top=my+'px'; });
function ringLoop(){ rx+=(mx-rx)*0.18; ry+=(my-ry)*0.18; cursorRing.style.left=rx+'px'; cursorRing.style.top=ry+'px'; requestAnimationFrame(ringLoop); }
ringLoop();
document.addEventListener('mouseover', e => { if (e.target.closest('a,button,.pcard')) cursorRing.classList.add('big'); });
document.addEventListener('mouseout', e => { if (e.target.closest('a,button,.pcard')) cursorRing.classList.remove('big'); });

/* ---------- hero: wordmark image + spotlight ---------- */
const heroSection = document.getElementById('heroSection');
const heroSpotlight = document.getElementById('heroSpotlight');
heroSection.addEventListener('mousemove', e => {
  const r = heroSection.getBoundingClientRect();
  heroSpotlight.style.setProperty('--sx', ((e.clientX - r.left) / r.width * 100) + '%');
  heroSpotlight.style.setProperty('--sy', ((e.clientY - r.top) / r.height * 100) + '%');
});

/* ---------- editorial image: clip-path wipe on scroll into view ---------- */
const editorialImg = document.querySelector('.editorial img');
if (editorialImg) {
  const edIo = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) en.target.classList.add('wiped'); });
  }, { threshold:0.3 });
  edIo.observe(editorialImg);
}

/* ---------- theme: dark / light / system ---------- */
const THEME_ICONS = {
  dark:'<svg viewBox="0 0 16 16" fill="none" width="15" height="15"><path d="M13.5 9.5A6 6 0 1 1 6.5 2.5a5 5 0 0 0 7 7Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
  light:'<svg viewBox="0 0 16 16" fill="none" width="15" height="15"><circle cx="8" cy="8" r="3.2" stroke="currentColor" stroke-width="1.3"/><path d="M8 1v1.6M8 13.4V15M15 8h-1.6M2.6 8H1M12.7 3.3l-1.1 1.1M4.4 11.6l-1.1 1.1M12.7 12.7l-1.1-1.1M4.4 4.4 3.3 3.3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>',
  system:'<svg viewBox="0 0 16 16" fill="none" width="15" height="15"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.3"/><path d="M8 2a6 6 0 0 1 0 12Z" fill="currentColor"/></svg>'
};
const THEME_LABELS = { dark:'Dark', light:'Light', system:'System' };
let themeMode = 'dark';

function safeGetStorage(key){
  try { return localStorage.getItem(key); } catch(e) { return null; }
}
function safeSetStorage(key, val){
  try { localStorage.setItem(key, val); } catch(e) { /* preview sandboxes may block storage — theme still works for this session */ }
}

function systemPrefersLight(){
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
}

function applyTheme(mode){
  themeMode = mode;
  const resolved = mode === 'system' ? (systemPrefersLight() ? 'light' : 'dark') : mode;
  document.documentElement.setAttribute('data-theme', resolved);
  document.getElementById('themeIcon').innerHTML = THEME_ICONS[mode];
  document.getElementById('themeLabel').textContent = THEME_LABELS[mode];
  document.getElementById('mobileThemeIcon').innerHTML = THEME_ICONS[mode];
  document.getElementById('mobileThemeLabel').textContent = 'Theme: ' + THEME_LABELS[mode];
  safeSetStorage('vexworld-theme', mode);
}

document.getElementById('themeToggleBtn').addEventListener('click', () => {
  const order = ['dark','light','system'];
  applyTheme(order[(order.indexOf(themeMode) + 1) % order.length]);
});
document.getElementById('mobileThemeBtn').addEventListener('click', () => {
  const order = ['dark','light','system'];
  applyTheme(order[(order.indexOf(themeMode) + 1) % order.length]);
});

if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (themeMode === 'system') applyTheme('system');
  });
}

applyTheme(safeGetStorage('vexworld-theme') || 'dark');

/* ---------- smooth scroll (Lenis) ---------- */
let lenis;
if (window.Lenis && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  lenis = new Lenis({ duration: 1.1, easing: t => 1 - Math.pow(1 - t, 3) });
  function raf(time){ lenis.raf(time); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
}

/* ---------- scroll progress hairline ---------- */
const scrollProgress = document.getElementById('scrollProgress');
function updateScrollProgress(){
  const h = document.documentElement;
  const pct = (h.scrollTop) / (h.scrollHeight - h.clientHeight) * 100;
  scrollProgress.style.width = pct + '%';
}
window.addEventListener('scroll', updateScrollProgress, { passive:true });

/* ---------- magnetic buttons (hero CTA + checkout/add buttons) ---------- */
document.querySelectorAll('.hero-cta, .checkout-btn, .modal-add').forEach(btn => {
  btn.addEventListener('mousemove', e => {
    const r = btn.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width/2) * 0.25;
    const y = (e.clientY - r.top - r.height/2) * 0.35;
    btn.style.transform = `translate(${x}px, ${y}px)`;
  });
  btn.addEventListener('mouseleave', () => { btn.style.transform = 'translate(0,0)'; });
});

/* ---------- reveal on scroll ---------- */
function observeReveals(){
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold:0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
}

/* ---------- init ---------- */
window.addEventListener('load', () => {
  renderFilterBar();
  renderProducts();
  renderLookbook();
  renderCart();
  observeReveals();
  document.getElementById('heroSection').classList.add('loaded');
  setTimeout(() => document.getElementById('loader').classList.add('hide'), 1300);
});

