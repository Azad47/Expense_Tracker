// Installing: Android and computers offer a button, iPhones only have the Share menu.
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  $('install').hidden = $('installGo').hidden = false;
});
$('installGo').onclick = async () => {
  if (!installPrompt) return;
  const prompt = installPrompt;
  installPrompt = null; // each one works only once
  $('install').hidden = true;
  await prompt.prompt();
};
window.addEventListener('appinstalled', () => { $('install').hidden = true; });
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const inSafari = apple && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
if (inSafari) {
  $('installText').textContent = 'In Safari, tap Share, then Add to Home Screen. '
    + 'The installed app may start empty, so save a backup below first and restore it there.';
  $('install').hidden = false;
}
if ('serviceWorker' in navigator && location.protocol !== 'file:')
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline use is unavailable.', e));
