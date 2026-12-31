// Categories: adding, renaming, recolouring and deleting them.
const catNames = () => data.cats.map(c => c.name);
const groupOf = x => x.cat in CATS ? x.cat : 'Other';

// Rebuilds everything that lists the categories, if they changed.
let shownCats = '';
function applyCats() {
  const text = JSON.stringify(data.cats);
  if (text === shownCats) return;
  shownCats = text;
  CATS = Object.create(null); // no built-in keys, so any name is safe
  data.cats.forEach(c => { CATS[c.name] = c.color; });
  if (!(selected in CATS)) selected = null;
  if (!(onlyCat in CATS)) onlyCat = null;

  ['cat', 'billCat'].forEach(id => {
    const old = $(id).value;
    $(id).replaceChildren(...catNames().map(n => el('option', n)));
    $(id).value = id === 'cat' || old ? old : billDefault();
  });
  const extra = el('button', '+ New');
  extra.type = 'button';
  extra.onclick = () => openCat(null, name => { $('cat').value = name; showForm(); });
  $('pick').replaceChildren(...catNames().map(n => {
    const b = el('button');
    b.type = 'button';
    b.append(dot(n), n);
    b.onclick = () => { $('cat').value = n; showForm(); };
    return b;
  }), extra);
  $('catList').replaceChildren(...data.cats.map(c => {
    const row = el('div', '', 'row item'), name = el('span');
    name.append(dot(c.name), c.name);
    row.append(name);
    if (c.name === 'Other') row.append(el('span', 'Always here', 'soft'));
    else {
      const edit = iconButton('edit', 'Edit ' + c.name, 'edit');
      edit.onclick = () => openCat(c);
      row.append(edit);
    }
    return row;
  }));
  if (city) city.layout();
}
const billDefault = () => 'Bills' in CATS ? 'Bills' : 'Other';

let editingCat = null, afterCat = null, catColor = '', catIcon = '';
CAT_ICONS.forEach(name => {
  const b = iconButton(name, name + ' icon');
  b.onclick = () => { catIcon = name; drawCatForm(); };
  $('catIcons').append(b);
});
COLORS.forEach((color, i) => {
  const b = el('button');
  b.type = 'button';
  b.style.background = color;
  b.setAttribute('aria-label', 'Colour ' + (i + 1));
  b.onclick = () => { catColor = color; drawCatForm(); };
  $('catColors').append(b);
});
function drawCatForm(error) {
  [...$('catColors').children].forEach((b, i) => b.setAttribute('aria-pressed', COLORS[i] === catColor));
  [...$('catIcons').children].forEach((b, i) => {
    b.setAttribute('aria-pressed', CAT_ICONS[i] === catIcon);
    b.style.background = CAT_ICONS[i] === catIcon ? catColor : '';
  });
  $('catError').textContent = error || '';
}
function openCat(c, after) {
  if (!c && data.cats.length >= MAX_CATS) {
    alert('You have the most categories that fit in the city (' + MAX_CATS + '). Delete one first.');
    return;
  }
  editingCat = c;
  afterCat = after;
  catColor = c ? c.color : nextColor(data.cats);
  catIcon = c ? iconOf(c) : 'tag';
  $('catTitle').textContent = c ? 'Edit category' : 'New category';
  $('catName').value = c ? c.name : '';
  $('catDelete').hidden = !c;
  const spare = c ? [] : Object.keys(BUILT_IN).filter(n => !(n in CATS));
  $('catIdeas').hidden = !spare.length;
  $('catIdeas').replaceChildren(...spare.map(n => {
    const b = el('button', n, 'pill');
    b.type = 'button';
    b.onclick = () => { $('catName').value = n; catColor = BUILT_IN[n]; catIcon = BUILT_IN_ICONS[n]; drawCatForm(); };
    return b;
  }));
  drawCatForm();
  $('catBox').showModal();
}
$('catAdd').onclick = () => openCat(null);
$('catCancel').onclick = () => $('catBox').close();
$('catForm').onsubmit = e => {
  e.preventDefault();
  const name = $('catName').value.trim().replace(/\s+/g, ' ');
  // Another tab may have changed the list since this opened.
  const c = editingCat && data.cats.find(x => x.name === editingCat.name);
  if (editingCat && !c) { $('catBox').close(); return; }
  if (!name) return drawCatForm('Enter a name first');
  if (data.cats.some(x => x !== c && x.name.toLowerCase() === name.toLowerCase())) return drawCatForm('You already have that category');
  if (c) {
    if (name !== c.name) {
      if (c.name in BUILT_IN && !c.roof) c.roof = c.name; // keeps its rooftop
      moveCat(c.name, name);
      if (selected === c.name) selected = name;
      if (onlyCat === c.name) onlyCat = name;
      c.name = name;
    }
    Object.assign(c, {color: catColor, icon: catIcon});
  } else data.cats.splice(-1, 0, {name, color: catColor, icon: catIcon}); // before Other
  $('catBox').close();
  if (save()) toast(name + ' saved');
  if (afterCat) afterCat(name);
};
function moveCat(from, to) {
  [...data.items, ...data.bills].forEach(x => { if (x.cat === from) x.cat = to; });
}
$('catDelete').onclick = () => {
  const name = editingCat.name;
  const n = data.items.filter(x => x.cat === name).length, m = data.bills.filter(x => x.cat === name).length;
  const used = [n && plural(n, 'expense'), m && plural(m, 'regular payment')].filter(Boolean).join(' and ');
  if (!confirm('Delete ' + name + '?' + (used ? ' Its ' + used + ' will move to Other. This cannot be undone.' : ''))) return;
  moveCat(name, 'Other');
  data.cats = data.cats.filter(c => c.name !== name);
  $('catBox').close();
  save();
};
