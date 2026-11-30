import { api, auth, requireLogin, esc, toast } from './api.js';

const $ = (id) => document.getElementById(id);

async function load() {
  const [stats, items, claims] = await Promise.all([api('/admin/stats'), api('/admin/items'), api('/admin/claims')]);

  const tiles = [
    ['Users', stats.users], ['Listings', stats.items], ['Open', stats.open], ['Returned', stats.returned],
    ['Claims', stats.claims], ['Pending claims', stats.pendingClaims]
  ];
  $('stats').innerHTML = tiles.map(([l, n]) => `<div class="card stat"><div class="n">${n}</div><div class="l">${l}</div></div>`).join('');

  const max = Math.max(stats.lost, stats.found, 1);
  $('bars').innerHTML = [['Lost', stats.lost], ['Found', stats.found]].map(([l, n]) =>
    `<div class="bar-row"><span>${l}</span><div class="bar-track"><div class="bar-fill" style="width:${(n / max) * 100}%"></div></div><span>${n}</span></div>`).join('');

  $('items').innerHTML = items.map((i) => `<tr>
    <td><a href="/item.html?id=${esc(i._id)}">${esc(i.name)}</a></td>
    <td><span class="badge ${esc(i.type)}">${esc(i.type)}</span></td>
    <td>${esc(i.owner ? i.owner.name : '')}</td>
    <td><select data-status="${esc(i._id)}" aria-label="Status for ${esc(i.name)}">${['open', 'claimed', 'returned'].map((s) => `<option ${i.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
    <td><button class="btn small danger" data-delete="${esc(i._id)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">No listings.</td></tr>';

  $('claims').innerHTML = claims.map((c) => `<tr>
    <td>${esc(c.item ? c.item.name : 'Deleted item')}</td>
    <td>${esc(c.claimant ? c.claimant.name : '')}</td>
    <td>${esc(c.message)}</td>
    <td><span class="badge ${esc(c.status)}">${esc(c.status)}</span></td>
    <td>${c.status === 'pending' ? `<div class="row-actions"><button class="btn small" data-claim="${esc(c._id)}" data-action="approved">Approve</button><button class="btn small secondary" data-claim="${esc(c._id)}" data-action="rejected">Reject</button></div>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No claims.</td></tr>';
}

document.addEventListener('click', async (e) => {
  const del = e.target.closest('[data-delete]');
  const claim = e.target.closest('[data-claim]');
  try {
    if (del && confirm('Delete this listing?')) { await api('/items/' + del.dataset.delete, { method: 'DELETE' }); toast('Deleted'); load(); }
    else if (claim) { await api('/claims/' + claim.dataset.claim, { method: 'PATCH', body: { status: claim.dataset.action } }); toast('Claim ' + claim.dataset.action); load(); }
  } catch (err) { toast(err.message); }
});

document.addEventListener('change', async (e) => {
  const sel = e.target.closest('[data-status]');
  if (!sel) return;
  try { await api('/items/' + sel.dataset.status, { method: 'PUT', body: { status: sel.value } }); toast('Status updated'); load(); }
  catch (err) { toast(err.message); }
});

if (requireLogin()) {
  if (!auth.user || auth.user.role !== 'admin') {
    $('denied').textContent = 'Admin access required.';
  } else {
    $('content').hidden = false;
    load().catch((err) => { $('content').hidden = true; $('denied').textContent = err.message; });
  }
}
