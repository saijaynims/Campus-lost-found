import { api, requireLogin, esc, fmtDate, toast } from './api.js';

const $ = (id) => document.getElementById(id);
const empty = (cols, text) => `<tr><td colspan="${cols}" class="empty">${text}</td></tr>`;

async function load() {
  const [items, received, mine] = await Promise.all([api('/items/mine'), api('/claims/received'), api('/claims/mine')]);

  $('myItems').innerHTML = items.length ? items.map((i) => `<tr>
    <td><a href="/item.html?id=${esc(i._id)}">${esc(i.name)}</a></td>
    <td><span class="badge ${esc(i.type)}">${esc(i.type)}</span></td>
    <td>
      <select data-status="${esc(i._id)}" aria-label="Status for ${esc(i.name)}">
        ${['open', 'claimed', 'returned'].map((s) => `<option ${i.status === s ? 'selected' : ''}>${s}</option>`).join('')}
      </select>
    </td>
    <td>${fmtDate(i.date)}</td>
    <td><button class="btn small danger" data-delete="${esc(i._id)}">Delete</button></td></tr>`).join('') : empty(5, 'You have not posted any items yet.');

  $('received').innerHTML = received.length ? received.map((c) => `<tr>
    <td>${esc(c.item ? c.item.name : 'Deleted item')}</td>
    <td>${esc(c.claimant ? c.claimant.name : '')}<br><span class="meta">${esc(c.claimant ? c.claimant.email : '')}</span></td>
    <td>${esc(c.message)}</td>
    <td><span class="badge ${esc(c.status)}">${esc(c.status)}</span></td>
    <td>${c.status === 'pending' ? `<div class="row-actions"><button class="btn small" data-claim="${esc(c._id)}" data-action="approved">Approve</button><button class="btn small secondary" data-claim="${esc(c._id)}" data-action="rejected">Reject</button></div>` : ''}</td></tr>`).join('') : empty(5, 'No claims on your items yet.');

  $('myClaims').innerHTML = mine.length ? mine.map((c) => `<tr>
    <td>${c.item ? `<a href="/item.html?id=${esc(c.item._id)}">${esc(c.item.name)}</a>` : 'Deleted item'}</td>
    <td>${esc(c.message)}</td>
    <td><span class="badge ${esc(c.status)}">${esc(c.status)}</span></td></tr>`).join('') : empty(3, 'You have not submitted any claims.');
}

document.addEventListener('click', async (e) => {
  const del = e.target.closest('[data-delete]');
  const claim = e.target.closest('[data-claim]');
  try {
    if (del && confirm('Delete this listing and its claims?')) {
      await api('/items/' + del.dataset.delete, { method: 'DELETE' });
      toast('Listing deleted');
      load();
    } else if (claim) {
      await api('/claims/' + claim.dataset.claim, { method: 'PATCH', body: { status: claim.dataset.action } });
      toast('Claim ' + claim.dataset.action);
      load();
    }
  } catch (err) { toast(err.message); }
});

document.addEventListener('change', async (e) => {
  const sel = e.target.closest('[data-status]');
  if (!sel) return;
  try {
    await api('/items/' + sel.dataset.status, { method: 'PUT', body: { status: sel.value } });
    toast('Status updated');
  } catch (err) { toast(err.message); load(); }
});

if (requireLogin()) load().catch((err) => toast(err.message));
