{
'use strict';

// ---------- constants ----------
const UK_LAT = 52.4;            // Warwickshire; used for "how high does it get from the UK"
const PAGE = 60;
const CATS = [
  ['M', 'Messier', /^M (\d+)$/], ['C', 'Caldwell', /^C (\d+)$/], ['NGC', 'NGC', /^NGC (\d+)$/],
  ['IC', 'IC', /^IC (\d+)$/], ['Sh2', 'Sharpless', /^Sh2-(\d+)$/], ['B', 'Barnard', /^B (\d+)$/],
  ['vdB', 'van den Bergh', /^vdB (\d+)$/], ['LDN', 'Lynds dark', /^LDN (\d+)$/], ['LBN', 'Lynds bright', /^LBN (\d+)$/],
  ['Cr', 'Collinder', /^Cr (\d+)$/], ['Mel', 'Melotte', /^Mel (\d+)$/], ['Arp', 'Arp', /^Arp (\d+)$/],
  ['HCG', 'Hickson', /^HCG (\d+)$/], ['RCW', 'RCW', /^RCW (\d+)$/], ['Tr', 'Trumpler', /^Tr (\d+)$/],
  ['St', 'Stock', /^St (\d+)$/], ['all', 'All catalogues', null],
];
const TYPES = {
  G: 'Galaxy', GI: 'Interacting galaxies', 'GC+': 'Galaxy cluster', GCl: 'Globular cluster', OCl: 'Open cluster',
  CN: 'Cluster with nebula', Ast: 'Star cloud or asterism', PN: 'Planetary nebula', DN: 'Dark nebula',
  RN: 'Reflection nebula', EN: 'Emission nebula', SNR: 'Supernova remnant', Star: 'Star', Other: 'Other',
};
const CONST = {And:'Andromeda',Ant:'Antlia',Aps:'Apus',Aqr:'Aquarius',Aql:'Aquila',Ara:'Ara',Ari:'Aries',Aur:'Auriga',Boo:'Boötes',Cae:'Caelum',Cam:'Camelopardalis',Cnc:'Cancer',CVn:'Canes Venatici',CMa:'Canis Major',CMi:'Canis Minor',Cap:'Capricornus',Car:'Carina',Cas:'Cassiopeia',Cen:'Centaurus',Cep:'Cepheus',Cet:'Cetus',Cha:'Chamaeleon',Cir:'Circinus',Col:'Columba',Com:'Coma Berenices',CrA:'Corona Australis',CrB:'Corona Borealis',Crv:'Corvus',Crt:'Crater',Cru:'Crux',Cyg:'Cygnus',Del:'Delphinus',Dor:'Dorado',Dra:'Draco',Equ:'Equuleus',Eri:'Eridanus',For:'Fornax',Gem:'Gemini',Gru:'Grus',Her:'Hercules',Hor:'Horologium',Hya:'Hydra',Hyi:'Hydrus',Ind:'Indus',Lac:'Lacerta',Leo:'Leo',LMi:'Leo Minor',Lep:'Lepus',Lib:'Libra',Lup:'Lupus',Lyn:'Lynx',Lyr:'Lyra',Men:'Mensa',Mic:'Microscopium',Mon:'Monoceros',Mus:'Musca',Nor:'Norma',Oct:'Octans',Oph:'Ophiuchus',Ori:'Orion',Pav:'Pavo',Peg:'Pegasus',Per:'Perseus',Phe:'Phoenix',Pic:'Pictor',Psc:'Pisces',PsA:'Piscis Austrinus',Pup:'Puppis',Pyx:'Pyxis',Ret:'Reticulum',Sge:'Sagitta',Sgr:'Sagittarius',Sco:'Scorpius',Scl:'Sculptor',Sct:'Scutum',Ser:'Serpens',Sex:'Sextans',Tau:'Taurus',Tel:'Telescopium',Tri:'Triangulum',TrA:'Triangulum Australe',Tuc:'Tucana',UMa:'Ursa Major',UMi:'Ursa Minor',Vel:'Vela',Vir:'Virgo',Vol:'Volans',Vul:'Vulpecula'};
// Common astro camera sensors: [label, width mm, height mm]
const SENSORS = [
  ['APS-C DSLR / mirrorless or IMX571 (23.5 × 15.6 mm)', 23.5, 15.6],
  ['Full frame (36 × 24 mm)', 36, 24],
  ['Four Thirds / IMX294 (19.1 × 13 mm)', 19.1, 13],
  ['IMX533 square (11.3 × 11.3 mm)', 11.3, 11.3],
  ['IMX585 / IMX485 (11.2 × 6.3 mm)', 11.2, 6.3],
  ['Smart scope size, Seestar S50 class (5.6 × 3.2 mm)', 5.6, 3.2],
];
const KIT = [
  [0, 135, 'a camera lens on a star tracker'],
  [135, 300, 'a camera lens or a small refractor such as a 50–60 mm'],
  [300, 600, 'a small refractor (70–80 mm) or a fast astrograph'],
  [600, 1100, 'a 100–130 mm refractor or a 150–200 mm Newtonian'],
  [1100, 2000, 'an 8 inch SCT or RC with a reducer, or a 200 mm+ Newtonian'],
  [2000, 1e9, 'an 8–11 inch SCT or RC at native focal length, with good seeing'],
];
const fovDeg = (mm, f) => 2 * Math.atan(mm / (2 * f)) * 180 / Math.PI;
const kitFor = f => KIT.find(([a, b]) => f >= a && f < b)[2];
const roundF = f => f < 100 ? Math.round(f / 5) * 5 : f < 1000 ? Math.round(f / 10) * 10 : Math.round(f / 50) * 50;
// Focal length that makes the object fill a share of the frame's long side, checking the short side too.
function focalFor(o, sensor, fill) {
  const [, w, h] = sensor, big = (o.s || 0) / 60, small = (o.s2 || o.s || 0) / 60;
  const fw = w * fill / (2 * Math.tan(big * Math.PI / 360));
  const fh = h * 0.9 / (2 * Math.tan(small * Math.PI / 360));
  return Math.min(fw, fh);
}
function focalHTML(o) {
  const si = Math.min(store.get('sensor', 0), SENSORS.length - 1), sensor = SENSORS[si];
  const opts = SENSORS.map((x, i) => `<option value="${i}" ${i === si ? 'selected' : ''}>${esc(x[0])}</option>`).join('');
  let body;
  if (!o.s) body = `<p>No size is listed for ${esc(o.id)}, so it's probably small: use the longest focal length you have.</p>`;
  else {
    const ideal = roundF(focalFor(o, sensor, 0.6)), lo = roundF(focalFor(o, sensor, 0.35)), hi = roundF(focalFor(o, sensor, 0.8));
    const fw = fovDeg(sensor[1], ideal), fh = fovDeg(sensor[2], ideal);
    const fmtF = d => d >= 1 ? d.toFixed(1) + '°' : Math.round(d * 60) + '′';
    if (ideal < 14) body = `<p><b>Too big for one frame</b> with most kit: ${esc(fmtSize(o))} across. Use a wide lens (14–35 mm) or plan a mosaic.</p>`;
    else if (ideal > 2800) body = `<p class="fl"><b>1,500–2,800 mm</b>: as long as you have.</p>
      <p>${esc(o.id)} is small (${esc(fmtSize(o))}). To fill the frame it would need about ${ideal.toLocaleString('en-GB')} mm, which UK seeing won't support. Use ${kitFor(2000)}, or the longest scope you own, and crop. At 2,000 mm the frame is ${fmtF(fovDeg(sensor[1], 2000))} × ${fmtF(fovDeg(sensor[2], 2000))}.</p>`;
    else body = `<p class="fl"><b>${ideal.toLocaleString('en-GB')} mm</b> is ideal, with a good range of ${lo.toLocaleString('en-GB')}–${hi.toLocaleString('en-GB')} mm.</p>
      <p>At ${ideal.toLocaleString('en-GB')} mm the frame is ${fmtF(fw)} × ${fmtF(fh)} and ${esc(o.id)} (${esc(fmtSize(o))}) fills about 60% of it, leaving room to crop. That suits ${kitFor(ideal)}.${ideal > 2000 ? ' Above about 2,000 mm, UK seeing often limits the detail you get.' : ''}</p>`;
  }
  return `<div class="focal"><h3>Recommended focal length</h3><label>Camera sensor <select id="fSensor">${opts}</select></label>${body}</div>`;
}
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const FIELDS = [
  ['title', 'Title', 'text', 'wide'], ['date', 'Date taken', 'date'], ['site', 'Where', 'text'],
  ['scope', 'Telescope or lens', 'text'], ['camera', 'Camera', 'text'], ['mount', 'Mount', 'text'],
  ['filters', 'Filters', 'text'], ['subs', 'Subs (e.g. 120 × 180s)', 'text'], ['total', 'Total integration (hours)', 'number'],
  ['gain', 'Gain / ISO', 'text'], ['bortle', 'Bortle / SQM', 'text'], ['processing', 'Processing (software)', 'text', 'wide'],
  ['notes', 'Notes', 'textarea', 'wide'],
];
const GEAR = ['site', 'scope', 'camera', 'mount', 'filters', 'gain', 'bortle', 'processing'];

// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = id => id.replace(/ /g, '');
const store = {
  get(k, d) { try { const v = localStorage.getItem('al:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('al:' + k, JSON.stringify(v)); } catch {} },
};
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const fmtDate = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'}); };
const fmtRA = deg => { const h = deg / 15, hh = Math.floor(h), mm = Math.floor((h - hh) * 60), ss = Math.round(((h - hh) * 60 - mm) * 60); return `${hh}h ${String(mm).padStart(2,'0')}m ${String(ss % 60).padStart(2,'0')}s`; };
const fmtDec = deg => { const s = deg < 0 ? '−' : '+', a = Math.abs(deg), d = Math.floor(a), m = Math.round((a - d) * 60); return `${s}${d}° ${String(m % 60).padStart(2,'0')}′`; };
const fmtSize = o => !o.s ? '' : o.s >= 60 ? `${(o.s/60).toFixed(1)}°${o.s2 ? ' × ' + (o.s2/60).toFixed(1) + '°' : ''}` : `${o.s}′${o.s2 ? ' × ' + o.s2 + '′' : ''}`;
const maxAlt = o => 90 - Math.abs(UK_LAT - o.de);

// Reference image from the DSS2 colour survey, cut to fit the object's size.
const refURL = (o, px) => {
  const fov = Math.min(6, Math.max(0.2, ((o.s || 6) * 1.6) / 60));
  return `https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=CDS%2FP%2FDSS2%2Fcolor&width=${px}&height=${px}&fov=${fov.toFixed(3)}&projection=TAN&coordsys=icrs&ra=${o.ra}&dec=${o.de}&format=jpg`;
};

// Month when the object is due south at midnight (sun's RA = object RA + 12h).
const bestMonth = o => {
  const sunRA = (o.ra + 180) % 360;            // degrees
  const days = (sunRA / 360) * 365.25;         // days after the March equinox
  const d = new Date(2026, 2, 20 + Math.round(days));
  return d.getMonth();
};

// ---------- IndexedDB ----------
let db = null;
const idb = () => new Promise((res, rej) => {
  const r = indexedDB.open('astro-library', 1);
  r.onupgradeneeded = () => {
    const d = r.result;
    const s = d.createObjectStore('images', { keyPath: 'id' });
    s.createIndex('obj', 'obj');
    d.createObjectStore('files');
  };
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
const tx = (stores, mode, fn) => new Promise((res, rej) => {
  const t = db.transaction(stores, mode); let out;
  t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  out = fn(t);
});
const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

// ---------- state ----------
let OBJ = [], BY = new Map();       // all objects, slug -> object
let IMGS = [];                      // image records (no blobs)
const byObj = new Map();            // object id -> [records]
const thumbs = new Map();           // image id -> object URL
let cat = store.get('cat', 'M'), shown = PAGE, list = [];
let viewerList = [], viewerIdx = 0;

function indexImages() {
  byObj.clear();
  for (const r of IMGS) { if (!byObj.has(r.obj)) byObj.set(r.obj, []); byObj.get(r.obj).push(r); }
  for (const a of byObj.values()) a.sort((x, y) => (y.cover - x.cover) || (y.date || '').localeCompare(x.date || '') || y.added - x.added);
}
const coverOf = id => byObj.get(id)?.[0];
async function thumbURL(rec) {
  if (thumbs.has(rec.id)) return thumbs.get(rec.id);
  const f = await tx(['files'], 'readonly', t => req(t.objectStore('files').get(rec.id)));
  const u = f ? URL.createObjectURL(f.thumb || f.full) : '';
  thumbs.set(rec.id, u); return u;
}
async function fullBlob(id) {
  const f = await tx(['files'], 'readonly', t => req(t.objectStore('files').get(id)));
  return f?.full;
}

// ---------- load ----------
async function load() {
  try { db = await idb(); IMGS = await tx(['images'], 'readonly', t => req(t.objectStore('images').getAll())); }
  catch (e) { console.warn('No IndexedDB', e); $('stats').textContent = 'This browser is not letting the page save images.'; }
  indexImages();
  OBJ = window.OBJECTS || await (await fetch('data/objects.json')).json();
  for (const o of OBJ) {
    o.all = [o.id, ...o.x];
    o.cats = {};
    for (const d of o.all) for (const [k, , re] of CATS) { const m = re && d.match(re); if (m && !(k in o.cats)) o.cats[k] = +m[1]; }
    o.hay = (o.all.join(' ') + ' ' + o.all.map(d => d.replace(/[\s-]/g, '')).join(' ') + ' ' + (o.n || []).join(' ') + ' ' + (CONST[o.c] || '')).toLowerCase();
    for (const d of o.all) if (!BY.has(slug(d))) BY.set(slug(d), o);
  }
  buildFilters();
  try { navigator.storage?.persist?.(); } catch {}
  route();
  loadTonight();
  setInterval(() => { if (!document.hidden) loadTonight(); }, 30 * 60e3);
}

function buildFilters() {
  $('fType').innerHTML = '<option value="">All types</option>' + Object.entries(TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  $('fConst').innerHTML = '<option value="">All</option>' + Object.entries(CONST).sort((a, b) => a[1].localeCompare(b[1])).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  for (const id of ['fType', 'fConst', 'fShow', 'fUK', 'fSort']) { $(id).value = store.get(id, ''); if ($(id).selectedIndex < 0) $(id).selectedIndex = 0; }
}

// ---------- browse ----------
// Reference images on the main screen: yes, or no to see only your own images and the gaps.
const refsOn = () => store.get('refs', true);
function renderRefs() {
  const on = refsOn();
  $('grid').classList.toggle('norefs', !on);
  $('btnRefs').textContent = `Show reference images: ${on ? 'Yes' : 'No'}`;
}

function renderCats() {
  const imaged = new Set(byObj.keys());
  $('cats').innerHTML = CATS.map(([k, label]) => {
    const inCat = k === 'all' ? OBJ : OBJ.filter(o => k in o.cats);
    const done = inCat.filter(o => imaged.has(o.id)).length;
    const pct = inCat.length ? (done / inCat.length) * 100 : 0;
    return `<button type="button" data-cat="${k}" aria-pressed="${k === cat}"><b>${label}</b><small>${done} of ${inCat.length.toLocaleString('en-GB')} imaged</small><span class="meter"><i style="width:${pct.toFixed(1)}%"></i></span></button>`;
  }).join('');
  const n = IMGS.length, o = byObj.size;
  $('stats').textContent = `${OBJ.length.toLocaleString('en-GB')} objects across ${CATS.length - 1} catalogues · ${n} image${n === 1 ? '' : 's'} of ${o} object${o === 1 ? '' : 's'} in your library`;
  storageNote();
  renderTonight();   // saving an image takes it off tonight's list
}

function filterList() {
  const q = $('fSearch').value.trim().toLowerCase(), qs = q.replace(/[\s-]/g, '');
  const t = $('fType').value, c = $('fConst').value, show = $('fShow').value, uk = +$('fUK').value, sort = $('fSort').value;
  // A search looks across every catalogue.
  let L = OBJ.filter(o => (q || cat === 'all' || cat in o.cats)
    && (!q || o.hay.includes(q) || (qs.length > 1 && o.hay.includes(qs)))
    && (!t || o.t === t) && (!c || o.c === c)
    && (!show || (show === 'done') === byObj.has(o.id))
    && (!uk || maxAlt(o) >= uk));
  const num = o => (cat !== 'all' && o.cats[cat]) || 1e9;
  if (q) {
    const exact = o => o.all.some(d => d.replace(/[\s-]/g, '').toLowerCase() === qs) ? 0 : 1;
    L.sort((a, b) => exact(a) - exact(b) || (a.m ?? 99) - (b.m ?? 99));
  } else if (sort === 'mag') L.sort((a, b) => (a.m ?? 99) - (b.m ?? 99));
  else if (sort === 'size') L.sort((a, b) => (b.s || 0) - (a.s || 0));
  else if (sort === 'recent') {
    const last = o => (byObj.get(o.id) || []).reduce((m, r) => Math.max(m, r.added), 0);
    L.sort((a, b) => last(b) - last(a) || num(a) - num(b));
  } else if (cat !== 'all') L.sort((a, b) => num(a) - num(b));
  // Captured objects first, then the ones still to capture, each in the chosen order. A search keeps its best match on top.
  if (!q) L.sort((a, b) => byObj.has(b.id) - byObj.has(a.id));
  return L;
}

function cardHTML(o, rec) {
  const mine = byObj.get(o.id)?.length || 0;
  const label = (cat !== 'all' && !rec && o.all.find(d => CATS.find(x => x[0] === cat)[2].test(d))) || o.id;
  const other = o.all.filter(d => d !== label).slice(0, 2).join(' · ');
  const gap = !mine && !rec;
  return `<li><a class="card${gap ? ' gap' : ''}" href="#${esc(slug(o.id))}" data-id="${esc(o.id)}">
    <div class="pic" data-ref="${gap ? '1' : ''}">${gap ? `<span class="ph">${refsOn() ? esc(label) : 'Not imaged yet'}</span>` : ''}</div>
    ${mine ? `<span class="mine">${mine} ✓</span>` : ''}
    <div class="txt"><span class="cid">${esc(label)}</span>
    <span class="cname">${esc(rec ? rec.title || (o.n || [])[0] || other : (o.n || [])[0] || other || '\u00a0')}</span>
    <span class="cmeta">${esc(rec ? fmtDate(rec.date) + (rec.total ? ` · ${rec.total} h` : '') : [TYPES[o.t], o.c, o.m ? 'mag ' + o.m : ''].filter(Boolean).join(' · '))}</span></div></a></li>`;
}

// Fill pictures as cards scroll into view: your own image first, otherwise a DSS reference.
const picObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { picObserver.unobserve(e.target); fillPic(e.target); }
}, { rootMargin: '400px' }) : null;
async function fillPic(el) {
  const a = el.closest('.card'), o = BY.get(slug(a.dataset.id)), recId = a.dataset.rec;
  const rec = recId ? IMGS.find(r => r.id === recId) : coverOf(o.id);
  const img = new Image(); img.alt = ''; img.decoding = 'async';
  if (rec) { img.src = await thumbURL(rec); el.replaceChildren(img); return; }
  if (!refsOn()) return;
  img.onload = () => { el.replaceChildren(img); el.insertAdjacentHTML('beforeend', '<span class="ref">reference</span>'); };
  img.src = refURL(o, 240);
}
function observePics(root) {
  root.querySelectorAll('.pic').forEach(el => picObserver ? picObserver.observe(el) : fillPic(el));
}

function renderGrid(reset) {
  if (reset) { shown = PAGE; list = filterList(); }
  const q = $('fSearch').value.trim();
  const catName = CATS.find(x => x[0] === cat)[1];
  const done = list.filter(o => byObj.has(o.id)).length;
  renderRefs();
  $('count').textContent = `${list.length.toLocaleString('en-GB')} object${list.length === 1 ? '' : 's'}${q ? (list.length === 1 ? ' matches' : ' match') + ' “' + q + '” across all catalogues' : cat === 'all' ? '' : ' in ' + catName}${refsOn() ? '' : ` · ${done.toLocaleString('en-GB')} imaged, ${(list.length - done).toLocaleString('en-GB')} not yet`}`;
  $('grid').innerHTML = list.slice(0, shown).map(o => cardHTML(o)).join('');
  observePics($('grid'));
  $('btnMore').hidden = shown >= list.length;
  $('btnMore').textContent = `Show more (${(list.length - shown).toLocaleString('en-GB')} left)`;
}

// ---------- detail ----------
async function renderDetail(o) {
  const imgs = byObj.get(o.id) || [];
  const alt = Math.round(maxAlt(o)), bm = bestMonth(o);
  const ukLine = alt <= 0 ? 'Never rises from the UK.'
    : `From the UK it climbs to ${alt}° at best${alt < 20 ? ', very low in the south' : ''}. Due south at midnight around ${MONTHS[bm]}${o.de > 90 - UK_LAT ? ', and it never sets' : ''}.`;
  const q = encodeURIComponent(o.n?.[0] || o.id);
  $('detail').innerHTML = `
    <div class="dtop"><button type="button" id="back">← Back</button></div>
    <div class="dgrid">
      <div>
        <div class="hero" id="hero"><span class="ph">${esc(o.id)}</span></div>
      </div>
      <div>
        <h2>${esc(o.id)}${o.n ? ' · ' + esc(o.n[0]) : ''}</h2>
        <p class="names">${esc([...(o.n || []).slice(1)].join(' · '))}</p>
        <dl class="facts">
          <dt>Type</dt><dd>${esc(TYPES[o.t])}</dd>
          <dt>Constellation</dt><dd>${esc(CONST[o.c] || o.c)}</dd>
          ${o.m ? `<dt>Magnitude</dt><dd>${o.m}</dd>` : ''}
          ${o.s ? `<dt>Size</dt><dd>${fmtSize(o)}</dd>` : ''}
          <dt>RA / Dec</dt><dd>${fmtRA(o.ra)} / ${fmtDec(o.de)}</dd>
        </dl>
        ${o.x.length ? `<p class="names" style="margin-bottom:6px">Also catalogued as</p><ul class="chips">${o.x.map(d => `<li><span>${esc(d)}</span></li>`).join('')}</ul>` : ''}
        <p class="uk">${esc(ukLine)}</p>
        ${focalHTML(o)}
        <div class="links">
          <a href="https://www.astrobin.com/search/?q=${encodeURIComponent(o.id)}" target="_blank" rel="noopener">Other people's shots on AstroBin</a>
          <a href="https://telescopius.com/deep-sky-objects/search?q=${encodeURIComponent(o.id)}" target="_blank" rel="noopener">Telescopius</a>
          <a href="https://en.wikipedia.org/w/index.php?search=${q}" target="_blank" rel="noopener">Wikipedia</a>
        </div>
      </div>
    </div>
    <h3 style="margin-top:22px">My images of ${esc(o.id)} (${imgs.length})</h3>
    <label class="drop" id="drop" for="fAdd"><b>Add images</b>: drop files here or tap to choose. JPEG, PNG or WebP; full size is kept.
      <input id="fAdd" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden></label>
    <ul class="shots" id="shots"></ul>`;
  const hero = $('hero');
  const cover = imgs[0];
  const img = new Image(); img.alt = `${o.id} ${cover ? 'your image' : 'reference image'}`;
  if (cover) {
    const b = await fullBlob(cover.id); if (b) { img.src = URL.createObjectURL(b); hero.replaceChildren(img); hero.insertAdjacentHTML('beforeend', `<span class="cap">Your image${cover.date ? ', ' + esc(fmtDate(cover.date)) : ''}</span>`); img.onclick = () => openViewer(imgs, 0); }
  } else {
    img.onload = () => { hero.replaceChildren(img); hero.insertAdjacentHTML('beforeend', '<span class="cap">Reference: DSS2 colour survey</span>'); };
    img.src = refURL(o, 800);
  }
  const shots = $('shots');
  shots.innerHTML = imgs.map((r, i) => `<li><button type="button" data-i="${i}"><img alt="" data-rec="${esc(r.id)}"><span class="s"><b>${r.cover ? '<span class="star">★</span> ' : ''}${esc(r.title || fmtDate(r.date) || 'Untitled')}</b>${esc([r.title ? fmtDate(r.date) : '', r.total ? r.total + ' h' : '', r.scope].filter(Boolean).join(' · '))}</span></button></li>`).join('');
  shots.querySelectorAll('img[data-rec]').forEach(async el => { el.src = await thumbURL(IMGS.find(r => r.id === el.dataset.rec)); });
  shots.onclick = e => { const b = e.target.closest('button[data-i]'); if (b) openViewer(imgs, +b.dataset.i); };
  $('back').onclick = () => history.length > 1 ? history.back() : (location.hash = '');
  $('fSensor').onchange = e => { store.set('sensor', +e.target.value); renderDetail(o); };
  $('fAdd').onchange = e => addFiles(o, [...e.target.files]);
  const drop = $('drop');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); addFiles(o, [...e.dataTransfer.files].filter(f => f.type.startsWith('image/'))); };
}

// ---------- adding images ----------
async function makeThumb(file) {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const w = bmp.width, h = bmp.height; bmp.close?.();
    return { thumb: await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)), w, h };
  } catch { return { thumb: null }; }
}

