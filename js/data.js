// Shared helpers, plus loading, checking and saving the data.
const $ = id => document.getElementById(id);
const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'),
  String(d.getDate()).padStart(2, '0')].join('-');
let today = iso(new Date());
const money = n => '₹' + n.toLocaleString('en-IN', {maximumFractionDigits: 2});
function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
function el(tag, text, cls) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

// Kept from before the app was renamed. Changing it would lose everyone's saved data.
const KEY = 'my-expenses';
const BACKUP_KEY = KEY + '-last-backup';       // time of the last backup
const DAMAGED_KEY = KEY + '-damaged';         // saved data that could not be read
const UNDO_KEY = KEY + '-before-restore';     // data replaced by the last restore
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  remove(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

// Checks saved or restored data. Returns the usable part and how many entries were
// unusable, or null if it is not tracker data at all.
function check(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.items)) return null;
  if (d.bills !== undefined && !Array.isArray(d.bills)) return null;
  const text = v => typeof v === 'string';
  const amount = v => typeof v === 'number' && v > 0 && v < 1e13;
  const count = v => Number.isInteger(v) && v >= 0 && v < 1e5;
  const date = v => text(v) && /^\d{4,6}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
  const base = x => x && Number.isFinite(x.id) && amount(x.amount) && text(x.cat) && text(x.pay);
  const items = d.items.filter(x => base(x) && date(x.date) && (x.note === undefined || text(x.note)));
  const all = d.bills || [];
  const bills = all.filter(b => base(b) && text(b.name) && date(b.start) && count(b.paid)
    && (b.base === undefined || count(b.base)) && ['week', 'month', 'quarter', 'year'].includes(b.every));
  const budgetOk = d.budget === undefined || Number.isFinite(d.budget) && d.budget >= 0;
  return {data: {budget: budgetOk && d.budget || 0, items, bills},
    bad: d.items.length - items.length + all.length - bills.length + (budgetOk ? 0 : 1)};
}
function parse(raw) { try { return check(JSON.parse(raw)); } catch (e) { return null; } }

let data = {budget: 0, items: [], bills: []};
let lastRaw = store.get(KEY); // the saved text that data came from
if (lastRaw) {
  const found = parse(lastRaw);
  if (found) data = found.data;
  // Keep the original before the next save replaces it.
  if (!found || found.bad) store.set(DAMAGED_KEY, lastRaw);
}

function save() {
  const raw = JSON.stringify(data), ok = store.set(KEY, raw);
  if (ok) lastRaw = raw;
  else alert('Could not save. Browser storage is blocked or full.');
  render();
  return ok;
}
// Picks up changes made in another tab, so saving here does not undo them.
function sync() {
  const raw = store.get(KEY);
  if (raw && raw !== lastRaw) {
    const found = parse(raw);
    if (!found || found.bad) return;
    data = found.data;
    lastRaw = raw;
    if (document.activeElement !== $('budget')) $('budget').value = data.budget || '';
    if (editing) {
      editing = data.items.find(x => x.id === editing.id);
      if (!editing) { editing = true; stopEditing(); }
    }
    const same = b => b && data.bills.find(x => x.id === b.id && x.paid === b.paid);
    if (editingBill && !(editingBill = same(editingBill))) resetBillForm();
    if (paying && !(paying = same(paying))) $('paidBox').close();
  }
  render();
}
