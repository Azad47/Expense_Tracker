// Draws the page and keeps it up to date. Loaded last.
function render() {
  renderBills();
  renderBackup();
  renderExpenses();
}

// Keeps dates right when the page stays open past midnight. Dates the user picked are left alone.
function refreshDay() {
  const old = today;
  today = iso(new Date());
  if (today === old) return;
  if (draft) { if (draft.date === old) draft.date = today; }
  else if ($('date').value === old) $('date').value = today;
  if (!editingBill && $('billDate').value === old) $('billDate').value = today;
  if ($('month').value === old.slice(0, 7)) $('month').value = today.slice(0, 7);
  render();
}
setInterval(refreshDay, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sync(); refreshDay(); } });
window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
window.addEventListener('storage', sync);

render();
