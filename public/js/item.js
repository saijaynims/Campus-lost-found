import { api, auth, esc, fmtDate, toast } from './api.js';

const id = new URLSearchParams(location.search).get('id');
const box = document.getElementById('detail');

async function load() {
  if (!id) { box.innerHTML = '<div class="empty">No item specified.</div>'; return; }
  try {
    const item = await api('/items/' + encodeURIComponent(id));
    render(item);
  } catch (err) {
    box.innerHTML = '<div class="empty error">' + esc(err.message) + '</div>';
  }
}

function render(item) {
  const u = auth.user;
  const isOwner = u && item.owner && item.owner._id === u.id;
  const canClaim = u && !isOwner && item.status === 'open';
  const img = item.image ? `<img class="item-img" style="height:auto;max-height:320px" src="${esc(item.image)}" alt="${esc(item.name)}">` : '';
  box.innerHTML = `
    <div class="detail">
      <div>${img}</div>
      <div class="card">
        <div><span class="badge ${esc(item.type)}">${esc(item.type)}</span> <span class="badge status">${esc(item.status)}</span></div>
        <h1 style="margin-top:10px">${esc(item.name)}</h1>
        <p>${esc(item.description)}</p>
        <p class="meta">Category: ${esc(item.category)}<br>Location: ${esc(item.location)}<br>Date: ${fmtDate(item.date)}<br>Posted by: ${esc(item.owner ? item.owner.name : 'Unknown')}</p>
        ${claimSection(canClaim, u, item)}
      </div>
    </div>`;
  const form = document.getElementById('claimForm');
  if (form) form.addEventListener('submit', submitClaim);
}

function claimSection(canClaim, u, item) {
  if (item.status !== 'open') return '<p class="meta">This item is no longer open for claims.</p>';
  if (!u) return `<a class="btn" href="/login.html?next=${encodeURIComponent(location.pathname + location.search)}">Login to claim</a>`;
  if (!canClaim) return '<p class="meta">This is your listing. Review claims from your dashboard.</p>';
  return `<form id="claimForm" class="form" novalidate>
    <div><label for="message">Why is this yours? Describe identifying details.</label>
    <textarea id="message" rows="3" maxlength="500" required></textarea></div>
    <div id="error" class="error" role="alert"></div>
    <button class="btn" type="submit">Submit claim</button></form>`;
}

async function submitClaim(e) {
  e.preventDefault();
  const err = document.getElementById('error');
  err.textContent = '';
  const message = document.getElementById('message').value.trim();
  if (message.length < 10) { err.textContent = 'Please give at least 10 characters of detail.'; return; }
  try {
    await api('/claims', { method: 'POST', body: { itemId: id, message } });
    toast('Claim submitted');
    setTimeout(() => (location.href = '/dashboard.html'), 800);
  } catch (ex) {
    err.textContent = ex.message;
  }
}

load();
