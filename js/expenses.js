// Expenses, the monthly summary and the CSV export.
$('date').value = today;
$('month').value = today.slice(0, 7);
$('budget').value = data.budget || '';

// Editing reuses the add forms. A half-typed new expense is kept in draft and put back afterwards.
const FIELDS = ['amount', 'cat', 'pay', 'date', 'note'];
let editing = null, draft = null;
function fillForm(x) { FIELDS.forEach(f => $(f).value = x[f]); }
function showForm() {
  $('formTitle').hidden = $('formCancel').hidden = !editing;
  $('formSave').textContent = editing ? 'Save changes' : 'Add expense';
}
function editExpense(x) {
  draft = draft || Object.fromEntries(FIELDS.map(f => [f, $(f).value]));
  editing = x;
  fillForm(x);
  showForm();
  $('form').scrollIntoView();
  $('amount').focus({preventScroll: true});
}
function stopEditing() {
  if (!editing) return;
  fillForm(draft);
  editing = draft = null;
  showForm();
}
$('formCancel').onclick = stopEditing;

function renderExpenses() {
  const items = data.items.filter(x => x.date.startsWith($('month').value))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const total = items.reduce((s, x) => s + x.amount, 0);
  const left = data.budget - total;
  $('total').textContent = money(total);
  $('left').textContent = !data.budget ? 'No budget set'
    : left >= 0 ? money(left) + ' left' : money(-left) + ' over budget';
  $('budgetBar').style.width = data.budget ? Math.min(100, total / data.budget * 100) + '%' : '0';
  $('budgetBar').className = data.budget && left < 0 ? 'over' : '';

  const sums = {};
  items.forEach(x => sums[x.cat] = (sums[x.cat] || 0) + x.amount);
  $('cats').replaceChildren(...Object.entries(sums).sort((a, b) => b[1] - a[1]).map(([c, n]) => {
    const box = el('div'), row = el('div', '', 'row'), bar = el('div', '', 'bar'), fill = el('div');
    row.append(el('span', c), el('span', money(n)));
    fill.style.width = n / total * 100 + '%';
    bar.append(fill);
    box.append(row, bar);
    return box;
  }));

  $('list').replaceChildren(...items.map(x => {
    const row = el('div', '', 'row item'), info = el('div'), acts = el('div', '', 'acts');
    const edit = el('button', 'Edit', 'edit'), del = el('button', 'Delete', 'del');
    info.append(el('strong', money(x.amount) + ' · ' + x.cat),
      el('small', [x.date, x.pay, x.note].filter(Boolean).join(' · ')));
    edit.onclick = () => editExpense(x);
    del.onclick = () => {
      if (!confirm('Delete this expense?')) return;
      data.items = data.items.filter(i => i.id !== x.id);
      if (editing === x) stopEditing();
      // Deleting a bill's latest payment makes that bill due again.
      const bill = data.bills.find(b => b.id === x.bill);
      if (bill && x.billNo === bill.paid - 1) {
        bill.paid--;
        if (editingBill === bill) resetBillForm();
      }
      save();
    };
    acts.append(edit, del);
    row.append(info, acts);
    return row;
  }));
  if (!items.length) $('list').textContent = 'Nothing logged this month.';
}
$('form').onsubmit = e => {
  e.preventDefault();
  const x = {amount: Number($('amount').value), cat: $('cat').value,
    pay: $('pay').value, date: $('date').value, note: $('note').value.trim()};
  $('month').value = x.date.slice(0, 7);
  if (editing) {
    Object.assign(editing, x);
    stopEditing();
  } else {
    data.items.push({id: Date.now(), ...x});
    $('amount').value = $('note').value = '';
  }
  save();
};

$('budget').onchange = () => { data.budget = Math.max(0, Number($('budget').value) || 0); save(); };
$('month').onchange = () => render();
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
