// Icons: simple line drawings on a 24 by 24 grid, drawn for this app.
const ICONS = {
  city: 'M4 21V11h5M9 21V4h6v17M15 11h5v10M2.5 21h19M12 8h.01M12 12h.01M12 16h.01',
  list: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  calendar: 'M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4M8 15h3',
  more: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20',
  arrow: 'M20 12H4.5M11 5.5L4.5 12l6.5 6.5',
  cross: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  back: 'M9 5h11.5v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  food: 'M6 3v5a2.5 2.5 0 0 0 5 0V3M8.5 3v18M17 21V3c-2.5 1.5-3.2 5-3.2 10H17',
  cart: 'M3 4h2.5l2.3 11h9.7L20 7.5H6.3M9 19.5h.01M16.5 19.5h.01',
  plane: 'M12 3c1 0 1.5 1 1.5 2.5V9l7 4.5v2l-7-2.2V18l2.3 1.8V21L12 20l-3.8 1v-1.2L10.5 18v-4.7l-7 2.2v-2l7-4.5V5.5C10.5 4 11 3 12 3z',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  home: 'M3.5 11.5L12 4l8.5 7.5M6 9.5V20h12V9.5M10 20v-6h4v6',
  bag: 'M5 8h14l1 13H4zM8.5 11V7a3.5 3.5 0 0 1 7 0v4',
  health: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  box: 'M4 8l8-4 8 4v8.5l-8 4-8-4zM4 8l8 4 8-4M12 12v8.5',
  tag: 'M4 4h8l8.5 8.5-8 8L4 12zM8 8h.01',
  coffee: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10.5h1.5a2.3 2.3 0 0 1 0 4.5H16M8.5 3v3M12.5 3v3',
  car: 'M4 17v-5l2.5-6h11l2.5 6v5zM4 12h16M7 17v2.5M17 17v2.5M7.5 14.5h.01M16.5 14.5h.01',
  phone: 'M7 3h10v18H7zM11 18h2',
  gift: 'M4 9h16v4H4zM5.5 13v8h13v-8M12 9v12M12 9C8.5 9 6.5 7.5 7 5.5S11 4 12 9c1-5 4.5-5.5 5-3.5S15.5 9 12 9',
  gym: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  book: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13',
  pet: 'M12 12c-3 0-5.5 3-5.5 5.5S9 21 12 20s5.5 0 5.5-2.5S15 12 12 12zM5 9.5v1M9.5 5.5V7M14.5 5.5V7M19 9.5v1',
  smile: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 14.5c2 2.3 5 2.3 7 0M9 9.5h.01M15 9.5h.01',
  money: 'M3 6h18v12H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.5 12h.01M17.5 12h.01',
  shirt: 'M8.5 4L3 7.5l2 4 2-1V20h10v-9.5l2 1 2-4L15.5 4c-1 2-6 2-7 0z',
  film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4'
};
// Offered when making a category, starting with the ones the built-in categories use.
const CAT_ICONS = ['food', 'cart', 'plane', 'bolt', 'home', 'bag', 'health', 'star', 'box', 'tag', 'coffee',
  'car', 'phone', 'gift', 'gym', 'book', 'pet', 'smile', 'money', 'shirt', 'film'];
const BUILT_IN_ICONS = {Food: 'food', Groceries: 'cart', Travel: 'plane', Bills: 'bolt', Rent: 'home',
  Shopping: 'bag', Health: 'health', Fun: 'star', Other: 'box'};

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}
// A button that shows only an icon; label is what screen readers say.
function iconButton(name, label, cls) {
  const b = el('button', '', cls);
  b.type = 'button';
  b.append(icon(name));
  b.setAttribute('aria-label', label);
  b.title = label;
  return b;
}
function iconOf(cat) {
  const own = n => Object.prototype.hasOwnProperty.call(BUILT_IN_ICONS, n);
  if (CAT_ICONS.includes(cat.icon)) return cat.icon;
  return own(cat.roof) ? BUILT_IN_ICONS[cat.roof] : own(cat.name) ? BUILT_IN_ICONS[cat.name] : 'tag';
}
// The colored badge shown beside a category's name.
function dot(name) {
  const cat = data.cats.find(c => c.name === name) || data.cats[data.cats.length - 1];
  const e = el('span', '', 'dot');
  e.style.background = cat.color;
  e.append(icon(iconOf(cat)));
  return e;
}
document.querySelectorAll('[data-icon]').forEach(e => e.prepend(icon(e.dataset.icon)));
