// Month by month: recent months side by side, and what changed most since the month before.
const COMPARE_FROM = 5; // day of the month; before this, one rent payment would decide everything

// Spending in a month, in total and per category. With a day, only up to that day.
function spending(month, day = 31) {
  const last = month + '-' + String(day).padStart(2, '0'), cats = Object.create(null);
  const items = data.items.filter(x => x.date.startsWith(month + '-') && x.date <= last);
  items.forEach(x => cats[groupOf(x)] = (cats[groupOf(x)] || 0) + x.amount);
  return {n: items.length, total: addUp(items), cats};
}
const difference = (a, b) => Math.round((a - b) * 100) / 100;

function renderCompare() {
  const month = $('month').value, current = today.slice(0, 7), chosen = Number(store.get(SPAN_KEY));
  const span = SPANS.includes(chosen) ? chosen : SPANS[0];
  // Starts at the first month with an expense, so new people never see a row of empty bars.
  const used = [...new Set(data.items.map(x => x.date.slice(0, -3)))].filter(m => m <= current).sort(), first = used[0];
  $('compare').hidden = !!onlyCat || used.length < 2 || month < first || month > current;
  if ($('compare').hidden) return;
  // Recent months keep the same bars, so the one just tapped does not move.
  const end = month > shiftMonth(current, -span) && month <= current ? current : month;
  const months = [];
  for (let m = end; months.length < span && m >= first; m = shiftMonth(m, -1)) months.unshift(m);
  const totals = months.map(m => spending(m).total);
  drawSpans(span, first, end);

  const top = Math.max(...totals), place = [...$('compareBars').children].indexOf(document.activeElement);
  $('compareBars').replaceChildren(...months.map((m, i) => {
    const b = el('button'), bar = el('i');
    bar.style.height = totals[i] ? Math.max(3, totals[i] / top * 84) + 'px' : '0';
    b.append(el('small', totals[i] ? shortMoney(totals[i]) : '–'), bar, el('span', monthTitle(m, 'short').split(' ')[0]));
    b.setAttribute('aria-label', monthTitle(m) + ', ' + (totals[i] ? money(totals[i]) + ' spent' : 'nothing spent'));
    b.setAttribute('aria-pressed', m === month);
    b.onclick = () => stayPut($('compareBars'), () => pickMonth(m));
    return b;
  }));
  if (place >= 0 && months[place]) $('compareBars').children[place].focus({preventScroll: true});

  const c = comparison();
  $('compareText').textContent = c.text;
  $('compareCats').replaceChildren(...c.changes.slice(0, 4).map(([cat, a, b, by]) => {
    const row = el('button', '', 'item'), info = el('div');
    info.append(cat, el('small', money(a) + ' → ' + money(b)));
    row.append(dot(cat), info, el('strong', signed(by)));
    row.onclick = () => showOnly(cat);
    return row;
  }));
}
// How many months to show. A choice appears only once there is enough history for it to matter.
const SPAN_KEY = KEY + '-months', SPANS = [3, 6];
function drawSpans(span, first, end) {
  const useful = SPANS.filter((n, i) => !i || n === span || shiftMonth(end, -SPANS[i - 1]) >= first);
  const box = $('compareSpan'), place = [...box.children].indexOf(document.activeElement);
  box.hidden = useful.length < 2;
  box.replaceChildren(...useful.map(n => {
    const b = el('button', n + ' months');
    b.setAttribute('aria-pressed', n === span);
    b.onclick = () => { store.set(SPAN_KEY, n); renderCompare(); };
    return b;
  }));
  if (place >= 0 && box.children[place]) box.children[place].focus({preventScroll: true});
}
const signed = n => (n < 0 ? '−' : '+') + money(Math.abs(n));

// The month being viewed against the one before. A month still going is compared with the same
// number of days, or it would always look cheap.
function comparison() {
  const month = $('month').value, before = shiftMonth(month, -1);
  const day = Number(today.slice(8)), length = s => { const [y, m] = s.split('-').map(Number); return new Date(y, m, 0).getDate(); };
  const partway = month === today.slice(0, 7) && day < length(month), whole = !partway || day >= length(before);
  const name = monthTitle(before).split(' ')[0];
  if (!spending(before).n) return {changes: [], text: 'Nothing from ' + name + ' to compare with.'};
  if (partway && day < COMPARE_FROM) return {changes: [], text: 'Too early to compare with ' + name + '. Check back on the ' + COMPARE_FROM + 'th.'};
  const then = spending(before, whole ? 31 : day), now = spending(month, partway ? day : 31);
  const diff = difference(now.total, then.total), since = whole ? name : 'at this point in ' + name;
  const text = diff ? money(Math.abs(diff)) + (diff > 0 ? ' more' : ' less') + ' than ' + since : 'Same as ' + since;
  const changes = catNames().map(cat => [cat, difference(then.cats[cat] || 0, 0), difference(now.cats[cat] || 0, 0)])
    .map(([cat, a, b]) => [cat, a, b, difference(b, a)]).filter(x => x[3]).sort((a, b) => Math.abs(b[3]) - Math.abs(a[3]));
  return {text, changes};
}
// Keeps something in the same place on screen when what is above it changes height.
function stayPut(box, change) {
  const top = box.getBoundingClientRect().top;
  change();
  document.querySelector('main').scrollTop += box.getBoundingClientRect().top - top;
}