async function addFiles(o, files) {
  if (!files.length || !db) return;
  const gear = store.get('gear', {});
  const vals = await editDialog(`Add ${files.length} image${files.length > 1 ? 's' : ''} to ${o.id}`,
    { ...gear, date: dateFromFile(files[0]), title: o.n?.[0] || '' },
    files.length > 1 ? 'These details go on every image you add now. You can change each one later.' : '');
  if (!vals) return;
  const g = {}; for (const k of GEAR) if (vals[k]) g[k] = vals[k]; store.set('gear', g);
  for (const f of files) {
    const { thumb, w, h } = await makeThumb(f);
    const rec = { ...vals, id: crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random(), obj: o.id, file: f.name, type: f.type, bytes: f.size, w, h, added: Date.now(), cover: 0 };
    await tx(['images', 'files'], 'readwrite', t => { t.objectStore('images').put(rec); t.objectStore('files').put({ full: f, thumb }, rec.id); });
    IMGS.push(rec);
  }
  indexImages(); renderCats(); renderDetail(o);
}
const dateFromFile = f => { const d = new Date(f.lastModified || Date.now()); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

function editDialog(title, vals, note) {
  return new Promise(res => {
    $('dTitle').textContent = title;
    $('dBody').innerHTML = (note ? `<p class="wide">${esc(note)}</p>` : '') + FIELDS.map(([k, label, type, cls]) =>
      `<label class="${cls || ''}">${label}${type === 'textarea' ? `<textarea id="d_${k}" rows="3"></textarea>` : `<input id="d_${k}" type="${type}" ${type === 'number' ? 'step="0.1" min="0"' : ''} list="dl_${k}">`}</label>`).join('')
      + GEAR.map(k => `<datalist id="dl_${k}">${[...new Set(IMGS.map(r => r[k]).filter(Boolean))].slice(0, 30).map(v => `<option value="${esc(v)}">`).join('')}</datalist>`).join('');
    for (const [k] of FIELDS) $('d_' + k).value = vals[k] ?? '';
    $('dialog').hidden = false; $('d_title').focus();
    const done = v => { $('dialog').hidden = true; $('dForm').onsubmit = $('dCancel').onclick = null; res(v); };
    $('dForm').onsubmit = e => { e.preventDefault(); const out = {}; for (const [k] of FIELDS) out[k] = $('d_' + k).value.trim(); done(out); };
    $('dCancel').onclick = () => done(null);
  });
}

function confirmDialog(text, okLabel) {
  return new Promise(res => {
    $('dTitle').textContent = text; $('dBody').innerHTML = ''; $('dOk').textContent = okLabel; $('dialog').hidden = false;
    const done = v => { $('dialog').hidden = true; $('dOk').textContent = 'Save'; $('dForm').onsubmit = $('dCancel').onclick = null; res(v); };
    $('dForm').onsubmit = e => { e.preventDefault(); done(true); };
    $('dCancel').onclick = () => done(false);
  });
}

// ---------- viewer ----------
let viewURL = '';
async function openViewer(listIn, i) {
  viewerList = listIn; viewerIdx = i; $('viewer').hidden = false; await showViewer();
}
async function showViewer() {
  const r = viewerList[viewerIdx]; if (!r) return closeViewer();
  if (viewURL) URL.revokeObjectURL(viewURL);
  const b = await fullBlob(r.id); viewURL = b ? URL.createObjectURL(b) : '';
  $('vImg').src = viewURL; $('vImg').alt = r.title || r.obj;
  $('vTitle').textContent = `${r.obj}${r.title ? ' · ' + r.title : ''} (${viewerIdx + 1} of ${viewerList.length})`;
  const bits = [fmtDate(r.date), r.site, r.scope, r.camera, r.mount, r.filters, r.subs, r.total ? r.total + ' h total' : '', r.gain ? 'gain ' + r.gain : '', r.bortle, r.processing, r.w ? `${r.w} × ${r.h}px` : ''].filter(Boolean);
  $('vInfo').innerHTML = `<span>${esc(bits.join(' · '))}</span>${r.notes ? `<span>${esc(r.notes)}</span>` : ''}
    <span class="acts"><button type="button" id="vCover">${r.cover ? '★ Cover image' : 'Make cover'}</button><button type="button" id="vEdit">Edit details</button>
    <a id="vDl" href="${viewURL}" download="${esc(r.file || r.obj + '.jpg')}">Download</a><a href="#${esc(slug(r.obj))}" id="vObj">Open ${esc(r.obj)}</a><button type="button" class="danger" id="vDel">Delete</button></span>`;
  $('vObj').onclick = closeViewer;
  $('vCover').onclick = async () => {
    for (const x of byObj.get(r.obj) || []) if (x.cover !== (x === r ? 1 : 0)) { x.cover = x === r ? 1 : 0; await tx(['images'], 'readwrite', t => t.objectStore('images').put(x)); }
    indexImages(); showViewer(); refresh();
  };
  $('vEdit').onclick = async () => {
    const v = await editDialog(`Edit ${r.obj} image`, r); if (!v) return;
    Object.assign(r, v); await tx(['images'], 'readwrite', t => t.objectStore('images').put(r));
    indexImages(); showViewer(); refresh();
  };
  $('vDel').onclick = async () => {
    if (!await confirmDialog(`Delete this image of ${r.obj} from your library?`, 'Delete')) return;
    await tx(['images', 'files'], 'readwrite', t => { t.objectStore('images').delete(r.id); t.objectStore('files').delete(r.id); });
    IMGS = IMGS.filter(x => x !== r); thumbs.delete(r.id); viewerList = viewerList.filter(x => x !== r);
    if (viewerIdx >= viewerList.length) viewerIdx = viewerList.length - 1;
    indexImages(); refresh(); viewerList.length ? showViewer() : closeViewer();
  };
}
function closeViewer() { $('viewer').hidden = true; }
const step = d => { if (!viewerList.length) return; viewerIdx = (viewerIdx + d + viewerList.length) % viewerList.length; showViewer(); };

// ---------- my images ----------
function renderMine() {
  const L = [...IMGS].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.added - a.added);
  const hours = L.reduce((s, r) => s + (+r.total || 0), 0);
  $('mineMeta').textContent = `${L.length} image${L.length === 1 ? '' : 's'} of ${byObj.size} object${byObj.size === 1 ? '' : 's'}${hours ? ` · ${hours.toFixed(1)} hours of integration logged` : ''}`;
  $('mineEmpty').hidden = L.length > 0;
  $('mineGrid').innerHTML = L.map(r => { const o = BY.get(slug(r.obj)); return o ? cardHTML(o, r).replace('<a class="card"', `<a class="card" data-rec="${esc(r.id)}"`) : ''; }).join('');
  observePics($('mineGrid'));
  $('mineGrid').onclick = e => { const a = e.target.closest('a[data-rec]'); if (!a) return; e.preventDefault(); openViewer(L, L.findIndex(r => r.id === a.dataset.rec)); };
}

