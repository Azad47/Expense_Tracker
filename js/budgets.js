// Optional monthly budgets for categories. Kept on the category itself: {name, color, budget}.
const budgetOf = name => (data.cats.find(c => c.name === name) || {}).budget || 0;
const leftOf = (budget, spent) => Math.round((budget - spent) * 100) / 100;
// '' with no budget, otherwise 'fine', 'near' (80% used) or 'past'.
const budgetState = (budget, spent) => !budget ? '' : leftOf(budget, spent) < 0 ? 'past' : spent >= budget * 0.8 ? 'near' : 'fine';
function budgetText(budget, spent) {
  const left = leftOf(budget, spent);
  return left < 0 ? money(-left) + ' over its ' + money(budget) + ' budget' : left ? money(left) + ' left of ' + money(budget) : money(budget) + ' budget all used';
}

// One sheet for all of them, so setting several is a single visit.
function openBudgets(name) {
  $('limitList').replaceChildren(...data.cats.map(c => {
    const row = el('label', '', 'row item'), label = el('span'), box = el('input');
    label.append(dot(c.name), c.name);
    box.inputMode = 'decimal';
    box.enterKeyHint = 'done';
    box.autocomplete = 'off';
    box.maxLength = 20;
    box.placeholder = 'No budget';
    box.dataset.cat = c.name;
    box.value = withCommas(c.budget || '');
    withCommasIn(box);
    box.addEventListener('input', addUpBudgets);
    row.append(label, box);
    return row;
  }));
  addUpBudgets();
  $('limitBox').showModal();
  const box = name && [...$('limitList').querySelectorAll('input')].find(b => b.dataset.cat === name);
  if (box) box.focus(); else $('limitTitle').focus();
}
const typed = box => Number(box.value.replace(/,/g, '')) || 0;
function addUpBudgets() {
  const sum = Math.round([...$('limitList').querySelectorAll('input')].reduce((s, b) => s + typed(b), 0) * 100) / 100, spare = leftOf(data.budget, sum);
  $('limitSum').textContent = !sum ? 'Leave a category empty for no budget.'
    : 'Together: ' + money(sum) + (!data.budget ? '' : spare < 0 ? ', which is ' + money(-spare) + ' more than your monthly budget' : ' of your ' + money(data.budget) + ' monthly budget');
}
$('limitForm').onsubmit = e => {
  e.preventDefault();
  $('limitList').querySelectorAll('input').forEach(box => {
    const c = data.cats.find(x => x.name === box.dataset.cat); // another tab may have removed it
    if (c && typed(box)) c.budget = typed(box); else if (c) delete c.budget;
  });
  $('limitBox').close();
  if (save()) toast('Category budgets saved');
};
$('limitCancel').onclick = () => $('limitBox').close();
$('limitOpen').onclick = () => openBudgets();
