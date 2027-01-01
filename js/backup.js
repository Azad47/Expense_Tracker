// Backup, restore and the notice about unreadable data.
const LATER_KEY = KEY + '-backup-later'; // when Later was tapped on the reminder
const LATER_FOR = 3 * 864e5;
function renderBackup() {
  const last = Number(store.get(BACKUP_KEY)) || 0;
  const days = Math.max(0, Math.round((new Date(iso(new Date())) - new Date(iso(new Date(last)))) / 864e5));
  const when = days === 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago';
  // Ids are creation times, so this counts expenses added since the last backup.
  const added = data.items.filter(x => x.id > last).length;
  $('backupInfo').textContent = !last ? 'No backup yet.'
    : 'Last backup: ' + when + (added ? ' · ' + plural(added, 'new expense') + ' since' : '');
  const since = Date.now() - (Number(store.get(LATER_KEY)) || 0), later = since >= 0 && since < LATER_FOR;
  $('nudge').hidden = later || !(last ? days >= 14 && added : added >= 5);
  $('nudgeText').textContent = last ? 'Your last backup was ' + when + '. ' + plural(added, 'expense') + ' added since then.'
    : 'You have ' + plural(added, 'expense') + ' and no backup yet.';
  $('damaged').hidden = !store.get(DAMAGED_KEY);
  $('restoreUndo').hidden = !store.get(UNDO_KEY);
}

function download(file) {
  const a = el('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
// Backups are scrambled so nobody can read them at a glance. This is not encryption: anyone with
// this code can undo it. Never change these two, or existing backups stop opening.
function mix(bytes) {
  let n = 20270102;
  return bytes.map(b => {
    n = (Math.imul(n, 1103515245) + 12345) >>> 0;
    return b ^ (n >>> 16 & 255);
  });
}
function scramble(text) {
  let s = '';
  mix(new TextEncoder().encode(text)).forEach(b => { s += String.fromCharCode(b); });
  return btoa(s);
}
function unscramble(text) {
  try { return JSON.parse(new TextDecoder().decode(mix(Uint8Array.from(atob(text), c => c.charCodeAt(0))))); } catch (e) { return null; }
}
// A .txt file, because phones often refuse to share .json files. Version 1 files were not scrambled.
function backupFile() {
  const text = JSON.stringify({about: 'Costopolis backup. To open it: More, then Restore a backup.', app: KEY, version: 2,
    scrambled: scramble(JSON.stringify({savedAt: Date.now(), data}))});
  return new File([text], 'expenses-backup-' + iso(new Date()) + '.txt', {type: 'text/plain'});
}
function backedUp(time) { store.set(BACKUP_KEY, time); renderBackup(); }
$('backupSave').onclick = () => {
  const time = Date.now();
  download(backupFile());
  backedUp(time);
  toast('Backup downloaded. Keep a copy off this device.');
};
$('backupSend').onclick = async () => {
  const time = Date.now();
  try { await navigator.share({files: [backupFile()]}); }
  catch (e) {
    if (e.name !== 'AbortError') alert('Could not open the share menu. Use Download backup instead.');
    if (e.name !== 'AbortError') openBackup();
    return;
  }
  backedUp(time);
  toast('Backup sent');
};
try { $('backupSend').hidden = !navigator.canShare({files: [backupFile()]}); } catch (e) {}
if (!$('backupSend').hidden) $('backupSave').className = 'second';
function openBackup() { show('more'); $('backup').scrollIntoView(); }
// The same as the main button in More: the share menu if there is one, otherwise a download.
$('nudgeGo').onclick = () => ($('backupSend').hidden ? $('backupSave') : $('backupSend')).click();
$('nudgeLater').onclick = () => {
  store.set(LATER_KEY, Date.now());
  renderBackup();
  toast('Reminder hidden for 3 days');
};

const summary = d => plural(d.items.length, 'expense') + ' and ' + plural(d.bills.length, 'regular payment');
let restoring = null;
$('restorePick').onclick = () => $('restoreFile').click();
$('restoreFile').onchange = async () => {
  const file = $('restoreFile').files[0];
  if (!file) return;
  let backup = null;
  try { if (file.size < 2e7) backup = JSON.parse(await file.text()); } catch (e) {}
  $('restoreFile').value = ''; // lets the same file be picked again
  if (!backup || backup.app !== KEY) { alert('This is not a Costopolis backup, or the file is damaged. Nothing was changed.'); return; }
  if (backup.version === 2) backup = {version: 1, ...unscramble(backup.scrambled)};
  if (backup.version !== 1) { alert('This backup was made by a newer version. Reload the page and try again. Nothing was changed.'); return; }
  const found = check(backup.data);
  if (!found || found.bad) { alert('This backup file is damaged. Nothing was changed.'); return; }
  const saved = new Date(backup.savedAt), known = !isNaN(saved);
  restoring = {data: found.data, time: known ? Math.min(saved.getTime(), Date.now()) : 0};
  $('restoreNew').textContent = 'In the backup' + (known ? ' from ' + iso(saved) : '') + ': ' + summary(found.data) + '.';
  $('restoreOld').textContent = 'Here now: ' + summary(data) + '.';
  $('restoreBox').showModal();
};
$('restoreCancel').onclick = () => $('restoreBox').close();
function replaceData(next) {
  const old = data;
  stopEditing();
  resetBillForm();
  data = next;
  if (!save()) { data = old; render(); return false; }
  $('budget').value = withCommas(data.budget || '');
  return true;
}
$('restoreGo').onclick = () => {
  $('restoreBox').close();
  const undo = JSON.stringify({data, time: Number(store.get(BACKUP_KEY)) || 0});
  if (!store.set(UNDO_KEY, undo)) {
    alert('Browser storage is blocked or full, so nothing was changed.');
    return;
  }
  if (!replaceData(restoring.data)) { store.remove(UNDO_KEY); render(); return; }
  backedUp(restoring.time);
  alert('Backup restored: ' + summary(data) + '.');
};
$('restoreUndo').onclick = () => {
  let old = null;
  try { old = JSON.parse(store.get(UNDO_KEY)); } catch (e) {}
  const found = old && check(old.data);
  if (!found) { alert('The earlier data could not be read. Nothing was changed.'); return; }
  if (!confirm('Go back to the data from before the restore (' + summary(found.data) + ')? Changes made since then will be lost.')) return;
  if (!replaceData(found.data)) return;
  store.remove(UNDO_KEY);
  backedUp(old.time);
};
$('damagedSave').onclick = () =>
  download(new File([store.get(DAMAGED_KEY)], 'expenses-unreadable.txt', {type: 'text/plain'}));
$('damagedClear').onclick = () => {
  if (!confirm('Delete the unreadable data for good? Download it first if you might need it.')) return;
  store.remove(DAMAGED_KEY);
  save();
};
