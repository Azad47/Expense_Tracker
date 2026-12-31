// The city on the home screen. Each category is a building, and its height is what was spent.
// Uses three.js, or flat buildings if 3D is off or unavailable.
let selected = null;   // category picked in the city
let city = null;       // the 3D scene, once loaded
let flat = store.get(KEY + '-city') === 'flat';
let now = null;        // the numbers being shown

function countCity() {
  const cats = Object.create(null), thisMonth = $('month').value === iso(new Date()).slice(0, 7);
  const unpaid = thisMonth ? unpaidBills() : {};
  for (const c in CATS) cats[c] = {spent: 0, n: 0, due: unpaid[c] || 0};
  monthItems().forEach(x => { cats[groupOf(x)].spent += x.amount; cats[groupOf(x)].n++; });
  const all = Object.values(cats), sum = k => Math.round(all.reduce((s, c) => s + c[k], 0) * 100) / 100;
  // Same scale for every building, so heights compare fairly. A typical month grows into its budget.
  const scale = Math.max(data.budget * 0.3 || 8000, ...all.map(c => c.spent));
  return {cats, scale, total: sum('spent'), due: sum('due'), over: data.budget > 0 && sum('spent') > data.budget};
}
function renderCity() {
  now = countCity();
  const left = data.budget - now.total, after = left - now.due;
  $('cityLeft').textContent = !data.budget ? money(now.total) + ' spent' : left >= 0 ? money(left) + ' left' : money(-left) + ' over';
  if (!data.budget) $('citySub').replaceChildren(now.due ? money(now.due) + ' still due · ' : '', budgetLink());
  else $('citySub').textContent = (now.due ? (after >= 0 ? money(after) + ' after dues · ' : money(-after) + ' short after dues · ') : '')
      + money(now.total) + ' of ' + money(data.budget) + ' spent';
  $('canvas').setAttribute('aria-label', '3D city of spending. The same amounts are on the buttons below.');

  const press = (b, c) => { b.setAttribute('aria-pressed', c === selected); b.onclick = () => selectCat(c === selected ? null : c); };
  $('chips').classList.toggle('many', data.cats.length > 5);
  $('chips').replaceChildren(...catNames().map(c => {
    const b = el('button');
    b.append(dot(c), el('span', c), el('b', money(now.cats[c].spent)));
    press(b, c);
    return b;
  }));
  $('flat').replaceChildren(...(flat ? catNames() : []).map(c => {
    const b = el('button', '', ''), tower = el('span');
    tower.style.height = now.cats[c].spent / now.scale * 100 + '%';
    tower.style.backgroundColor = CATS[c];
    b.setAttribute('aria-label', c + ' ' + money(now.cats[c].spent));
    b.append(tower);
    press(b, c);
    return b;
  }));

  const pick = selected && now.cats[selected];
  $('seeList').hidden = !pick || !pick.n;
  if (pick) $('infoText').replaceChildren(el('strong', selected + ' · ' + money(pick.spent)), el('br'),
    [pick.n ? (pick.spent / now.total < 0.01 ? 'Under 1' : Math.round(pick.spent / now.total * 100)) + '% of spending · ' + plural(pick.n, 'expense') : 'Empty plot. Nothing spent here.',
      pick.due ? money(pick.due) + ' still to pay' : ''].filter(Boolean).join(' · '));
  else $('infoText').textContent = !now.total ? 'Tap + to put up your first building.'
    : now.over ? 'Over budget. Smog has settled on the city.' : '';
  if (flat) $('tag').hidden = true;
  else if (city) city.update();
}
function selectCat(c) {
  selected = c;
  const x = $('chips').scrollLeft;
  // Drawing replaces the buttons, so put keyboard focus back where it was.
  const row = [$('chips'), $('flat')].find(e => e.contains(document.activeElement));
  const place = row && [...row.children].indexOf(document.activeElement);
  renderCity();
  if (c && city && !flat) city.hop(c);
  if (row) row.children[place].focus({preventScroll: true});
  $('chips').scrollLeft = x;
  const chip = $('chips').children[catNames().indexOf(c)];
  if (chip) $('chips').scrollTo({left: chip.offsetLeft - $('chips').offsetLeft - 150});
}
$('seeList').onclick = () => { show('expenses'); showOnly(selected); };