// ---------- backup ----------
const toDataURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
async function backup() {
  $('btnBackup').textContent = 'Preparing…';
  const out = { app: 'astro-library', version: 1, saved: new Date().toISOString(), images: [] };
  for (const r of IMGS) { const b = await fullBlob(r.id); out.images.push({ ...r, data: b ? await toDataURL(b) : null }); }
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `astro-library-backup-${today()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  $('btnBackup').textContent = 'Back up';
}
async function restore(file) {
  let data; try { data = JSON.parse(await file.text()); } catch { return alertBox('That file is not an Astro Library backup.'); }
  if (data.app !== 'astro-library') return alertBox('That file is not an Astro Library backup.');
  const have = new Set(IMGS.map(r => r.id)); let n = 0;
  for (const x of data.images) {
    if (have.has(x.id) || !x.data) continue;
    const blob = await (await fetch(x.data)).blob(); const { thumb } = await makeThumb(blob);
    const { data: _, ...rec } = x;
    await tx(['images', 'files'], 'readwrite', t => { t.objectStore('images').put(rec); t.objectStore('files').put({ full: blob, thumb }, rec.id); });
    IMGS.push(rec); n++;
  }
  indexImages(); refresh(); alertBox(`Restored ${n} image${n === 1 ? '' : 's'}.`);
}
function alertBox(text) { $('dTitle').textContent = text; $('dBody').innerHTML = ''; $('dCancel').hidden = true; $('dOk').textContent = 'OK'; $('dialog').hidden = false;
  $('dForm').onsubmit = e => { e.preventDefault(); $('dialog').hidden = true; $('dCancel').hidden = false; $('dOk').textContent = 'Save'; }; }

async function storageNote() {
  try { const e = await navigator.storage.estimate(); $('storage').textContent = `Using ${(e.usage / 1048576).toFixed(0)} MB of about ${(e.quota / 1073741824).toFixed(0)} GB available`; } catch {}
}

// ---------- tonight: sky, weather and targets ----------
const HOUR = 3600e3, DAY = 864e5, RAD = Math.PI / 180;
const sin = d => Math.sin(d * RAD), cos = d => Math.cos(d * RAD);
const DEFAULT_PLACE = { name: 'Birmingham', lat: 52.48, lon: -1.9 };
const place = () => store.get('place', DEFAULT_PLACE);
const daysJ2000 = t => t / DAY - 10957.5;
const toEq = (lam, beta, d) => {
  const e = 23.439 - 0.00000036 * d;
  return { lam, ra: Math.atan2(sin(lam) * cos(e) - Math.tan(beta * RAD) * sin(e), cos(lam)) / RAD,
    de: Math.asin(sin(beta) * cos(e) + cos(beta) * sin(e) * sin(lam)) / RAD };
};
// Low-precision sun and moon (Astronomical Almanac); good to a fraction of a degree.
function sunPos(t) {
  const d = daysJ2000(t), g = 357.529 + 0.98560028 * d;
  return toEq(280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g), 0, d);
}
function moonPos(t) {
  const d = daysJ2000(t), T = d / 36525;
  const lam = 218.32 + 481267.881 * T + 6.29 * sin(135 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T)
    + 0.66 * sin(235.7 + 890534.22 * T) + 0.21 * sin(269.9 + 954397.74 * T) - 0.19 * sin(357.5 + 35999.05 * T) - 0.11 * sin(186.5 + 966404.03 * T);
  const beta = 5.13 * sin(93.3 + 483202.02 * T) + 0.28 * sin(228.2 + 960400.89 * T) - 0.28 * sin(318.3 + 6003.15 * T) - 0.17 * sin(217.6 - 407332.21 * T);
  return toEq(lam, beta, d);
}
const altAt = (p, t, at) => Math.asin(sin(at.lat) * sin(p.de) + cos(at.lat) * cos(p.de) * cos(280.46061837 + 360.98564736629 * daysJ2000(t) + at.lon - p.ra)) / RAD;
const sepDeg = (a, b) => Math.acos(Math.min(1, Math.max(-1, sin(a.de) * sin(b.de) + cos(a.de) * cos(b.de) * cos(a.ra - b.ra)))) / RAD;

// The dark hours of the current night, or of the coming one once this one is over. Falls back to lighter twilight in summer.
function darkHours(at, now) {
  const noon = (12 - at.lon / 15) * HOUR, k = Math.floor((now - noon) / DAY);
  for (const n of [k, k + 1]) {
    const from = n * DAY + noon, alts = [];
    for (let t = from; t <= from + DAY; t += 5 * 60e3) alts.push([t, altAt(sunPos(t), t, at)]);
    for (const [limit, label] of [[-18, 'Dark'], [-12, 'Nautical dark'], [-6, 'Twilight']]) {
      const d = alts.filter(x => x[1] < limit);
      if (d.length < 12) continue;
      if (d[d.length - 1][0] - now < HOUR) break;
      return { start: d[0][0], end: d[d.length - 1][0], from: Math.max(now, d[0][0]), label, midnight: from + DAY / 2 };
    }
  }
  return null;
}

function moonTonight(at, night) {
  const up = t => { const a = altAt(moonPos(t), t, at); return a - 0.95 * cos(a) > -0.8; };
  const mid = (night.from + night.end) / 2, lit = (1 - cos(moonPos(mid).lam - sunPos(mid).lam)) / 2;
  let rises = 0, sets = 0;
  for (let t = night.from; t < night.end; t += 5 * 60e3) {
    if (!up(t) && up(t + 5 * 60e3)) rises = rises || t; else if (up(t) && !up(t + 5 * 60e3)) sets = sets || t;
  }
  return { lit, rises, sets, up: up(night.from) };
}

const FORECAST_KEYS = ['cloud_cover', 'temperature_2m', 'dew_point_2m', 'wind_speed_10m', 'precipitation_probability', 'wind_speed_250hPa'];
async function getForecast(at) {
  const key = `${at.lat},${at.lon}`, old = store.get('forecast', null);
  if (old && old.key === key && Date.now() - old.at < 30 * 60e3) return old;
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${at.lat}&longitude=${at.lon}&hourly=${FORECAST_KEYS.join()}&wind_speed_unit=mph&timeformat=unixtime&timezone=auto&past_days=1&forecast_days=3`);
    if (!r.ok) throw new Error('Forecast ' + r.status);
    const j = await r.json(), f = { key, at: Date.now(), tz: j.timezone, h: j.hourly };
    store.set('forecast', f); return f;
  } catch (e) {
    console.warn(e);
    return old && old.key === key && Date.now() - old.at < 6 * HOUR ? old : null;
  }
}

