// Daily reminder. A website cannot wake the phone on its own, so the phone's reminder or
// calendar app does it.
const REMIND_KEY = KEY + '-reminder';
for (let half = 0; half < 48; half++) {
  const h = Math.floor(half / 2), min = half % 2 ? '30' : '00';
  const o = el('option', (h % 12 || 12) + ':' + min + (h < 12 ? ' am' : ' pm'));
  o.value = String(h).padStart(2, '0') + ':' + min;
  $('remindTime').append(o);
}
$('remindTime').value = store.get(REMIND_KEY) || '21:00';
if (!$('remindTime').value) $('remindTime').value = '21:00';

function reminder() {
  const [h, min] = $('remindTime').value.split(':').map(Number), now = new Date();
  // Starts today, or tomorrow if that time has passed.
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min);
  if (start <= now) start.setDate(start.getDate() + 1);
  const stamp = d => iso(d).replace(/-/g, '') + 'T' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '00';
  return {title: 'Log today\'s expenses', link: location.href.split(/[?#]/)[0],
    start: stamp(start), end: stamp(new Date(start.getTime() + 5 * 60000))};
}
function googleLink() {
  const r = reminder();
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({action: 'TEMPLATE', text: r.title,
    details: 'Open Costopolis: ' + r.link, dates: r.start + '/' + r.end, recur: 'RRULE:FREQ=DAILY',
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone, trp: 'false'});
}
function calendarFile() {
  const r = reminder();
  // Times have no zone, so the reminder keeps to local time when travelling.
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Costopolis//Reminder//EN', 'BEGIN:VEVENT',
    'UID:costopolis-daily-reminder', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
    'DTSTART:' + r.start, 'DTEND:' + r.end, 'RRULE:FREQ=DAILY', 'SUMMARY:' + r.title,
    'DESCRIPTION:Open Costopolis: ' + r.link, 'URL:' + r.link, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + r.title, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  // Calendar files allow at most 75 characters a line; longer ones continue after a space.
  const text = lines.map(l => l.match(/.{1,74}/gu).join('\r\n ')).join('\r\n') + '\r\n';
  return new File([text], 'costopolis-reminder.ics', {type: 'text/calendar'});
}
$('remindTime').onchange = () => store.set(REMIND_KEY, $('remindTime').value);
$('remindGoogle').onclick = () => { $('remindGoogle').href = googleLink(); }; // fresh date each time
$('remindFile').onclick = () => download(calendarFile());
// Sharing reaches reminder apps such as Samsung Reminder. It needs a phone and a secure address.
$('remindShare').hidden = !navigator.share;
$('remindSend').onclick = async () => {
  const r = reminder();
  try { await navigator.share({title: r.title, text: r.title, url: r.link}); }
  catch (e) { if (e.name !== 'AbortError') alert('Could not open the share menu. Use one of the calendar buttons instead.'); }
};
