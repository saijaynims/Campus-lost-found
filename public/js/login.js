import { api, auth } from './api.js';

document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = document.getElementById('error');
  err.textContent = '';
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  if (!email || !password) { err.textContent = 'Please enter your email and password.'; return; }
  try {
    const data = await api('/auth/login', { method: 'POST', body: { email, password } });
    auth.save(data.token, data.user);
    const next = new URLSearchParams(location.search).get('next');
    // only allow same-site relative redirects
    location.href = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard.html';
  } catch (ex) {
    err.textContent = ex.message;
  }
});
