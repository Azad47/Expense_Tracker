// Shared helpers, plus loading, checking and saving the data.
const $ = id => document.getElementById(id);
const iso = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'),
  String(d.getDate()).padStart(2, '0')].join('-');
let today = iso(new Date());
const money = n => '₹' + n.toLocaleString('en-IN', {minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2});
// Amount boxes show Indian commas while typing: 1,23,456.78
function withCommas(value) {
  const [whole, ...rest] = String(value).replace(/[^\d.]/g, '').split('.');
  const digits = whole.replace(/^0+(?=\d)/, '').slice(0, 13);
  return (digits ? Number(digits).toLocaleString('en-IN') : rest.length ? '0' : '')
    + (rest.length ? '.' + rest.join('').slice(0, 2) : '');
}
const amountIn = id => Number($(id).value.replace(/,/g, '')) || 0;
function withCommasIn(box) {
  box.addEventListener('input', () => {
    const after = box.value.slice(box.selectionStart).replace(/,/g, '').length;
    box.value = withCommas(box.value);
    // Keep the cursor beside the same digit, not the same position.
    let at = box.value.length;
    for (let left = after; at > 0 && left > 0; at--) if (box.value[at - 1] !== ',') left--;
    box.setSelectionRange(at, at);
    box.setCustomValidity('');
  });
}
['amount', 'billAmount', 'paidAmount', 'budget'].forEach(id => withCommasIn($(id)));
// For the forms that rely on the browser's own messages.
function needAmount(id) {
  if (amountIn(id) > 0) return true;
  $(id).setCustomValidity('Enter an amount above 0');
  $(id).reportValidity();
  return false;
}
const niceDate = s => { const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'}); };
// Categories with their own rooftop in the city. New people start with the STARTERS.
const BUILT_IN = {Food: '#ff7d5c', Groceries: '#5fcf95', Travel: '#58b4f0', Bills: '#ffc954', Rent: '#a58bf5',
  Shopping: '#f585b5', Health: '#65d6d3', Fun: '#f0a050', Other: '#a9b4cf'};
const STARTERS = ['Food', 'Travel', 'Bills', 'Shopping', 'Other'];
const COLORS = [...Object.values(BUILT_IN), '#8f9dff', '#b9d94c', '#d39a78'];
const MAX_CATS = 16; // plots in the largest city
let CATS = {};       // name -> color for the current categories, kept up to date by applyCats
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
  const cats = checkCats(d.cats, [...items, ...bills].map(x => x.cat));
  if (!cats) return null;
  const budgetOk = d.budget === undefined || Number.isFinite(d.budget) && d.budget >= 0;
  return {data: {budget: budgetOk && d.budget || 0, items, bills, cats: cats.list},
    bad: cats.bad + d.items.length - items.length + all.length - bills.length + (budgetOk ? 0 : 1)};
}
// Categories were added later, so older data has none: it gets the starters plus every category in use.
function checkCats(saved, used) {
  if (saved !== undefined && !Array.isArray(saved)) return null;
  const list = [], has = n => list.some(c => c.name.toLowerCase() === n.toLowerCase());
  const ok = c => c && typeof c.name === 'string' && c.name && c.name === c.name.trim() && c.name.length <= 20
    && /^#[0-9a-f]{6}$/i.test(c.color) && (c.roof === undefined || typeof c.roof === 'string') && (c.icon === undefined || typeof c.icon === 'string')
    && (c.budget === undefined || typeof c.budget === 'number' && c.budget > 0 && c.budget < 1e13) && !has(c.name);
  let bad = 0;
  (saved || []).forEach(c => ok(c) && list.length < MAX_CATS ? list.push(c) : bad++);
  if (!saved) for (const n in BUILT_IN) if (STARTERS.includes(n) || used.includes(n)) list.push({name: n, color: BUILT_IN[n]});
  if (!has('Other')) list.splice(MAX_CATS - 1, 1, {name: 'Other', color: BUILT_IN.Other});
  used.forEach(name => {
    const c = {name, color: BUILT_IN[name] || nextColor(list)};
    if (ok(c) && list.length < MAX_CATS) list.push(c);
  });
  list.push(...list.splice(list.findIndex(c => c.name === 'Other'), 1)); // always last
  return {list, bad};
}
function nextColor(list) {
  return COLORS.find(c => !list.some(x => x.color === c)) || COLORS[list.length % COLORS.length];
}
function parse(raw) { try { return check(JSON.parse(raw)); } catch (e) { return null; } }

let data = check({items: []}).data;
let lastRaw = store.get(KEY); // the saved text that data came from
if (lastRaw) {
  const found = parse(lastRaw);
  if (found) data = found.data;
  // Keep the original before the next save replaces it.
  if (!found || found.bad) store.set(DAMAGED_KEY, lastRaw);
}

function save() {
  const raw = JSON.stringify(data), ok = store.set(KEY, raw);
  if (ok) { lastRaw = raw; keepSafe(); }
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
    if (document.activeElement !== $('budget')) $('budget').value = withCommas(data.budget || '');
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
