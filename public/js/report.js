import { api, requireLogin, esc, fmtDate } from './api.js';

if (requireLogin()) init();

const $ = (id) => document.getElementById(id);

async function init() {
  const cats = await api('/items/categories');
  $('category').innerHTML = '<option value="">Select…</option>' + cats.map((c) => `<option>${c}</option>`).join('');
  $('date').max = new Date().toISOString().slice(0, 10);
  $('date').value = $('date').max;

  // Custom feature: duplicate-item alert (checks while the user types)
  let timer;
  ['name', 'category', 'location'].forEach((id) => $(id).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(checkDuplicates, 500); }));
  $('category').addEventListener('change', checkDuplicates);
  $('form').addEventListener('submit', submit);
}

async function checkDuplicates() {
  const name = $('name').value.trim();
  const box = $('dupes');
  if (name.length < 3) { box.hidden = true; return; }
  try {
    const params = new URLSearchParams({ name, category: $('category').value, location: $('location').value.trim() });
    const matches = await api('/items/duplicates?' + params.toString());
    if (!matches.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<strong>Similar items already listed.</strong> Check these before posting a new one:<ul>' +
      matches.map((m) => `<li><a href="/item.html?id=${esc(m._id)}" target="_blank" rel="noopener">${esc(m.name)}</a> (${esc(m.type)}, ${esc(m.location)}, ${fmtDate(m.date)})</li>`).join('') + '</ul>';
  } catch { box.hidden = true; }
}

async function submit(e) {
  e.preventDefault();
  const err = $('error');
  err.textContent = '';
  const fields = ['type', 'name', 'category', 'description', 'location', 'date'];
  const values = Object.fromEntries(fields.map((f) => [f, $(f).value.trim()]));
  const missing = fields.find((f) => !values[f]);
  if (missing) { err.textContent = 'Please fill in the ' + missing + ' field.'; return; }
  const file = $('image').files[0];
  if (file && file.size > 2 * 1024 * 1024) { err.textContent = 'Image must be 2 MB or smaller.'; return; }

  const form = new FormData();
  fields.forEach((f) => form.append(f, values[f]));
  if (file) form.append('image', file);
  try {
    const item = await api('/items', { method: 'POST', form });
    location.href = '/item.html?id=' + item._id;
  } catch (ex) {
    err.textContent = ex.message;
  }
}
