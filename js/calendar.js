// Month and date pickers. The chosen values live in hidden inputs, so the rest of the code
// reads them like ordinary fields. Months are 'YYYY-MM' and dates 'YYYY-MM-DD'.
const monthTitle = (s, month = 'long') => { const [y, m] = s.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {month, year: 'numeric'}); };
const shiftMonth = (s, by) => { const [y, m] = s.split('-').map(Number); return iso(new Date(y, m - 1 + by, 1)).slice(0, 7); };
const shiftDay = (s, by) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + by)); };
const shortMoney = n => n >= 1e7 ? '₹' + +(n / 1e7).toFixed(1) + 'Cr' : n >= 1e5 ? '₹' + +(n / 1e5).toFixed(1) + 'L'
  : n >= 1e3 ? '₹' + +(n / 1e3).toFixed(1) + 'k' : '₹' + Math.round(n);

// Months: a year at a glance, each tile filled by how much was spent.
let shownYear = 0;
function drawMonthName() { $('monthName').textContent = monthTitle($('month').value); }
function drawYear() {
  const sums = Array(12).fill(0), now = iso(new Date()).slice(0, 7);
  data.items.forEach(x => { const [y, m] = x.date.split('-').map(Number); if (y === shownYear) sums[m - 1] += x.amount; });
  const most = Math.max(...sums, 1);
  $('yearName').textContent = shownYear;
  $('yearGrid').replaceChildren(...sums.map((sum, i) => {
    const month = iso(new Date(shownYear, i, 1)).slice(0, 7), b = el('button'), fill = el('i');
    fill.style.height = sum / most * 100 + '%';
    b.append(fill, el('span', monthTitle(month, 'short').split(' ')[0]), el('small', sum ? shortMoney(sum) : '–'));
    b.setAttribute('aria-label', monthTitle(month) + ', ' + (sum ? money(Math.round(sum)) + ' spent' : 'nothing spent'));
    b.setAttribute('aria-pressed', month === $('month').value);
    if (month === now) b.classList.add('now');
    b.onclick = () => pickMonth(month);
    return b;
  }));
}
function pickMonth(month) {
  $('month').value = month;
  fullList = search.all = false; // picking a month also narrows a search to it
  $('monthBox').close();
  render();
}
$('monthName').onclick = () => {
  shownYear = Number($('month').value.split('-')[0]);
  drawYear();
  $('monthBox').showModal();
};
$('prevYear').onclick = () => { shownYear--; drawYear(); };
$('nextYear').onclick = () => { shownYear++; drawYear(); };
$('thisMonth').onclick = () => pickMonth(iso(new Date()).slice(0, 7));
$('monthClose').onclick = () => $('monthBox').close();

// Dates: each date field is a button that opens the calendar.
const DATE_FIELDS = ['date', 'billDate', 'paidDate'];
let dateField = null, shownMonth = '';
function drawDates() {
  const now = iso(new Date());
  DATE_FIELDS.forEach(id => {
    const v = $(id).value;
    $(id + 'Button').classList.toggle('unset', !v);
    $(id + 'Button').textContent = !v ? (id === 'date' ? 'Day in ' + monthTitle(addMonth, 'short').split(' ')[0] + '?' : 'Pick a date') : v === now ? 'Today' : v === shiftDay(now, -1) ? 'Yesterday' : niceDate(v);
  });
}
function drawDays(focus) {
  const now = iso(new Date()), max = $(dateField).max, chosen = $(dateField).value;
  const [y, m] = shownMonth.split('-').map(Number), count = new Date(y, m, 0).getDate();
  const spent = new Set(data.items.map(x => x.date));
  $('dayTitle').textContent = monthTitle(shownMonth);
  // Weeks start on Monday.
  const blanks = Array.from({length: (new Date(y, m - 1, 1).getDay() + 6) % 7}, () => el('span'));
  $('dayGrid').replaceChildren(...blanks, ...Array.from({length: count}, (_, i) => {
    const day = shownMonth + '-' + String(i + 1).padStart(2, '0'), b = el('button', String(i + 1));
    b.dataset.day = day;
    b.setAttribute('aria-label', niceDate(day) + (spent.has(day) ? ', has expenses' : ''));
    b.setAttribute('aria-pressed', day === chosen);
    b.disabled = !!max && day > max;
    if (day === now) b.classList.add('now');
    if (spent.has(day)) b.classList.add('spent');
    b.onclick = () => pickDay(day);
    return b;
  }));
  $('nextDays').disabled = !!max && shiftMonth(shownMonth, 1) > max.slice(0, 7);
  if (focus) { const b = $('dayGrid').querySelector(`[data-day="${focus}"]`); if (b) b.focus(); }
}
function pickDay(day) {
  $(dateField).value = day;
  drawDates();
  $('dayBox').close();
  if (dateField === 'date') showForm();
}
DATE_FIELDS.forEach(id => {
  $(id + 'Button').onclick = () => {
    dateField = id;
    shownMonth = $(id).value.slice(0, -3) || (id === 'date' ? addMonth : iso(new Date()).slice(0, -3));
    const now = iso(new Date());
    // Upcoming payments look ahead; everything else has usually just happened.
    const quick = id === 'billDate' ? [['Today', now], ['Tomorrow', shiftDay(now, 1)], ['1st of next month', shiftMonth(now, 1) + '-01']]
      : [['Today', now], ['Yesterday', shiftDay(now, -1)], ['2 days ago', shiftDay(now, -2)]];
    $('dayQuick').replaceChildren(...quick.map(([name, day]) => {
      const b = el('button', name, 'pill');
      b.onclick = () => pickDay(day);
      return b;
    }));
    drawDays();
    $('dayBox').showModal();
    drawDays($(id).value);
  };
});
$('prevDays').onclick = () => { shownMonth = shiftMonth(shownMonth, -1); drawDays(); };
$('nextDays').onclick = () => { shownMonth = shiftMonth(shownMonth, 1); drawDays(); };
$('dayClose').onclick = () => $('dayBox').close();
$('dayGrid').onkeydown = e => {
  const by = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7}[e.key], from = e.target.dataset.day;
  if (!by || !from) return;
  e.preventDefault();
  const to = shiftDay(from, by), max = $(dateField).max;
  if (max && to > max) return;
  shownMonth = to.slice(0, -3);
  drawDays(to);
};
