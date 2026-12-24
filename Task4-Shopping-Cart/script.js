// ---------- State ----------
let products = [];
let cart = loadCart();
let category = 'all';
let searchTerm = '';

const TAX_RATE = 0.10;
const SHIPPING_FEE = 5;
const FREE_SHIPPING_OVER = 100;

const productsEl = document.getElementById('products');
const statusEl = document.getElementById('status');
const cartCountEl = document.getElementById('cart-count');
const cartItemsEl = document.getElementById('cart-items');
const drawer = document.getElementById('cart-drawer');
const overlay = document.getElementById('overlay');
const checkoutBtn = document.getElementById('checkout-btn');
const modal = document.getElementById('checkout-modal');

// ---------- Helpers ----------
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function money(n) { return '$' + n.toFixed(2); }

function loadCart() {
  try { return JSON.parse(localStorage.getItem('cart')) || []; }
  catch (e) { return []; }
}
function saveCart() {
  try { localStorage.setItem('cart', JSON.stringify(cart)); } catch (e) {}
}

// ---------- Products ----------
async function loadProducts() {
  statusEl.textContent = 'Loading products...';
  try {
    const res = await fetch('https://fakestoreapi.com/products');
    if (!res.ok) throw new Error('Request failed');
    products = await res.json();
    statusEl.textContent = '';
    renderProducts();
  } catch (err) {
    statusEl.textContent = 'Could not load products. Check your internet and refresh.';
  }
}

function getVisibleProducts() {
  return products.filter(p => {
    const inCategory = category === 'all' ||
      (category === 'clothing' ? p.category.includes('clothing') : p.category === category);
    const matches = p.title.toLowerCase().includes(searchTerm);
    return inCategory && matches;
  });
}

function renderProducts() {
  const list = getVisibleProducts();
  if (list.length === 0) {
    productsEl.innerHTML = '';
    statusEl.textContent = 'No products found.';
    return;
  }
  statusEl.textContent = '';
  productsEl.innerHTML = list.map(p => `
    <article class="card">
      ${p.rating.rate >= 4.5 ? '<span class="badge">Top Rated</span>' : ''}
      <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}">
      <h3>${escapeHtml(p.title)}</h3>
      <p class="rating">Rating: ${p.rating.rate} (${p.rating.count} reviews)</p>
      <p class="price">${money(p.price)}</p>
      <button class="add-btn" data-id="${p.id}">Add to Cart</button>
    </article>`).join('');
}

// ---------- Cart actions ----------
function addToCart(id) {
  const item = cart.find(i => i.id === id);
  if (item) {
    item.qty++;
  } else {
    const p = products.find(p => p.id === id);
    if (!p) return;
    cart.push({ id: p.id, title: p.title, price: p.price, image: p.image, qty: 1 });
  }
  saveCart();
  renderCart();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function updateQuantity(id, change) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty += change;
  if (item.qty <= 0) { removeFromCart(id); return; }
  saveCart();
  renderCart();
}

function calculateTotal() {
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE;
  const tax = subtotal * TAX_RATE;
  return { subtotal, tax, shipping, total: subtotal + tax + shipping };
}

function renderCart() {
  if (cart.length === 0) {
    cartItemsEl.innerHTML = '<p class="empty">Your cart is empty</p>';
  } else {
    cartItemsEl.innerHTML = cart.map(i => `
      <div class="cart-item" data-id="${i.id}">
        <img src="${escapeHtml(i.image)}" alt="">
        <div class="cart-info">
          <p>${escapeHtml(i.title)}</p>
          <strong>${money(i.price)}</strong>
          <div class="qty">
            <button class="minus" aria-label="Decrease quantity">-</button>
            <span>${i.qty}</span>
            <button class="plus" aria-label="Increase quantity">+</button>
          </div>
          <button class="remove">Remove</button>
        </div>
      </div>`).join('');
  }
  const t = calculateTotal();
  document.getElementById('subtotal').textContent = money(t.subtotal);
  document.getElementById('tax').textContent = money(t.tax);
  document.getElementById('shipping').textContent = t.shipping === 0 ? 'Free' : money(t.shipping);
  document.getElementById('total').textContent = money(t.total);
  cartCountEl.textContent = cart.reduce((sum, i) => sum + i.qty, 0);
  checkoutBtn.disabled = cart.length === 0;
}

// ---------- Drawer ----------
function openCart() { drawer.classList.add('open'); overlay.classList.add('open'); }
function closeCart() { drawer.classList.remove('open'); overlay.classList.remove('open'); }

// ---------- Checkout (simulated) ----------
function checkout() {
  if (cart.length === 0) return;
  const { total } = calculateTotal();
  const orderId = 'ORD' + Date.now().toString().slice(-6);
  document.getElementById('order-msg').textContent =
    `Thank you! Your order ${orderId} of ${money(total)} has been placed.`;
  cart = [];
  saveCart();
  renderCart();
  closeCart();
  modal.showModal();
}

// ---------- Events ----------
document.getElementById('search').addEventListener('input', e => {
  searchTerm = e.target.value.trim().toLowerCase();
  renderProducts();
});

document.getElementById('categories').addEventListener('click', e => {
  const btn = e.target.closest('[data-category]');
  if (!btn) return;
  category = btn.dataset.category;
  document.querySelectorAll('#categories button')
    .forEach(b => b.classList.toggle('active', b === btn));
  renderProducts();
});

productsEl.addEventListener('click', e => {
  const btn = e.target.closest('.add-btn');
  if (btn) addToCart(Number(btn.dataset.id));
});

cartItemsEl.addEventListener('click', e => {
  const row = e.target.closest('.cart-item');
  if (!row) return;
  const id = Number(row.dataset.id);
  if (e.target.classList.contains('plus')) updateQuantity(id, 1);
  else if (e.target.classList.contains('minus')) updateQuantity(id, -1);
  else if (e.target.classList.contains('remove')) removeFromCart(id);
});

document.getElementById('cart-btn').addEventListener('click', openCart);
document.getElementById('close-cart').addEventListener('click', closeCart);
overlay.addEventListener('click', closeCart);
checkoutBtn.addEventListener('click', checkout);
document.getElementById('close-modal').addEventListener('click', () => modal.close());

// ---------- Start ----------
renderCart();
loadProducts();