// Weather over the dark hours still to come, with the longest run of mostly clear hours.
function nightWeather(f, night) {
  if (!f) return null;
  const rows = f.h.time.map((t, i) => ({ t: t * 1000, ...Object.fromEntries(FORECAST_KEYS.map(k => [k, f.h[k]?.[i]])) }))
    .filter(r => r.t > night.from - HOUR && r.t < night.end && r.cloud_cover != null);
  if (!rows.length) return null;
  const vals = k => rows.map(r => r[k]).filter(v => v != null);
  const mean = k => { const v = vals(k); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  let best = [], run = [];
  for (const r of rows) { run = r.cloud_cover <= 35 ? [...run, r] : []; if (run.length > best.length) best = run; }
  const clear = best.length >= 2 ? { from: Math.max(night.from, best[0].t), end: Math.min(night.end, best[best.length - 1].t + HOUR) } : null;
  const cloud = mean('cloud_cover'), rain = Math.max(0, ...vals('precipitation_probability')), jet = mean('wind_speed_250hPa');
  return { cloud, clear, rain, low: Math.min(...vals('temperature_2m')), wind: Math.max(...vals('wind_speed_10m')),
    dew: rows.some(r => r.temperature_2m - r.dew_point_2m < 2.5), all: best.length === rows.length,
    seeing: jet == null ? '' : jet < 45 ? 'Good' : jet < 90 ? 'Fair' : 'Poor',
    verdict: cloud <= 20 && best.length === rows.length ? 'Clear' : cloud <= 45 ? 'Mostly clear' : clear ? 'Clear spells' : cloud <= 80 ? 'Mostly cloudy' : 'Cloudy' };
}

const KIND = { G: 'galaxy', GI: 'galaxy', 'GC+': 'galaxy', GCl: 'cluster', OCl: 'cluster', CN: 'nebula', PN: 'nebula', DN: 'nebula', RN: 'nebula', EN: 'nebula', SNR: 'nebula' };
// Three objects with no image in the library that are well placed in the window: a mix of kinds, not next to each other.
function pickTargets(at, night, win, moon) {
  const times = []; for (let t = win.from; t <= win.end; t += 15 * 60e3) times.push(t);
  const scored = [];
  for (const o of OBJ) {
    const top = 90 - Math.abs(at.lat - o.de);
    if (!KIND[o.t] || byObj.has(o.id) || top < 25 || !('M' in o.cats || 'C' in o.cats || (o.n && o.s >= 5))) continue;
    let peak = -90, when = 0, good = 0;
    for (const t of times) { const a = altAt(o, t, at); if (a > peak) { peak = a; when = t; } if (a >= 30) good += 0.25; }
    if (peak < 25) continue;
    let s = ('M' in o.cats ? 30 : 'C' in o.cats ? 22 : 12) + Math.min(peak, 70) / 4 + Math.min(good, 5) * 2;
    s += o.m ? Math.min(9, Math.max(0, (10 - o.m) * 1.5)) : 0;
    s += !o.s || o.s < 3 ? -8 : o.s > 240 ? -6 : o.s >= 8 ? 4 : 0;
    s -= Math.max(0, when - night.midnight - HOUR) / HOUR * 3;   // most people image before the small hours
    const m = moonPos(when);
    if (moon.lit > 0.25 && altAt(m, when, at) > 0) s -= (sepDeg(o, m) < 30 ? 14 : 0) + (KIND[o.t] === 'cluster' ? 3 : 12) * moon.lit;
    scored.push({ o, s, peak, when });
  }
  scored.sort((a, b) => b.s - a.s);
  const out = [], apart = c => out.every(p => sepDeg(p.o, c.o) > 3);
  for (const c of scored) if (out.length < 3 && apart(c) && !out.some(p => KIND[p.o.t] === KIND[c.o.t])) out.push(c);
  for (const c of scored) if (out.length < 3 && apart(c)) out.push(c);
  return out.sort((a, b) => a.when - b.when);
}

let sky = null, skyRun = 0;     // { at, night, moon, wx, tz }
async function loadTonight() {
  const at = place(), night = darkHours(at, Date.now()), run = ++skyRun;
  const f = await getForecast(at);
  if (run !== skyRun) return;   // the place changed while this was loading
  sky = { at, night, moon: night && moonTonight(at, night), wx: night && nightWeather(f, night), tz: f?.tz };
  renderTonight();
}
function renderTonight() {
  if (!sky || !OBJ.length) return;
  const { at, night, moon, wx, tz } = sky;
  const hm = t => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz });
  const where = `<p class="where">Tonight in <button type="button" id="btnPlace" aria-label="${esc(at.name)}, change location">${esc(at.name)}</button></p>`;
  $('tonight').hidden = false;
  if (!night) { $('tonight').innerHTML = `<div class="sky">${where}<b class="verdict">No darkness</b><span>The sun stays too close to the horizon.</span></div>`; $('btnPlace').onclick = placeDialog; return; }
  const spell = !wx ? 'Targets below still work.' : wx.all ? 'All through the dark hours' : wx.clear ? `Best ${hm(wx.clear.from)} to ${hm(wx.clear.end)}` : 'No clear spell of 2 hours or more';
  const moonTxt = moon.rises ? `rises ${hm(moon.rises)}` : moon.sets ? `sets ${hm(moon.sets)}` : moon.up ? 'up all night' : 'not up';
  const facts = [
    ...(wx ? [['Cloud', `${Math.round(wx.cloud)}%`], ['Rain risk', `${wx.rain}%`], ['Low', `${Math.round(wx.low)}°C${wx.dew ? ', dew likely' : ''}`.replace('-', '−')],
      ['Wind', `${Math.round(wx.wind)} mph`], ...(wx.seeing ? [['Seeing (est.)', wx.seeing]] : [])] : []),
    ['Moon', `${Math.round(moon.lit * 100)}%, ${moonTxt}`], [night.label, `${hm(night.start)} to ${hm(night.end)}`],
  ];
  const targets = pickTargets(at, night, wx?.clear || { from: night.from, end: night.end }, moon);
  $('tonight').innerHTML = `
    <div class="sky">${where}<b class="verdict">${wx ? wx.verdict : 'No forecast'}</b><span>${spell}</span></div>
    <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${targets.length ? `<div class="targets"><p>Not imaged yet, well placed tonight</p><ul>${targets.map(({ o, peak, when }) =>
      `<li><a href="#${esc(slug(o.id))}"><b>${esc(o.id)}</b> <span class="tn">${esc(o.n?.[0] || TYPES[o.t])}</span><small>${Math.round(peak)}° up at ${hm(when)}</small></a></li>`).join('')}</ul></div>` : ''}`;
  $('btnPlace').onclick = placeDialog;
}