// Loads 3D the first time the city is opened, after the numbers are already on screen.
let loading = false;
function startCity() {
  drawMode();
  if (flat || city || loading) return;
  if (window.THREE) return makeCity();
  loading = true;
  const script = el('script');
  script.src = 'js/vendor/three.min.js';
  script.onload = () => { loading = false; makeCity(); };
  script.onerror = () => { loading = false; goFlat(); };
  document.body.append(script);
}
function makeCity() {
  if (flat || city) return;
  $('canvas').hidden = false;
  try { city = buildCity(); } catch (e) { console.warn('3D is unavailable.', e); goFlat(); }
  drawMode();
}
// Phones may take the graphics memory back while the app is in the background. The old scene is
// then useless, so a new one is built on a new canvas once the app is on screen again.
let losses = [];
function cityLost() {
  if (!city) return;
  city.stop();
  $('tag').hidden = true;
  city = null;
  drawMode();
  const time = Date.now();
  losses = losses.filter(t => time - t < 60000).concat(time);
  const again = () => {
    if (document.hidden) return document.addEventListener('visibilitychange', again, {once: true});
    setTimeout(() => {
      if (city) return;
      if (losses.length > 3) return goFlat(); // keeps failing on this phone
      $('canvas').replaceWith($('canvas').cloneNode());
      if (!$('viewCity').hidden) makeCity(); // otherwise it is built when the city is opened
    }, 300);
  };
  again();
}
function goFlat() { flat = true; renderCity(); drawMode(); }
function drawMode() {
  $('simple').checked = flat;
  $('flat').hidden = !flat;
  $('canvas').hidden = flat || !city;
  $('building').hidden = flat || !!city;
}
$('simple').onchange = () => {
  flat = $('simple').checked;
  store.set(KEY + '-city', flat ? 'flat' : '3d');
  renderCity();
  drawMode();
};

