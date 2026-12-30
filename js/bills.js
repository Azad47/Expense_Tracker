// Recurring bills: due dates, payments and editing.
$('billCat').innerHTML = $('cat').innerHTML;
$('billCat').value = 'Bills';
$('billPay').innerHTML = $('pay').innerHTML;
$('billDate').value = today;

// Due date after n payments. Always counted from the start date, so a bill
// due on the 31st falls on the 28th in February and returns to the 31st in March.
// base is how many payments had been made when the start date was last set.
function dueDate(bill, n = bill.paid) {
  n -= bill.base || 0;
  const [y, m, d] = bill.start.split('-').map(Number);
  if (bill.every === 'week') return iso(new Date(y, m - 1, d + 7 * n));
  const month = m - 1 + n * {month: 1, quarter: 3, year: 12}[bill.every];
  return iso(new Date(y, month, Math.min(d, new Date(y, month + 1, 0).getDate())));
}

let paying = null;
function payBill(bill) {
  paying = bill;
  $('paidTitle').textContent = 'Pay ' + bill.name;
  $('paidAmount').value = bill.amount;
  $('paidDate').value = $('paidDate').max = iso(new Date());
  $('paidBox').showModal();
}
$('paidBox').onclose = () => { paying = null; };
$('paidCancel').onclick = () => $('paidBox').close();
$('paidForm').onsubmit = e => {
  e.preventDefault();
  const date = $('paidDate').value;
  data.items.push({id: Date.now(), amount: Number($('paidAmount').value), cat: paying.cat, pay: paying.pay,
    date, note: paying.name, bill: paying.id, billNo: paying.paid});
  paying.paid++;
  if (editingBill === paying) resetBillForm(); // its due date has moved
  $('month').value = date.slice(0, 7);
  $('paidBox').close();
  save();
};

let editingBill = null;
function showBillForm() {
  $('billTitle').textContent = editingBill ? 'Edit bill' : 'Add a recurring bill';
  $('billSave').textContent = editingBill ? 'Save changes' : 'Add bill';
  $('billCancel').hidden = !editingBill;
}
function editBill(b) {
  editingBill = b;
  $('billName').value = b.name;
  $('billAmount').value = b.amount;
  $('billCat').value = b.cat;
  $('billPay').value = b.pay;
  $('billEvery').value = b.every;
  $('billDate').value = dueDate(b);
  showBillForm();
  $('billBox').open = true;
  $('billBox').scrollIntoView();
  $('billName').focus({preventScroll: true});
}
function resetBillForm() {
  editingBill = null;
  $('billName').value = $('billAmount').value = '';
  $('billCat').value = 'Bills';
  $('billPay').selectedIndex = 0;
  $('billEvery').value = 'month';
  $('billDate').value = today;
  $('billBox').open = false;
  showBillForm();
}
$('billCancel').onclick = resetBillForm;

function renderBills() {
  const now = iso(new Date()), thisMonth = now.slice(0, 7);
  let due = 0;
  data.bills.forEach(b => {
    for (let n = b.paid; dueDate(b, n).slice(0, 7) <= thisMonth; n++) due += b.amount;
  });
  $('billsDue').textContent = !data.bills.length ? 'No recurring bills yet.'
    : due ? money(due) + ' still to pay this month' : 'All paid for this month';
  const sorted = [...data.bills].sort((a, b) => dueDate(a).localeCompare(dueDate(b)));
  $('bills').replaceChildren(...sorted.map(b => {
    const row = el('div', '', 'item bill'), info = el('div'), acts = el('div', '', 'acts');
    const pay = el('button', 'Mark paid', 'pay'), edit = el('button', 'Edit', 'edit'), del = el('button', 'Delete', 'del');
    const date = dueDate(b);
    const every = {week: 'weekly', month: 'monthly', quarter: 'every 3 months', year: 'yearly'}[b.every];
    info.append(el('strong', b.name), el('small', money(b.amount) + ' · ' + every),
      el('small', date < now ? 'Overdue since ' + date : date === now ? 'Due today' : 'Due ' + date,
        date <= now ? 'late' : ''));
    pay.onclick = () => payBill(b);
    edit.onclick = () => editBill(b);
    del.onclick = () => {
      if (!confirm('Delete this recurring bill? Expenses already logged will stay.')) return;
      data.bills = data.bills.filter(i => i.id !== b.id);
      if (editingBill === b) resetBillForm();
      save();
    };
    acts.append(pay, edit, del);
    row.append(info, acts);
    return row;
  }));
}

$('billForm').onsubmit = e => {
  e.preventDefault();
  const name = $('billName').value.trim();
  if (!name) return;
  const b = {name, amount: Number($('billAmount').value), cat: $('billCat').value,
    pay: $('billPay').value, every: $('billEvery').value};
  const start = $('billDate').value;
  if (!editingBill) data.bills.push({id: Date.now(), ...b, start, paid: 0});
  else {
    // Only a new date or frequency restarts the schedule.
    if (start !== dueDate(editingBill) || b.every !== editingBill.every)
      Object.assign(editingBill, {start, base: editingBill.paid});
    Object.assign(editingBill, b);
  }
  resetBillForm();
  save();
};