async function findPlace(q) {
  const code = q.toUpperCase().replace(/\s+/g, ''), get = async u => { const r = await fetch(u); return r.ok ? r.json() : r.status === 404 ? {} : Promise.reject(new Error(r.status)); };
  if (/^[A-Z]{1,2}\d[A-Z\d]?(\d[A-Z]{2})?$/.test(code)) {   // UK postcode, or just its first half
    const full = /\d[A-Z]{2}$/.test(code) && code.length > 4;
    const r = (await get(`https://api.postcodes.io/${full ? 'postcodes' : 'outcodes'}/${code}`)).result;
    if (r) return { name: full ? code.slice(0, -3) : code, lat: r.latitude, lon: r.longitude };
  }
  const r = (await get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en`)).results?.[0];
  return r && { name: [r.name, r.country_code === 'GB' ? '' : r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude };
}
function placeDialog() {
  $('dTitle').textContent = 'Where are you imaging from?';
  $('dBody').innerHTML = `<label class="wide">Town or UK postcode<input id="dPlace" type="text" autocomplete="off"></label>
    <p class="wide"><button type="button" id="dHere">Use this device's location</button></p><p class="wide" id="dMsg" role="status">Saved on this device. A rough position is sent to Open-Meteo for the forecast.</p>`;
  $('dialog').hidden = false; $('dPlace').focus();
  let open = true;
  const close = () => { open = false; $('dialog').hidden = true; $('dForm').onsubmit = $('dCancel').onclick = null; };
  const use = p => { if (!open) return; store.set('place', { name: p.name, lat: +p.lat.toFixed(2), lon: +p.lon.toFixed(2) }); close(); loadTonight(); };
  const say = t => { if (open) $('dMsg').textContent = t; };
  $('dCancel').onclick = close;
  $('dHere').onclick = () => {
    if (!navigator.geolocation) return say('This browser cannot share a location. Type a town instead.');
    say('Finding you…');
    navigator.geolocation.getCurrentPosition(g => use({ name: 'your location', lat: g.coords.latitude, lon: g.coords.longitude }), () => say('No location was shared. Type a town instead.'), { timeout: 15000 });
  };
  $('dForm').onsubmit = async e => {
    e.preventDefault(); const q = $('dPlace').value.trim(); if (!q) return say('Type a town or postcode first.');
    say('Looking…');
    try { const p = await findPlace(q); p ? use(p) : say(`Nothing found for “${q}”.`); } catch { say('The place search is not answering. Try again in a minute.'); }
  };
}

// ---------- routing ----------
function show(view) { for (const v of ['browse', 'mine', 'detail']) $(v).hidden = v !== view; $('cats').hidden = $('btnRefs').hidden = view !== 'browse'; }
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  renderCats();
  if (h === 'mine') { show('mine'); renderMine(); }
  else if (h && BY.has(h)) { show('detail'); renderDetail(BY.get(h)); scrollTo(0, 0); }
  else { show('browse'); renderGrid(true); }
}
function refresh() { const h = location.hash.slice(1); if (h === 'mine') renderMine(); else if (BY.has(h)) renderDetail(BY.get(h)); else renderGrid(true); renderCats(); }

