// Shared helpers: Fetch API wrapper, auth storage, navigation, escaping, toast.

export const auth = {
  get token() { return localStorage.getItem('lf_token'); },
  get user() {
    try { return JSON.parse(localStorage.getItem('lf_user')); } catch { return null; }
  },
  save(token, user) {
    localStorage.setItem('lf_token', token);
    localStorage.setItem('lf_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('lf_token');
    localStorage.removeItem('lf_user');
  }
};

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  if (auth.token) headers.Authorization = 'Bearer ' + auth.token;
  let payload;
  if (form) {
    payload = form; // FormData: browser sets the multipart boundary
  } else if (body) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch('/api' + path, { method, headers, body: payload });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && auth.token) { auth.clear(); }
    const err = new Error((data && data.message) || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

export function esc(value) {
  const div = document.createElement('div');
  div.textContent = value == null ? '' : String(value);
  return div.innerHTML;
}

export const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

export function requireLogin() {
  if (!auth.token) { location.href = '/login.html?next=' + encodeURIComponent(location.pathname + location.search); return false; }
  return true;
}

export function renderNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;
  const u = auth.user;
  let html = '<a href="/">Home</a>';
  if (u) {
    html += '<a href="/report.html">Report item</a><a href="/dashboard.html">My dashboard</a>';
    if (u.role === 'admin') html += '<a href="/admin.html">Admin</a>';
    html += `<span class="meta">${esc(u.name)}</span><button class="linklike" id="logout">Logout</button>`;
  } else {
    html += '<a href="/login.html">Login</a><a class="btn small" href="/register.html">Register</a>';
  }
  nav.innerHTML = html;
  const lo = document.getElementById('logout');
  if (lo) lo.addEventListener('click', () => { auth.clear(); location.href = '/'; });
}

export function itemCard(item) {
  const img = item.image ? `<img src="${esc(item.image)}" alt="${esc(item.name)}" loading="lazy">` : '';
  return `<a class="card item-card" href="/item.html?id=${esc(item._id)}" style="color:inherit;text-decoration:none">
    ${img}
    <div><span class="badge ${esc(item.type)}">${esc(item.type)}</span> <span class="badge status">${esc(item.status)}</span></div>
    <h3>${esc(item.name)}</h3>
    <div class="meta">${esc(item.category)} · ${esc(item.location)} · ${fmtDate(item.date)}</div>
  </a>`;
}

renderNav();
