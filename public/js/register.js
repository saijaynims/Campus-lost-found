import { api, auth } from './api.js';

document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = document.getElementById('error');
  err.textContent = '';
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  if (name.length < 2) { err.textContent = 'Please enter your name.'; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Please enter a valid email.'; return; }
  if (password.length < 6) { err.textContent = 'Password must be at least 6 characters.'; return; }
  try {
    const data = await api('/auth/register', { method: 'POST', body: { name, email, password } });
    auth.save(data.token, data.user);
    location.href = '/dashboard.html';
  } catch (ex) {
    err.textContent = ex.message;
  }
});
