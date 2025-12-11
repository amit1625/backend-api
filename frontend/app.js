// CONFIG
const API_BASE = 'http://localhost:5000/api';
const tokenKey = 'babbafly_token';
const userKey = 'babbafly_user';

// STATE
let state = {
  page: 1,
  limit: 12,
  total: 0,
  listings: [],
  categories: [],
  editingId: null
};

// HELPERS
function toast(msg, type = 'info', time = 3000) {
  const t = document.getElementById('toast');
  t.innerText = msg;
  t.className = 'toast ' + type;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), time);
}
function saveAuth(token, user) {
  localStorage.setItem(tokenKey, token);
  localStorage.setItem(userKey, JSON.stringify(user));
  renderAuth();
}
function clearAuth() {
  localStorage.removeItem(tokenKey);
  localStorage.removeItem(userKey);
  renderAuth();
}
function getToken() { return localStorage.getItem(tokenKey); }
function getUser() { return JSON.parse(localStorage.getItem(userKey) || 'null'); }
function authHeader() {
  const token = getToken();
  return token ? { 'Authorization': 'Bearer ' + token } : {};
}
function qs(id){ return document.getElementById(id); }
function showModal(contentHtml) {
  const modal = qs('modal');
  qs('modal-body').innerHTML = contentHtml;
  modal.classList.remove('hidden');
}
function hideModal(id='modal') { qs(id).classList.add('hidden'); }

// RENDER AUTH AREA
function renderAuth() {
  const user = getUser();
  const ui = qs('user-info');
  const btnCreate = qs('btn-create-new');
  if (user) {
    ui.style.display = 'inline-flex';
    ui.innerText = user.name;
    qs('show-login').style.display = 'none';
    qs('show-register').style.display = 'none';
    qs('logout').style.display = 'inline-block';
    btnCreate.style.display = 'inline-block';
  } else {
    ui.style.display = 'none';
    ui.innerText = '';
    qs('show-login').style.display = 'inline-block';
    qs('show-register').style.display = 'inline-block';
    qs('logout').style.display = 'none';
    btnCreate.style.display = 'none';
  }
}

// LOAD CATEGORIES
async function loadCategories() {
  try {
    const res = await fetch(API_BASE + '/categories');
    const cats = await res.json();
    state.categories = cats;
    const sel = qs('category-select');
    sel.innerHTML = '<option value="">All categories</option>' + cats.map(c => `<option value="${c._id}">${c.name}</option>`).join('');
    const inForm = qs('lst-category');
    if (inForm) inForm.innerHTML = '<option value="">Select category</option>' + cats.map(c => `<option value="${c._id}">${c.name}</option>`).join('');
  } catch (e) {
    console.error('loadCategories', e);
  }
}

// LOAD LISTINGS with filters / pagination
async function loadListings(page = 1) {
  state.page = page;
  const q = qs('search-q').value.trim();
  const location = qs('filter-location').value.trim();
  const price = qs('filter-price').value.trim();
  const sort = qs('sort').value;
  const category = qs('category-select').value;

  const params = new URLSearchParams();
  if (q) params.append('q', q);
  if (location) params.append('location', location);
  if (price) params.append('price', price);
  if (sort) params.append('sort', sort);
  if (category) params.append('category', category);
  params.append('page', page);
  params.append('limit', state.limit);

  try {
    qs('listings').innerHTML = '<div class="loader">Loading...</div>';
    const res = await fetch(API_BASE + '/listings?' + params.toString());
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to load');
    state.listings = data.listings || [];
    state.total = data.total || 0;
    renderListings();
    renderPagination();
  } catch (err) {
    qs('listings').innerHTML = `<div class="error">Error: ${err.message}</div>`;
    console.error(err);
  }
}

function renderListings() {
  const container = qs('listings');
  if (!state.listings.length) {
    container.innerHTML = '<div class="empty">No listings found</div>';
    return;
  }
  container.innerHTML = state.listings.map(l => listingCardHtml(l)).join('');
  // attach view/edit/delete handlers
  document.querySelectorAll('.btn-view').forEach(b => b.addEventListener('click', onView));
  document.querySelectorAll('.btn-edit').forEach(b => b.addEventListener('click', onEdit));
  document.querySelectorAll('.btn-delete').forEach(b => b.addEventListener('click', onDelete));
}