function buildCity() {
  const T = THREE, canvas = $('canvas'), stage = $('stage');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true});
  let ratio = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), world = new T.Group();
  let town = new T.Group(), side = 0; // side: plots along each edge
  scene.add(world);
  world.add(town);
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  cam.position.set(20, 19, 20);
  cam.lookAt(0, 2.6, 0);
  const sky = new T.HemisphereLight(0xffffff, 0x8090b0, 1), sun = new T.DirectionalLight(0xffffff, 1);
  sun.position.set(9, 16, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40});
  sun.shadow.normalBias = 0.04;
  scene.add(sky, sun);

  const mat = (color, extra) => new T.MeshLambertMaterial({color, ...extra});
  const put = (parent, geo, m, x, y, z) => {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    parent.add(o);
    return o;
  };
  const box = (...a) => new T.BoxGeometry(...a);
  const white = mat('#f7f4ea'), grey = mat('#8b95b3'), red = mat('#ee5b4b'), trunk = mat('#8a6246');
  const ground = mat('#46507a'), groundLow = mat('#323b62'), dash = mat('#c9d0e6'), park = mat('#5d7f74'), yellow = mat('#ffd34d');
  const leafDark = mat('#4fae74'), leafLight = mat('#6cc285');
  const lamp = mat('#fff0b8', {emissive: '#ffd978', emissiveIntensity: 1});

  const tree = (g, x, z, s) => {
    put(g, new T.CylinderGeometry(0.04, 0.05, 0.25, 6), trunk, x, 0.2, z);
    put(g, new T.IcosahedronGeometry(0.21 * s, 0), s > 1 ? leafDark : leafLight, x, 0.45, z);
  };

  // Window pattern: one tile is two floors with three windows each. Built from plain bytes, not a
  // drawn canvas: phones can wipe canvases in the background, which left buildings without windows.
  const pattern = new Uint8Array(128 * 64 * 4);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
    const i = Math.min(2, Math.floor(x / 42.7)), j = Math.floor(y / 32), inX = x - i * 42.7, inY = y - j * 32;
    const lit = inX >= 13 && inX < 30 && inY >= 8 && inY < 25 && (i * 2 + j) % 5 !== 3;
    pattern.set(lit ? [255, 255, 255, 255] : [0, 0, 0, 255], (y * 128 + x) * 4);
  }
  const tile = () => {
    const t = new T.DataTexture(pattern, 128, 64, T.RGBAFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    return t;
  };

  const roofs = {
    Food(g) { put(g, new T.CylinderGeometry(0.03, 0.03, 0.5, 6), white, 0, 0.25, 0); put(g, new T.ConeGeometry(0.5, 0.25, 8), red, 0, 0.55, 0); },
    Groceries(g) { [[-0.25, 0], [0.22, 0.2], [0.15, -0.28]].forEach(([x, z], i) => put(g, box(0.36, 0.24, 0.3), i ? trunk : mat('#d9a066'), x, 0.12, z)); },
    Travel(g) { const p = new T.Group(); put(p, box(0.95, 0.14, 0.15), white, 0, 0, 0); put(p, box(0.22, 0.05, 1.05), white, 0, 0, 0); put(p, box(0.13, 0.3, 0.05), red, -0.42, 0.13, 0);
      p.position.y = 0.55; p.rotation.set(0, 0.6, 0.18); g.add(p); put(g, new T.CylinderGeometry(0.03, 0.03, 0.5, 6), grey, 0, 0.25, 0); },
    Bills(g) { put(g, new T.CylinderGeometry(0.03, 0.06, 0.8, 6), grey, 0.4, 0.4, -0.4); put(g, new T.SphereGeometry(0.08, 8, 8), red, 0.4, 0.84, -0.4); },
    Rent(g) { const r = put(g, new T.ConeGeometry(1.12, 0.7, 4), mat('#6c50c9'), 0, 0.35, 0); r.rotation.y = Math.PI / 4; put(g, box(0.2, 0.5, 0.2), white, 0.42, 0.45, 0.1); },
    Shopping(g) { put(g, box(0.6, 0.55, 0.32), white, 0, 0.28, 0); put(g, new T.TorusGeometry(0.15, 0.03, 6, 14, Math.PI), red, 0, 0.55, 0.05); },
    Health(g) { put(g, box(0.18, 0.62, 0.16), red, 0, 0.36, 0); put(g, box(0.58, 0.18, 0.16), red, 0, 0.38, 0); },
    Fun(g) { const w = new T.Group(); w.position.y = 0.72; g.add(w); put(w, new T.TorusGeometry(0.55, 0.045, 6, 24), white, 0, 0, 0);
      for (let i = 0; i < 4; i++) put(w, box(1.1, 0.03, 0.03), white, 0, 0, 0).rotation.z = i * Math.PI / 4;
      for (let i = 0; i < 8; i++) put(w, box(0.15, 0.15, 0.15), i % 2 ? red : lamp, Math.cos(i * Math.PI / 4) * 0.55, Math.sin(i * Math.PI / 4) * 0.55, 0); w.rotation.y = Math.PI / 4; },
    Other(g) { const d = put(g, new T.SphereGeometry(0.5, 14, 8, 0, 7, 0, Math.PI / 2), white, 0, 0, 0); d.scale.y = 0.8; }
  };

  // Rooftops for categories people add themselves
  const plainRoofs = [
    g => { put(g, new T.CylinderGeometry(0.28, 0.28, 0.4, 12), trunk, 0.2, 0.32, -0.2); put(g, new T.ConeGeometry(0.33, 0.22, 12), grey, 0.2, 0.62, -0.2); },
    g => { put(g, box(1.2, 0.08, 1.2), leafLight, 0, 0.04, 0); tree(g, -0.3, 0.2, 1.1); tree(g, 0.3, -0.25, 0.9); },
    g => { put(g, new T.CylinderGeometry(0.02, 0.04, 0.9, 6), grey, 0, 0.45, 0); put(g, box(0.45, 0.26, 0.03), red, 0.24, 0.74, 0); },
    g => { for (const z of [-0.35, 0.05, 0.45]) put(g, box(1.1, 0.04, 0.28), mat('#3f5fae'), 0, 0.2, z).rotation.x = 0.45; }
  ];

  let hits = [], blocks = [];
  function layout() {
    const heights = Object.create(null);
    blocks.forEach(b => { heights[b.c] = b.h; });
    town.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    blocks.forEach(b => { b.tex.dispose(); b.wall.dispose(); b.top.dispose(); });
    world.remove(town);
    town = new T.Group();
    world.add(town);
    hits = [];
    blocks = [];
    coins = [];
    side = data.cats.length > 9 ? 4 : 3;
    const width = side * 3.2 + 0.8, at = i => (i - (side - 1) / 2) * 3.2;
    put(town, box(width, 0.5, width), ground, 0, -0.29, 0);
    put(town, box(width * 0.97, 0.5, width * 0.97), groundLow, 0, -0.8, 0);
    for (let i = 1; i < side; i++) for (let k = -width / 2 + 0.6; k <= width / 2 - 0.4; k += 0.92) {
      put(town, box(0.4, 0.02, 0.05), dash, k, -0.03, at(i) - 1.6);
      put(town, box(0.05, 0.02, 0.4), dash, at(i) - 1.6, -0.03, k);
    }
    // Plots fill from the back corner, with Rent first, so tall towers hide less.
    const slots = [];
    for (let i = 0; i < side * side; i++) slots.push([i % side, Math.floor(i / side)]);
    slots.sort((a, b) => a[0] + a[1] - b[0] - b[1] || a[1] - b[1]);
    const kind = c => c.roof || c.name, order = [...data.cats].sort((a, b) => (kind(b) === 'Rent') - (kind(a) === 'Rent'));
    slots.forEach(([x, z], i) => {
      const plot = new T.Group(), cat = order[i];
      plot.position.set(at(x), 0, at(z));
      town.add(plot);
      const pad = put(plot, box(2.5, 0.12, 2.5), cat ? mat('#7f9f86') : park, 0, 0.02, 0);
      tree(plot, -0.98, 0.98, 1.1); tree(plot, 0.98, 0.98, 0.85); tree(plot, 0.98, -0.98, 1.1);
      if (!cat) { // a park until a category moves in
        tree(plot, -0.7, -0.5, 1.4); tree(plot, 0.1, 0.2, 1.7); tree(plot, 0.4, -0.6, 0.9);
        return;
      }
      const c = cat.name, tex = tile();
      const wall = mat(cat.color, {emissive: '#ffe08a', emissiveMap: tex, emissiveIntensity: 0.9}), top = mat(cat.color);
      const body = put(plot, box(1.5, 1, 1.5), [wall, wall, top, top, wall, wall], 0, 0.5, 0);
      const roof = new T.Group();
      plot.add(roof);
      const own = Object.prototype.hasOwnProperty.call(roofs, kind(cat));
      (own ? roofs[kind(cat)] : plainRoofs[[...c].reduce((n, ch) => n + ch.codePointAt(0), 0) % plainRoofs.length])(roof);
      // Stands on the plot while a payment in this category is unpaid.
      const crane = new T.Group();
      plot.add(crane);
      put(crane, box(0.12, 4, 0.12), yellow, -1, 2, -0.95);
      put(crane, box(2.1, 0.1, 0.12), yellow, -0.35, 3.95, -0.95);
      put(crane, box(0.3, 0.25, 0.3), grey, -1.35, 3.9, -0.95);
      put(crane, box(0.02, 0.8, 0.02), grey, 0.45, 3.5, -0.95);
      put(crane, box(0.32, 0.22, 0.32), red, 0.45, 3.05, -0.95);
      body.userData.c = pad.userData.c = c;
      hits.push(body, pad);
      blocks.push({c, plot, body, roof, tex, wall, top, pad, crane, h: heights[c] || 0});
    });
    size();
  }

  // Hangs over the city when the month is over budget.
  const smog = new T.Group(), haze = new T.MeshLambertMaterial({color: '#6d5560', transparent: true, opacity: 0.5, depthWrite: false});
  [[-3, 6.6, 1, 1.3], [-1.7, 7, 0.4, 1.7], [0.2, 6.8, 1.6, 1.4], [2, 7.2, -0.6, 1.8], [3.6, 6.7, 0.2, 1.2], [0.8, 7.6, -2.4, 1.5]]
    .forEach(([x, y, z, s]) => { const m = new T.Mesh(new T.IcosahedronGeometry(1, 1), haze); m.position.set(x, y, z); m.scale.set(s * 1.3, s * 0.55, s); smog.add(m); });
  world.add(smog);

  // Same scale for every building, so heights can be compared fairly.
  const target = c => now.cats[c].spent / now.scale * 8;
  // Coins drop onto a building when an expense is added to it, and a picked building gives a small hop.
  const coinShape = new T.CylinderGeometry(0.2, 0.2, 0.07, 18), gold = mat('#ffcf4a', {emissive: '#c98a10', emissiveIntensity: 0.5});
  let coins = [];
  function hop(c) { const b = blocks.find(x => x.c === c); if (b && !still) { b.hop = performance.now(); wake(); } }
  function pay(c) {
    const b = blocks.find(x => x.c === c);
    if (!b || still) return;
    for (let i = 0; i < 6; i++) {
      const m = put(b.plot, coinShape, gold, (i % 3 - 1) * 0.4, 0, (i % 2 - 0.5) * 0.6);
      m.visible = false;
      coins.push({m, b, start: performance.now() + i * 90});
    }
    wake();
  }
  function moveCoins(time) {
    coins = coins.filter(({m, b, start}) => {
      const t = (time - start) / 650;
      if (t >= 1) { b.plot.remove(m); b.hop = time; return false; }
      m.visible = t > 0;
      m.position.y = b.h + 0.3 + 4 * (1 - t * t);
      m.rotation.set(t * 7, t * 3, 0);
      return true;
    });
    return coins.length > 0;
  }
  let turn = 0, turnTo = 0, queued = false, last = 0, slow = 0, reduced = false;
  function frame(time) {
    queued = false;
    if (stopped) return;
    // Slow phones: after a run of slow frames, give up shadows and extra sharpness.
    slow = last && time - last > 45 ? slow + 1 : 0;
    last = time;
    if (slow > 10 && !reduced) reduce();
    let moving = false;
    turn += (turnTo - turn) * (still ? 1 : 0.2);
    if (Math.abs(turnTo - turn) > 0.001) moving = true;
    world.rotation.y = turn;
    park.color.set(night ? '#4b6d5c' : '#86bf80');
    for (const b of blocks) {
      const goal = target(b.c);
      b.h += (goal - b.h) * (still ? 1 : 0.09);
      if (Math.abs(goal - b.h) > 0.004) moving = true; else b.h = goal;
      const on = b.h > 0.01;
      b.body.visible = b.roof.visible = on;
      const t = b.hop ? (time - b.hop) / 420 : 1, squash = t < 1 ? Math.sin(t * Math.PI * 2) * (1 - t) * 0.16 : 0;
      if (t < 1) moving = true; else b.hop = 0;
      b.body.scale.set(1 + squash, Math.max(b.h, 0.01), 1 + squash);
      b.roof.scale.setScalar(1 + squash);
      b.body.position.y = 0.08 + b.h / 2;
      b.roof.position.y = 0.08 + b.h;
      b.tex.repeat.set(1, Math.max(b.h / 1.0, 0.3));
      b.crane.visible = now.cats[b.c].due > 0;
      b.pad.material.color.set(b.c === selected ? '#ffc954' : night ? '#5d7f74' : '#94c793');
    }
    if (moveCoins(time)) moving = true;
    smog.visible = now.over;
    renderer.render(scene, cam);
    placeTag();
    if (moving) wake(); else last = 0;
  }
  function reduce() {
    reduced = true;
    renderer.shadowMap.enabled = sun.castShadow = false;
    scene.traverse(o => [].concat(o.material || []).forEach(m => { m.needsUpdate = true; }));
    ratio = 1;
    renderer.setPixelRatio(ratio);
    size();
  }
  function wake() { if (!queued && stage.clientWidth) { queued = true; requestAnimationFrame(frame); } }
  function placeTag() {
    const b = blocks.find(x => x.c === selected);
    $('tag').hidden = !b || flat;
    if (!b) return;
    $('tag').textContent = b.c + ' ' + money(now.cats[b.c].spent);
    const p = b.plot.localToWorld(new T.Vector3(0, b.h + 1.35, 0)).project(cam);
    const w = stage.clientWidth, half = $('tag').offsetWidth / 2 + 6;
    const x = Math.min(w - half, Math.max(half, (p.x + 1) / 2 * w)), y = Math.max(30, (1 - p.y) / 2 * stage.clientHeight);
    $('tag').style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
  }
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    // Fits both the city's width and its height at any turn.
    const half = Math.max(7.6 * side / 3, (8 + (side - 3) * 2) * w / h);
    cam.left = -half; cam.right = half; cam.top = half * h / w; cam.bottom = -half * h / w;
    cam.updateProjectionMatrix();
    wake();
  }
  const watch = new ResizeObserver(size);
  watch.observe(stage);
  let stopped = false;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cityLost(); });

  let down = null;
  canvas.onpointerdown = e => { down = {x: e.clientX, y: e.clientY, turn: turnTo, moved: false}; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => {
    if (!down) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) down.moved = true;
    if (down.moved) { turnTo = down.turn + (e.clientX - down.x) * 0.009; wake(); }
  };
  canvas.onpointercancel = () => { down = null; };
  canvas.onpointerup = e => {
    const tap = down && !down.moved;
    down = null;
    if (!tap) return;
    const r = canvas.getBoundingClientRect(), ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
    const hit = ray.intersectObjects(hits.filter(o => o.visible))[0];
    selectCat(hit && hit.object.userData.c !== selected ? hit.object.userData.c : null);
  };
  let night = true;
  function light() {
    night = !document.documentElement.classList.contains('day');
    sky.intensity = night ? 0.62 : 0.7;
    sky.color.set(night ? '#aebcff' : '#ffffff');
    sun.intensity = night ? 0.5 : 0.55;
    sun.color.set(now.over ? '#ff9d85' : night ? '#c3ccff' : '#fff3d6');
    blocks.forEach(b => { b.wall.emissive.set(night ? '#ffe08a' : '#ffffff'); b.wall.emissiveIntensity = night ? 0.9 : 0.35; });
    lamp.emissiveIntensity = night ? 1 : 0.2;
    wake();
  }
  layout();
  light();
  return {update: light, layout, hop, pay, stop() { stopped = true; watch.disconnect(); }};
}
