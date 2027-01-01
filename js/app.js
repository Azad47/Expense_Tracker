// Draws the page and keeps it up to date. Loaded last.
function render() {
  applyCats();
  drawMonthName();
  renderBills();
  renderBackup();
  renderExpenses();
  renderCompare();
  renderSearch();
  renderCity();
  drawTheme(); // the sky changes when the month goes over budget
}

// Screens. The address keeps the current one, so the phone's back button works.
const SCREENS = {city: 'viewCity', expenses: 'viewExpenses', bills: 'viewBills', more: 'viewMore'};
function show(name) {
  if (!(name in SCREENS)) name = 'city';
  if (location.hash.slice(1) !== name) location.hash = name;
  const moved = $(SCREENS[name]).hidden;
  for (const s in SCREENS) $(SCREENS[s]).hidden = s !== name;
  $('months').hidden = name === 'bills' || name === 'more';
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.documentElement.dataset.screen = name;
  if (name !== 'expenses' && search.on) { closeSearch(); renderSearch(); }
  if (moved) document.querySelector('main').scrollTop = 0;
  if (name === 'city') startCity();
}
// The Expenses tab always opens on every category, latest first.
document.querySelector('nav a[href="#expenses"]').addEventListener('click', () => { fullList = false; showOnly(null); });
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

function drawTheme() {
  const day = document.documentElement.classList.contains('day');
  $('theme').textContent = day ? 'Night' : 'Day';
  // The phone's status bar matches the top of the sky.
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--sky').trim();
}
$('theme').onclick = () => {
  store.set(KEY + '-theme', document.documentElement.classList.toggle('day') ? 'day' : 'night');
  drawTheme();
  renderCity();
};

// Keeps dates right when the page stays open past midnight. Dates the user picked are left alone.
function refreshDay() {
  const old = today;
  today = iso(new Date());
  if (today === old) return;
  if (draft) { if (draft.date === old) draft.date = today; }
  else if ($('date').value === old) $('date').value = today;
  if (!editingBill && $('billDate').value === old) $('billDate').value = today;
  if ($('month').value === old.slice(0, 7)) $('month').value = today.slice(0, 7);
  drawDates();
  render();
}
setInterval(refreshDay, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sync(); refreshDay(); } });
window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
window.addEventListener('storage', sync);

keepSafe();
drawDates();
render();
if (location.hash.slice(1) in SCREENS) show(location.hash.slice(1));
else { history.replaceState(null, '', '#city'); show('city'); }
startGuide();
