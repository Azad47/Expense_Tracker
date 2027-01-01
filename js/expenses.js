// Expenses, the monthly summary and the CSV export.
$('date').value = today;
$('month').value = today.slice(0, 7);
$('budget').value = withCommas(data.budget || '');

// Quick add: a number pad and one-tap categories. Editing uses the same sheet, and a
// half-typed new expense is kept in draft and put back afterwards.
const FIELDS = ['amount', 'cat', 'pay', 'date', 'note'];
let editing = null, draft = null;
function fillForm(x) { FIELDS.forEach(f => $(f).value = x[f] === undefined ? '' : x[f]);
  $('amount').value = withCommas(x.amount);
}
function showForm(error) {
  $('formTitle').textContent = editing ? 'Edit expense' : 'Add expense';
  $('formSave').textContent = editing ? 'Save changes' : 'Add expense';
  $('formError').textContent = error || (!$('cat').value ? 'Pick a category' : !$('date').value ? 'Pick the day' : '');
  drawDates();
  catNames().forEach((c, i) => $('pick').children[i].setAttribute('aria-pressed', c === $('cat').value));
}
function press(key) {
  let v = $('amount').value.replace(/,/g, '');
  if (key === '⌫') v = v.slice(0, -1);
  else if (key === '.') v = v.includes('.') ? v : (v || '0') + '.';
  else if (/\.\d\d$/.test(v) || /^\d{9}$/.test(v)) return;
  else v = v === '0' ? key : v + key;
  $('amount').value = withCommas(v);
  showForm();
}
['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].forEach(key => {
  const b = key === '⌫' ? iconButton('back', 'Delete last digit') : el('button', key);
  b.type = 'button';
  if (key === '.') b.setAttribute('aria-label', 'Decimal point');
  b.onclick = () => press(key);
  $('pad').append(b);
});
function clearForm() {
  $('amount').value = $('note').value = $('cat').value = '';
  $('date').value = today;
}
function openSheet() {
  showForm();
  $('sheet').showModal();
  $('sheet').scrollTop = 0;
  $('amount').focus();
}
// Looking at another month, a new expense belongs there, but only the person knows the day. The
// date is left for them to pick, so today's coffee cannot slip into last month unnoticed.
let addMonth = today.slice(0, 7);
function startDate() {
  const viewing = !$('viewCity').hidden || !$('viewExpenses').hidden && !search.all;
  addMonth = viewing ? $('month').value : today.slice(0, 7);
  const halfTyped = $('amount').value || $('note').value;
  if (!halfTyped || !$('date').value) $('date').value = addMonth === today.slice(0, 7) ? today : '';
}
function addExpense() {
  startDate();
  // Starts with the category being looked at, if any.
  const looking = !$('viewCity').hidden ? selected : !$('viewExpenses').hidden ? onlyCat || search.cat : null;
  if (!$('cat').value && looking) $('cat').value = looking;
  openSheet();
}
document.querySelectorAll('[data-add]').forEach(b => b.onclick = addExpense);
function editExpense(x) {
  draft = draft || Object.fromEntries(FIELDS.map(f => [f, $(f).value]));
  editing = x;
  fillForm(x);
  openSheet();
}
function stopEditing() {
  if (!editing) return;
  fillForm(draft);
  editing = draft = null;
  $('sheet').close();
}
$('sheet').onclose = stopEditing;
$('formCancel').onclick = () => {
  if (editing) return stopEditing();
  clearForm();
  $('sheet').close();
};

let onlyCat = null; // category the list is narrowed to
// The full list starts with the latest few; a single category always shows everything.
const LATEST = 5;
let fullList = false;
$('moreList').onclick = () => { fullList = !fullList; render(); };
function showOnly(cat) {
  onlyCat = cat;
  closeSearch();
  render();
  document.querySelector('main').scrollTop = 0;
}
$('showAll').onclick = () => showOnly(null);
// Rounded to paise, because adding decimals drifts (0.1 + 0.2 is not quite 0.3).
const addUp = list => Math.round(list.reduce((s, x) => s + x.amount, 0) * 100) / 100;
const monthItems = () => data.items.filter(x => x.date.startsWith($('month').value + '-'));

const newestFirst = (a, b) => b.date.localeCompare(a.date) || b.id - a.id;

