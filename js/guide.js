// The short guide new people see once. More > Help shows it again.
const GUIDE_KEY = KEY + '-guide';
const GUIDE = [
  ['Your spending shapes your city', 'Every category has a building. Watch your city grow as your spending changes.'],
  ['Know where your money goes', 'Track expenses, manage your budget, and make better sense of your spending.'],
  ['Your expenses stay on this device', 'Nothing is uploaded. Nobody can recover your data for you, so save a backup regularly.']
];
// On iPhones the installed app does not share its expenses with Safari.
const GUIDE_APPLE = ' On an iPhone or iPad, first tap Share, then Add to Home Screen: the installed app keeps its own expenses.';
let guideStep = 0;

function guideArt() {
  if (guideStep === 0) return Object.keys(CATS).slice(0, 5).map((c, i) => {
    const b = el('i', '', 'block');
    b.style.height = [58, 34, 92, 72, 44][i] + '%';
    b.style.backgroundColor = CATS[c];
    b.style.animationDelay = i * 0.07 + 's';
    return b;
  });
  if (guideStep === 1) {
    const box = el('div', '', 'share');
    Object.keys(CATS).slice(0, 4).forEach((c, i) => {
      const row = el('div'), bar = el('i');
      bar.style.width = [78, 56, 38, 22][i] + '%';
      bar.style.backgroundColor = CATS[c];
      bar.style.animationDelay = i * 0.07 + 's';
      row.append(dot(c), bar);
      box.append(row);
    });
    return [box];
  }
  const badge = el('span', '', 'badge');
  badge.append(icon('phone'));
  return [badge];
}
function drawGuide() {
  const last = guideStep === GUIDE.length - 1, empty = !data.items.length;
  $('guideTitle').textContent = GUIDE[guideStep][0];
  $('guideText').textContent = GUIDE[guideStep][1] + (last && empty && inSafari ? GUIDE_APPLE : '');
  $('guideArt').replaceChildren(...guideArt());
  $('guideCount').textContent = (guideStep + 1) + ' of ' + GUIDE.length;
  $('guideNext').textContent = !last ? 'Next' : empty ? 'Add my first expense' : 'Done';
  $('guideSkip').textContent = !last ? 'Skip' : 'I have a backup to restore';
  $('guideSkip').hidden = last && !empty;
}
function openGuide() {
  guideStep = 0;
  drawGuide();
  $('guide').showModal();
}
// Remembered on closing, so someone who leaves halfway sees it again. Saved right away, because
// the close event comes a moment later and the app may be gone by then.
function closeGuide() {
  store.set(GUIDE_KEY, 'seen');
  $('guide').close();
}
$('guideNext').onclick = () => {
  if (guideStep < GUIDE.length - 1) { guideStep++; return drawGuide(); }
  closeGuide();
  if (data.items.length) return;
  show('city');
  addExpense();
};
$('guideSkip').onclick = () => {
  const restore = guideStep === GUIDE.length - 1;
  closeGuide();
  if (!restore) return;
  openBackup();
  $('restorePick').click();
};
// The back button and tapping outside close it too.
$('guide').addEventListener('close', () => store.set(GUIDE_KEY, 'seen'));
$('guideAgain').onclick = openGuide;

// Only for people starting out. Anyone with saved data already knows the app.
function startGuide() {
  if (store.get(GUIDE_KEY) || store.get(DAMAGED_KEY) || data.items.length || data.bills.length || data.budget) return;
  openGuide();
}