function listingCardHtml(l) {
  const img = (l.images && l.images.length) ? l.images[0] : '';
  const user = getUser();
  const isOwner = user && l.sellerId && user.id === l.sellerId._id;
  const canEdit = isOwner || (user && user.role === 'admin');
  return `
    <article class="card">
      <div class="card-media">
        ${img ? `<img src="${img}" alt="${escapeHtml(l.title)}">` : `<div class="no-image">No Image</div>`}
      </div>
      <div class="card-body">
        <h4 class="card-title">${escapeHtml(l.title)} <span class="price">₹${l.price}</span></h4>
        <p class="meta">${escapeHtml(l.location || '')} • ${l.category ? escapeHtml(l.category.name) : 'Uncategorized'}</p>
        <p class="desc">${shorten(l.description || '', 120)}</p>
        <div class="card-footer">
          <div class="seller">Seller: ${l.sellerId?.name || 'Unknown'}</div>
          <div class="actions">
            <button class="btn btn-outline btn-view" data-id="${l._id}">View</button>
            ${canEdit ? `<button class="btn btn-ghost btn-edit" data-id="${l._id}">Edit</button>` : ''}
            ${canEdit ? `<button class="btn btn-danger btn-delete" data-id="${l._id}">Delete</button>` : ''}
          </div>
        </div>
      </div>
    </article>
  `;
}

function escapeHtml(s='') {
  return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function shorten(s, n) { return s.length > n ? s.slice(0,n-1)+'…' : s; }

// Pagination
function renderPagination() {
  const out = qs('pagination');
  const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
  const cur = state.page;
  const pages = [];
  for (let p = 1; p <= totalPages; p++) pages.push(p);
  out.innerHTML = pages.map(p => `<button class="pg ${p===cur?'active':''}" data-p="${p}">${p}</button>`).join(' ');
  out.querySelectorAll('.pg').forEach(b => b.addEventListener('click', () => loadListings(Number(b.dataset.p))));
}

// VIEW listing
async function onView(e) {
  const id = e.currentTarget.dataset.id;
  try {
    const res = await fetch(API_BASE + '/listings/' + id);
    const l = await res.json();
    if (!res.ok) throw new Error(l.message || 'Failed');
    const imagesHtml = (l.images||[]).map(u => `<img src="${u}" class="detail-img">`).join('');
    const user = getUser();
    const isOwner = user && l.sellerId && user.id === l.sellerId._id;
    const detailHtml = `
      <div class="detail">
        <div class="detail-left">${imagesHtml || '<div class="no-image">No Image</div>'}</div>
        <div class="detail-right">
          <h2>${escapeHtml(l.title)} <span class="price">₹${l.price}</span></h2>
          <p class="meta">${escapeHtml(l.location || '')} • ${l.category ? escapeHtml(l.category.name) : ''}</p>
          <p>${escapeHtml(l.description||'')}</p>
          <p class="seller">Seller: ${l.sellerId?.name || 'Unknown'}</p>
          <div class="detail-actions">
            ${getToken() ? `<button id="btn-order-now" class="btn">Order Now</button>` : `<small>Please login to place order</small>`}
            ${isOwner ? `<button id="btn-edit-from-detail" class="btn btn-ghost">Edit</button>` : ''}
          </div>
        </div>
      </div>
    `;
    showModal(detailHtml);
    // attach order handler
    if (getToken()) qs('btn-order-now').addEventListener('click', async () => {
      try {
        const res = await fetch(API_BASE + '/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify({ listingId: l._id, amount: l.price })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Order failed');
        hideModal();
        toast('Order placed successfully', 'success');
      } catch (err) {
        toast('Order failed: ' + err.message, 'error');
      }
    });
    if (isOwner) qs('btn-edit-from-detail').addEventListener('click', () => {
      hideModal();
      openEditForm(l._id);
    });
  } catch (err) {
    toast('Error: ' + err.message, 'error');
  }
}

// EDIT / CREATE
qs('btn-create-new').addEventListener('click', () => openCreateForm());
function openCreateForm() {
  state.editingId = null;
  qs('form-title').innerText = 'Create Listing';
  qs('lst-title').value = '';
  qs('lst-price').value = '';
  qs('lst-location').value = '';
  qs('lst-images').value = '';
  qs('lst-description').value = '';
  qs('lst-category').value = '';
  qs('modal-form').classList.remove('hidden');
}
async function openEditForm(id) {
  try {
    const res = await fetch(API_BASE + '/listings/' + id);
    const l = await res.json();
    if (!res.ok) throw new Error(l.message || 'Failed');
    state.editingId = id;
    qs('form-title').innerText = 'Edit Listing';
    qs('lst-title').value = l.title || '';
    qs('lst-price').value = l.price || '';
    qs('lst-location').value = l.location || '';
    qs('lst-images').value = (l.images || []).join(', ');
    qs('lst-description').value = l.description || '';
    qs('lst-category').value = l.category?._id || '';
    qs('modal-form').classList.remove('hidden');
  } catch (err) {
    toast('Cannot edit: ' + err.message, 'error');
  }
}

qs('btn-save-listing').addEventListener('click', async () => {
  const title = qs('lst-title').value.trim();
  const price = Number(qs('lst-price').value);
  const location = qs('lst-location').value.trim();
  const images = qs('lst-images').value.split(',').map(s => s.trim()).filter(Boolean);
  const description = qs('lst-description').value.trim();
  const category = qs('lst-category').value;

  if (!title || !price) { toast('Title and price are required', 'error'); return; }

  const body = { title, price, location, images, description, category };

  try {
    const url = API_BASE + '/listings' + (state.editingId ? '/' + state.editingId : '');
    const method = state.editingId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...authHeader() },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed');
    hideModal('modal-form');
    toast(state.editingId ? 'Listing updated' : 'Listing created', 'success');
    loadListings(state.page);
  } catch (err) {
    toast(err.message, 'error');
  }
});
qs('btn-cancel-listing').addEventListener('click', () => hideModal('modal-form'));

