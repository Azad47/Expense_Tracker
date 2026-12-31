// Search and filters on the Expenses screen. While searching, the results replace the summary.
const FOUND_STEP = 50; // results drawn at a time
const search = {on: false, cat: null, pay: null, all: false, limit: FOUND_STEP};
const PAYS = [...$('pay').options].map(o => o.value);

// Every word must match the note, category or payment method, or be the amount: "450" finds
// ₹450 and ₹450.50, but not ₹1,450.
function matches(x, words) {
  if (search.cat && groupOf(x) !== search.cat || search.pay && x.pay !== search.pay) return false;
  const text = [x.note, x.cat, x.pay].join(' ').toLowerCase().replace(/,/g, '');
  const amount = x.amount.toFixed(2);
  return words.every(w => text.includes(w) || amount === w || amount.split('.')[0] === w || String(x.amount) === w);
}
function renderSearch() {
  $('summary').hidden = search.on;
  $('found').hidden = $('searchClose').hidden = !search.on;
  $('searchIcon').hidden = search.on;
  $('searchClear').hidden = !search.on || !$('search').value;
  document.documentElement.toggleAttribute('data-searching', search.on);
  document.documentElement.toggleAttribute('data-all-months', search.all);
  if (!search.on) return;
  if (search.cat && !(search.cat in CATS)) search.cat = null;
  const month = monthTitle($('month').value);
  chips('foundScope', [month, 'All months'], search.all ? 'All months' : month, v => { search.all = v !== month; });
  chips('foundCats', catNames(), search.cat, v => { search.cat = v === search.cat ? null : v; }, true);
  chips('foundPays', PAYS, search.pay, v => { search.pay = v === search.pay ? null : v; });

  const words = $('search').value.toLowerCase().replace(/[₹,]/g, '').split(/\s+/).filter(Boolean);
  const everywhere = data.items.filter(x => matches(x, words));
  const list = (search.all ? everywhere : everywhere.filter(x => x.date.startsWith($('month').value + '-'))).sort(newestFirst);
  const text = list.length ? plural(list.length, 'expense') + ' · ' + money(addUp(list))
    : 'Nothing found' + (search.all ? '' : ' in ' + month);
  // Screen readers announce changes here, so leave it alone when nothing changed.
  if ($('foundTotal').textContent !== text) $('foundTotal').textContent = text;
  $('foundList').replaceChildren(...list.slice(0, search.limit).map(expenseRow));
  $('foundMore').hidden = list.length <= search.limit;
  $('foundMore').textContent = 'Show ' + Math.min(FOUND_STEP, list.length - search.limit) + ' more';
  $('foundElsewhere').hidden = search.all || !!list.length || !everywhere.length;
  $('foundElsewhere').textContent = 'Show ' + everywhere.length + ' from all months';
  $('foundHint').hidden = !!list.length || !$('foundElsewhere').hidden;
}
// A row of buttons where one can be on. Keeps keyboard focus and scroll position when redrawn.
function chips(id, names, on, pick, dots) {
  const box = $(id), place = [...box.children].indexOf(document.activeElement), x = box.scrollLeft;
  box.replaceChildren(...names.map(n => {
    const b = el('button');
    b.type = 'button';
    b.append(...(dots ? [dot(n)] : []), el('span', n));
    b.setAttribute('aria-pressed', n === on);
    b.onclick = () => { pick(n); redoSearch(); };
    return b;
  }));
  box.classList.toggle('many', names.length > 5);
  box.scrollLeft = x;
  if (place >= 0 && box.children[place]) box.children[place].focus({preventScroll: true});
}
function redoSearch() { search.limit = FOUND_STEP; renderSearch(); }
function closeSearch() {
  if (backButton) backButton.destroy();
  backButton = null;
  Object.assign(search, {on: false, cat: null, pay: null, all: false, limit: FOUND_STEP});
  $('search').value = '';
}
// Lets the phone's Back button (or Escape) close the search, in browsers that support it.
let backButton = null;
function watchBack() {
  if (!window.CloseWatcher) return;
  backButton = new CloseWatcher();
  backButton.onclose = () => { backButton = null; showOnly(null); };
}
// Starts with the category being looked at, if any.
$('search').onfocus = () => {
  if (search.on) return;
  search.on = true;
  search.cat = onlyCat;
  onlyCat = null;
  watchBack();
  render();
};
$('search').oninput = redoSearch;
$('searchForm').onsubmit = e => { e.preventDefault(); $('search').blur(); }; // closes the phone's keyboard
$('searchClear').onclick = () => { $('search').value = ''; $('search').focus(); redoSearch(); };
$('searchClose').onclick = () => showOnly(null);
$('foundMore').onclick = () => { search.limit += FOUND_STEP; renderSearch(); };
$('foundElsewhere').onclick = () => { search.all = true; redoSearch(); };