function renderExpenses() {
  const items = monthItems().sort(newestFirst);
  const shown = onlyCat ? items.filter(x => groupOf(x) === onlyCat) : items;
  const total = addUp(items);
  const left = data.budget - total;
  // With one category picked, this screen shows only that category.
  $('oneCat').hidden = $('showAll').hidden = !onlyCat;
  const limit = onlyCat ? budgetOf(onlyCat) : data.budget, used = addUp(shown);
  $('budgetLine').hidden = !!onlyCat && !limit;
  $('allCats').hidden = !!onlyCat || !items.length;
  if (onlyCat) $('oneCat').replaceChildren(dot(onlyCat), onlyCat);
  $('total').textContent = money(addUp(shown));
  $('left').textContent = onlyCat ? plural(shown.length, 'expense') + (limit ? ' · ' + budgetText(limit, used) : '') : left >= 0 ? money(left) + ' left' : money(-left) + ' over budget';
  if (!onlyCat && !data.budget) $('left').replaceChildren(budgetLink());
  if (onlyCat && !limit) {
    const set = el('button', 'Set a budget', 'link'), name = onlyCat;
    set.onclick = () => openBudgets(name);
    $('left').append(' · ', set);
  }
  $('budgetBar').style.width = limit ? Math.min(100, used / limit * 100) + '%' : '0';
  $('budgetBar').classList.toggle('past', budgetState(limit, used) === 'past');
  document.documentElement.classList.toggle('over', data.budget > 0 && left < 0);

  const sums = Object.create(null);
  items.forEach(x => sums[groupOf(x)] = (sums[groupOf(x)] || 0) + x.amount);
  $('cats').replaceChildren(...Object.entries(sums).sort((a, b) => b[1] - a[1]).map(([c, n]) => {
    const box = el('button'), row = el('div', '', 'row'), bar = el('div', '', 'bar'), fill = el('div'), name = el('span');
    name.append(dot(c), c);
    row.append(name, el('span', money(n)));
    fill.style.background = CATS[c];
    box.onclick = () => showOnly(c);
    fill.style.width = n / total * 100 + '%';
    bar.append(fill);
    box.append(row, bar);
    const limit = budgetOf(c), spent = Math.round(n * 100) / 100;
    if (limit) box.append(el('small', budgetText(limit, spent), budgetState(limit, spent)));
    return box;
  }));

  $('list').replaceChildren(...(onlyCat || fullList ? shown : shown.slice(0, LATEST)).map(expenseRow));
  $('moreList').hidden = !!onlyCat || shown.length <= LATEST;
  $('moreList').textContent = fullList ? 'Show latest ' + LATEST : 'Show all ' + plural(shown.length, 'expense');
  if (!shown.length) {
    const plots = el('span', '', 'towers empty');
    plots.append(el('i'), el('i'), el('i'));
    $('list').replaceChildren(plots, el('p', 'No ' + (onlyCat ? onlyCat + ' ' : '') + 'expenses in ' + monthTitle($('month').value) + '. Tap + to add one.', 'none'));
  }
}
function expenseRow(x) {
  const row = el('div', '', 'row item'), info = el('div'), acts = el('div', '', 'acts');
  const what = money(x.amount) + ' ' + x.cat;
  const edit = iconButton('edit', 'Edit ' + what, 'edit'), del = iconButton('trash', 'Delete ' + what, 'del');
  info.append(el('strong', money(x.amount) + ' · ' + x.cat),
    el('small', [niceDate(x.date), x.pay, x.note].filter(Boolean).join(' · ')));
  edit.onclick = () => editExpense(x);
  del.onclick = () => {
    withUndo('Deleted ' + money(x.amount) + ' · ' + x.cat, () => {
      data.items = data.items.filter(i => i.id !== x.id);
      // Deleting a bill's latest payment makes that bill due again.
      const bill = data.bills.find(b => b.id === x.bill);
      if (bill && x.billNo === bill.paid - 1) {
        bill.paid--;
        if (editingBill === bill) resetBillForm();
      }
    });
  };
  acts.append(edit, del);
  row.append(dot(groupOf(x)), info, acts);
  return row;
}
$('form').onsubmit = e => {
  e.preventDefault();
  const amount = amountIn('amount');
  const missing = !(amount > 0) ? 'Enter an amount first' : !$('cat').value ? 'Pick a category first'
    : !$('date').value ? 'Pick the day' : '';
  if (missing) {
    showForm(missing);
    $('amount').focus(); // closes the phone's keyboard if the note was being typed
    if (amount > 0 && $('cat').value) $('dateButton').click(); // only the day is missing
    return;
  }
  const x = {amount, cat: $('cat').value,
    pay: $('pay').value, date: $('date').value, note: $('note').value.trim()};
  $('month').value = x.date.slice(0, 7);
  const adding = !editing;
  if (editing) {
    Object.assign(editing, x);
    stopEditing();
  } else {
    data.items.push({id: Date.now(), ...x});
    clearForm();
    $('sheet').close();
    selected = x.cat;
  }
  if (x.cat !== onlyCat) onlyCat = null;
  if (!save()) return;
  const limit = budgetOf(x.cat), left = leftOf(limit, addUp(monthItems().filter(i => groupOf(i) === x.cat)));
  toast(adding ? 'Added ' + money(x.amount) + ' to ' + x.cat + (!limit ? '' : left < 0 ? ' · ' + money(-left) + ' over its budget' : ' · ' + money(left) + ' left')
    : 'Changes saved');
  if (!adding) return;
  if (navigator.vibrate) navigator.vibrate(limit && left < 0 && left + x.amount >= 0 ? [12, 500, 40, 40, 25] : 12); // a rumble as the building breaks
  if (!$('viewCity').hidden) {
    selectCat(x.cat); // brings its button into view
    if (city && !flat) city.pay(x.cat);
  }
};

function budgetLink() {
  const b = el('button', 'Set a budget', 'link');
  b.onclick = () => { show('more'); $('budget').focus(); };
  return b;
}
$('budget').onchange = () => {
  data.budget = amountIn('budget');
  if (save()) toast(data.budget ? 'Budget set to ' + money(data.budget) : 'Budget removed');
};
// Enter, Go or Done on the keyboard: leaving the box saves it and closes the keyboard.
$('budgetForm').onsubmit = e => { e.preventDefault(); $('budget').blur(); };
function moveMonth(by) { pickMonth(shiftMonth($('month').value, by)); }
$('prevMonth').onclick = () => moveMonth(-1);
$('nextMonth').onclick = () => moveMonth(1);
$('export').onclick = () => {
  const q = v => {
    v = String(v);
    if (/^[=+\-@]/.test(v)) v = "'" + v;
    return '"' + v.replace(/"/g, '""') + '"';
  };
  const rows = [['Date', 'Amount', 'Category', 'Paid by', 'Note'],
    ...data.items.map(x => [x.date, x.amount, x.cat, x.pay, x.note])];
  const csv = '\ufeff' + rows.map(r => r.map(q).join(',')).join('\n');
  download(new File([csv], 'expenses.csv', {type: 'text/csv'}));
};