// DELETE
async function onDelete(e) {
  if (!confirm('Delete this listing?')) return;
  const id = e.currentTarget.dataset.id;
  try {
    const res = await fetch(API_BASE + '/listings/' + id, {
      method: 'DELETE',
      headers: authHeader()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Delete failed');
    toast('Listing deleted', 'success');
    loadListings(state.page);
  } catch (err) {
    toast('Delete failed: ' + err.message, 'error');
  }
}

// EDIT button handler
function onEdit(e) {
  const id = e.currentTarget.dataset.id;
  openEditForm(id);
}

// AUTH handlers & UI wiring
qs('show-login').addEventListener('click', () => {
  qs('modal-auth').classList.remove('hidden');
  qs('login-form').style.display = 'block';
  qs('register-form').style.display = 'none';
});
qs('show-register').addEventListener('click', () => {
  qs('modal-auth').classList.remove('hidden');
  qs('login-form').style.display = 'none';
  qs('register-form').style.display = 'block';
});
qs('auth-close').addEventListener('click', () => hideModal('modal-auth'));
qs('modal-close').addEventListener('click', () => hideModal('modal'));
qs('modal-form-close').addEventListener('click', () => hideModal('modal-form'));

// auth actions
qs('switch-to-register').addEventListener('click', () => {
  qs('login-form').style.display = 'none';
  qs('register-form').style.display = 'block';
});
qs('switch-to-login').addEventListener('click', () => {
  qs('login-form').style.display = 'block';
  qs('register-form').style.display = 'none';
});

qs('btn-register').addEventListener('click', async () => {
  const name = qs('reg-name').value.trim();
  const email = qs('reg-email').value.trim();
  const phone = qs('reg-phone').value.trim();
  const password = qs('reg-password').value;
  if (!name || !email || !password) { toast('Name, email and password required', 'error'); return; }
  try {
    const res = await fetch(API_BASE + '/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Register failed');
    saveAuth(data.token, data.user);
    hideModal('modal-auth');
    toast('Registered & logged in', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
});

qs('btn-login').addEventListener('click', async () => {
  const email = qs('login-email').value.trim();
  const password = qs('login-password').value;
  if (!email || !password) { toast('Email & password required', 'error'); return; }
  try {
    const res = await fetch(API_BASE + '/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    saveAuth(data.token, data.user);
    hideModal('modal-auth');
    toast('Logged in', 'success');
    loadListings();
  } catch (err) {
    toast(err.message, 'error');
  }
});

qs('logout').addEventListener('click', () => {
  clearAuth();
  toast('Logged out', 'info');
  loadListings();
});

// apply filters
qs('btn-apply').addEventListener('click', () => loadListings(1));
qs('search-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadListings(1); });

// modal close by clicking overlay
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (ev) => {
  if (ev.target === m) m.classList.add('hidden');
}));

// UTIL
function init() {
  renderAuth();
  loadCategories().then(() => loadListings());
}
function shorten(s, n=100){ return s ? (s.length>n ? s.slice(0,n-1)+'…' : s) : ''; }

// initialize
init();