// ---------- events ----------
let st;
$('fSearch').addEventListener('input', () => { clearTimeout(st); st = setTimeout(() => renderGrid(true), 150); });
for (const id of ['fType', 'fConst', 'fShow', 'fUK', 'fSort']) $(id).addEventListener('change', () => { store.set(id, $(id).value); renderGrid(true); });
$('btnRefs').addEventListener('click', () => { store.set('refs', !refsOn()); renderGrid(false); });
$('cats').addEventListener('click', e => { const b = e.target.closest('button[data-cat]'); if (!b) return; cat = b.dataset.cat; store.set('cat', cat); $('fSearch').value = ''; renderCats(); renderGrid(true); });
$('btnMore').addEventListener('click', () => { shown += PAGE; renderGrid(false); });
$('btnMine').addEventListener('click', () => location.hash = 'mine');
$('btnBackup').addEventListener('click', backup);
$('fRestore').addEventListener('change', e => e.target.files[0] && restore(e.target.files[0]));
$('btnRed').addEventListener('click', () => { const on = document.body.classList.toggle('red'); $('btnRed').setAttribute('aria-pressed', on); store.set('red', on); });
if (store.get('red', false)) { document.body.classList.add('red'); $('btnRed').setAttribute('aria-pressed', 'true'); }
$('vClose').addEventListener('click', closeViewer);
$('vPrev').addEventListener('click', () => step(-1));
$('vNext').addEventListener('click', () => step(1));
addEventListener('keydown', e => {
  if (!$('dialog').hidden) { if (e.key === 'Escape') $('dCancel').click(); return; }
  if ($('viewer').hidden) return;
  if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1);
});
addEventListener('hashchange', () => { closeViewer(); route(); });

load();
}
