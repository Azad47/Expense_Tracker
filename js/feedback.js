// Short messages, undo, closing sheets by tapping outside, and asking the browser to keep our data.
let toastTimer = 0;
function toast(text, undo) {
  const b = el('button', 'Undo');
  b.onclick = () => { hideToast(); undo(); };
  $('toast').replaceChildren(el('span', text), ...(undo ? [b] : []));
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, undo ? 6000 : 2200);
}
function hideToast() { $('toast').classList.remove('on'); }

// Makes a change that can be taken back for a few seconds.
function withUndo(text, change) {
  const before = JSON.stringify(data);
  change();
  if (!save()) return;
  const after = lastRaw;
  toast(text, () => {
    if (lastRaw !== after || store.get(KEY) !== after) return toast('Too late to undo: something else has changed');
    if (editingBill) resetBillForm();
    data = parse(before).data;
    if (save()) toast('Brought back');
  });
}

// Tapping the dark area closes a sheet. A half-typed new expense is still there next time.
document.querySelectorAll('dialog').forEach(d => {
  d.addEventListener('click', e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });
});

// Without this, a phone low on space may clear a site's data. Firefox asks the person, so it is left out.
let keptSafe = false;
async function keepSafe() {
  if (keptSafe || !data.items.length || !navigator.storage || !navigator.storage.persist || /Firefox/.test(navigator.userAgent)) return;
  keptSafe = true;
  try { await navigator.storage.persist(); } catch (e) {}
}
