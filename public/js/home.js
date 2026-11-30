import { api, itemCard } from './api.js';

const $ = (id) => document.getElementById(id);

async function loadCategories() {
  const cats = await api('/items/categories');
  $('category').insertAdjacentHTML('beforeend', cats.map((c) => `<option>${c}</option>`).join(''));
}

async function loadItems() {
  const params = new URLSearchParams();
  ['q', 'type', 'category', 'location', 'sort'].forEach((k) => { const v = $(k).value.trim(); if (v) params.set(k, v); });
  $('list').innerHTML = '<div class="empty">Loading…</div>';
  try {
    const items = await api('/items?' + params.toString());
    $('count').textContent = items.length + ' item' + (items.length === 1 ? '' : 's') + ' found';
    $('list').innerHTML = items.length ? items.map(itemCard).join('') : '<div class="empty">No items match your search.</div>';
  } catch (err) {
    $('list').innerHTML = '<div class="empty error">' + err.message + '</div>';
  }
}

$('filters').addEventListener('submit', (e) => { e.preventDefault(); loadItems(); });
['type', 'category', 'sort'].forEach((id) => $(id).addEventListener('change', loadItems));

loadCategories().then(loadItems);
