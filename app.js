(async () => {
const CATS = {
  super:{n:'Supercars',i:'🏎️',c:'#ff5c5c'}, tresor:{n:'Trésors',i:'💎',c:'#ffc93d'}, argent:{n:'Argent',i:'💵',c:'#4fce7f'},
  egg:{n:'Easter eggs',i:'🥚',c:'#b98cff'}, quete:{n:'Quêtes secondaires',i:'❗',c:'#4fb4ff'},
  voiture:{n:'Autres véhicules',i:'🚗',c:'#ff9a52'}, arme:{n:'Armes',i:'🔫',c:'#ff8fa3'}, objet:{n:'Objets à collectionner',i:'🃏',c:'#d7e36b'}, activite:{n:'Activités',i:'🏀',c:'#ffb37a'}, event:{n:'Événements',i:'🎲',c:'#5fd9d0'}, lieu:{n:'Lieux utiles',i:'🏪',c:'#a9b8d6'}, moi:{n:'Mes points',i:'📌',c:'#ffffff'}
};
// Conseil affiché sur chaque fiche, par type de lieu.
const TIPS = {
  'Demandes de Randy, Moses et Wyman':'Voiture demandée par un personnage : livre-la-lui pour avancer dans sa liste.',
  'Trésors d\'épaves':'Trésor sous-marin de Kenton : plonge et cherche-le avec le détecteur de métaux.',
  'Boîtes à butin jaunes':'Contenu aléatoire : une carte à collectionner, de l’argent ou des bijoux.',
  'Banques':'Pour les billets marqués, il faut d’abord le brouilleur de sachets de teinture.',
  'Prêts sur salaire':'Pour les billets marqués, il faut d’abord le brouilleur de sachets de teinture.',
  'Distributeurs à arracher':'Distributeur à arracher avec un véhicule de remorquage pour prendre l’argent.',
  'Opérations de gangs':'Lieu gardé : prépare tes armes avant d’entrer.',
  'Cibles de Bret (chasse)':'Fait partie des 15 cibles de chasse de Bret.'
};
// Notes du jeu sur 10 : vitesse, accélération, tenue de route.
const STATS = {Vitello:[8.2,8.4,8.2],Thrax:[8.7,8.6,7.5],Emerus:[8.3,8.3,8.4],Furia:[7.8,8.2,7.3],RSX:[7.5,8.1,7],Zorrusso:[7.5,7.8,7.1],Tempesta:[7.6,7.8,6.9],Infernus:[7.1,7.3,6.5],Cheetah:[6.6,5.9,6.5]};
const ZONES = ['Vice City','Vice Beach','Gloriana Key','Hamlet','Capri','Key Lento','Watson Bay','Port Gellhorn','Ambrosia','Waning Sands'];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const done = load('gta6done', {}), fav = load('gta6fav', {});
let mine = load('gta6moi', []);
// À chaque ouverture, aucune catégorie n'est cochée. Seul « Masquer ce qui est fait » est retenu.
const st = {on:[], off:[], hide:!!load('gta6filtres', {}).hide, fav:false};
let open = '';   // catégorie dont les sous-catégories sont affichées

const map = L.map('map', {crs:L.CRS.Simple, minZoom:-1, maxZoom:6, zoomControl:false, zoomSnap:.5, tapHold:/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), maxBounds:[[-1100,-80],[80,1100]]});
map.attributionControl.setPrefix(false).addAttribution('<a href="https://github.com/fbritoferreira/gta6">Open GTA 6 Map</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, modifié');
L.tileLayer('tiles/{z}/{z},{y},{x}.webp', {tileSize:256, minNativeZoom:0, maxNativeZoom:4, minZoom:-1, maxZoom:6, noWrap:true, keepBuffer:3, updateWhenZooming:false, updateWhenIdle:false, bounds:[[-1024,0],[0,1024]]}).addTo(map);
map.fitBounds([[-775,176],[-217,631]]);

let P;
try { const r = await fetch('data.json'); if (!r.ok) throw 0; const j = await r.json(); P = j.p.map(([id,cat,s,x,y,name]) => ({id,cat,sub:j.subs[s],x,y,name,desc:'',area:'',near:'',page:0})); }
catch { $('sheet').hidden = false; $('sheet').textContent = 'Les données n’ont pas pu être chargées. Vérifie ta connexion puis recharge la page.'; return; }
const N0 = P.length, NT = P.filter(p => p.cat !== 'lieu').length;   // les lieux utiles ne comptent pas dans la progression
const own = m => ({id:m.id, cat:'moi', sub:'Mes points', x:m.x, y:m.y, name:m.name, desc:m.desc, area:'', near:'', page:0});
const byId = new Map(), nCat = {};
function setMine(list) {
  mine = list; const ok = save('gta6moi', mine);
  P.length = N0; P.push(...mine.map(own));
  byId.clear(); for (const k in CATS) nCat[k] = 0;
  for (const p of P) { byId.set(p.id, p); nCat[p.cat]++; }
  return ok;
}
setMine(mine);
const subs = k => { const n = new Map(); for (const p of P) if (p.cat === k) n.set(p.sub, (n.get(p.sub) || 0) + 1); return [...n].sort((a,b) => b[1] - a[1]); };
const txt = p => p.s || (p.s = norm([p.name,p.desc,p.area,p.sub,p.cat === 'super' ? 'supercar' : ''].join(' ')));

// ---- Points : regroupés par Supercluster, seuls ceux visibles à l'écran sont dessinés.
const LNG = x => x / 2048 * 360 - 180, LAT = y => Math.atan(Math.sinh(Math.PI * (1 - y / 1024))) * 180 / Math.PI;
const X = l => (l + 180) / 360 * 2048, Y = l => 1024 * (1 - Math.asinh(Math.tan(l * Math.PI / 180)) / Math.PI);
for (const p of P) p.g = null;
const feat = p => p.g || (p.g = {type:'Feature', properties:{id:p.id}, geometry:{type:'Point', coordinates:[LNG(p.x), LAT(p.y)]}});
const layer = L.layerGroup().addTo(map), onMap = new Map();
let index = null, view = '', shown = [];
const icon = p => L.divIcon({className:'', iconSize:[32,32], html:`<div class="pin${done[p.id] ? ' ok' : ''}${fav[p.id] ? ' fav' : ''}" style="--c:${CATS[p.cat].c};width:32px;height:32px">${CATS[p.cat].i}</div>`});
function paint() {
  if (!index) return;
  const b = map.getBounds().pad(.25), z = Math.max(0, Math.round(map.getZoom() + 1)), cl = v => Math.min(1024, Math.max(0, v)), keep = new Set();
  for (const f of index.getClusters([LNG(cl(b.getWest())), LAT(cl(-b.getSouth())), LNG(cl(b.getEast())), LAT(cl(-b.getNorth()))], z)) {
    const q = f.properties, k = q.cluster ? 'c' + q.cluster_id : q.id; keep.add(k);
    if (onMap.has(k)) continue;
    const n = q.point_count, s = n < 10 ? 32 : n < 100 ? 38 : 46, p = q.cluster ? null : byId.get(q.id);
    const m = L.marker(p ? [-p.y, p.x] : [-Y(f.geometry.coordinates[1]), X(f.geometry.coordinates[0])], p ? {icon:icon(p), title:p.name} : {icon:L.divIcon({html:String(n), className:'clu', iconSize:[s,s]}), title:n + ' lieux'});
    m.on('click', p ? () => openPop(p) : () => map.setView(m.getLatLng(), Math.min(5, Math.max(map.getZoom() + 1, index.getClusterExpansionZoom(q.cluster_id) - 1))));
    onMap.set(k, m); layer.addLayer(m);
  }
  for (const [k, m] of onMap) if (!keep.has(k)) { layer.removeLayer(m); onMap.delete(k); }
}
map.on('moveend', paint);
new ResizeObserver(() => map.invalidateSize({animate:false})).observe($('map'));
const refresh = p => { const m = onMap.get(p.id); if (m) m.setIcon(icon(p)); };

// ---- Fiches
const model = p => p.cat === 'super' && Object.keys(STATS).find(k => p.name.includes(k));
const bars = p => { const k = model(p); return k ? '<div class="bars">' + ['Vitesse','Accélération','Tenue de route'].map((n,i) => `<span>${n}</span><i><b style="width:${STATS[k][i]*10}%"></b></i><span>${String(STATS[k][i]).replace('.',',')}</span>`).join('') + '</div>' : ''; };
const popup = p => `<b class="nm">${esc(p.name)}</b><div class="t">${p.cat === 'super' ? 'Supercar' : esc(p.sub)}${p.area ? ', ' + esc(p.area) : ''}</div>${p.desc ? `<p>${esc(p.desc)}</p>` : ''}${p.near ? `<p class="near">📍 ${esc(p.near)}</p>` : ''}${bars(p)}${TIPS[p.sub] && !p.desc.includes('aléatoire') ? `<p class="tip">${TIPS[p.sub]}</p>` : ''}
  <div class="two"><button class="done${done[p.id] ? ' ok' : ''}" data-id="${esc(p.id)}">${done[p.id] ? 'Fait. Annuler ?' : 'Marquer comme fait'}</button><button class="btn star" data-fav="${esc(p.id)}" aria-pressed="${!!fav[p.id]}" aria-label="Favori">${fav[p.id] ? '★' : '☆'}</button></div>
  <div class="two">${p.cat === 'moi' ? `<button class="btn" data-del="${esc(p.id)}">Supprimer ce point</button>` : `<button class="btn" data-next="${esc(p.id)}">Suivant proche</button>`}${p.page ? `<a class="btn" target="_blank" rel="noopener" href="https://gta6.fbritoferreira.com/fr/l/${encodeURIComponent(p.id)}/">Voir la fiche</a>` : ''}</div>`;
const pop = L.popup({minWidth:250, maxWidth:280, maxHeight:410, autoPanPadding:[12,12], offset:[0,-10]});
const openPop = p => pop.setLatLng([-p.y, p.x]).setContent(popup(p)).openOn(map);
function show(p) { view = ''; sheet(); map.closePopup(); map.setView([-p.y,p.x], 5, {animate:false}); openPop(p); }

function compute() {
  const w = norm($('q').value).split(/\s+/).filter(Boolean);
  // Une recherche regarde dans toutes les catégories.
  shown = P.filter(p => (w.length ? w.every(t => txt(p).includes(t)) : st.fav ? fav[p.id] : st.on.includes(p.cat) && !st.off.includes(p.sub)) && !(st.hide && done[p.id]));
  // Les noms qui correspondent passent avant les simples mentions dans une description.
  if (w.length) { const hit = new Map(shown.map(p => { const s = norm(p.name + ' ' + p.sub); return [p, w.every(t => s.includes(t)) ? 0 : 1]; })); shown.sort((x,y) => hit.get(x) - hit.get(y)); }
}
function chips() {
  const left = $('chips').scrollLeft, nd = {}; let n = 0;
  for (const id in done) { const p = byId.get(id); if (p) { nd[p.cat] = (nd[p.cat] || 0) + 1; if (p.cat !== 'moi' && p.cat !== 'lieu') n++; } }
  $('chips').innerHTML = `<button class="chip" id="bFav" style="--c:#ffd84d" aria-pressed="${st.fav}">⭐ Favoris<small>${Object.keys(fav).length}</small></button>` + Object.entries(CATS).map(([k,c]) =>
    `<button class="chip" data-k="${k}" style="--c:${c.c}" aria-pressed="${!st.fav && st.on.includes(k)}">${c.i} ${c.n}<small>${k === 'lieu' ? nCat[k] : (nd[k] || 0) + ' / ' + nCat[k]}</small></button>`).join('');
  $('chips').scrollLeft = left;
  const S = open ? subs(open) : [], el = $('subs'), key = open;
  if (el.hidden !== S.length < 2) el.hidden = S.length < 2;
  if (S.length > 1) { const all = !S.some(([s]) => st.off.includes(s)), l = el.dataset.k === key ? el.scrollLeft : 0;
    el.innerHTML = `<button class="sub" data-s="" aria-pressed="${all}">Tout</button>` + S.map(([s,c]) => `<button class="sub" data-s="${esc(s)}" aria-pressed="${!all && !st.off.includes(s)}">${esc(s)} <small>${c}</small></button>`).join('');
    el.style.setProperty('--c', CATS[open].c); el.dataset.k = key; el.scrollLeft = l; }
  const pc = n / NT * 100;
  $('bar').style.width = pc + '%'; $('tot').textContent = `${n} sur ${NT} faits (${pc.toLocaleString('fr', {maximumFractionDigits:1})} %)`;
}

// ---- Défis
function goals() {
  const D = P.filter(p => done[p.id]), sub = s => D.filter(p => p.sub === s).length, cat = k => D.filter(p => p.cat === k).length;
  const mod = Object.keys(STATS).filter(k => D.some(p => model(p) === k)), zon = ZONES.filter(z => D.some(p => p.area === z));
  const miss = (all, got) => got.length && got.length < all.length ? 'Il manque : ' + all.filter(a => !got.includes(a)).join(', ') : '';
  return [
    ['🏁','Garage de rêve','Trouve les 9 modèles de supercars.',mod.length,9,miss(Object.keys(STATS),mod)],
    ['🧭','Explorateur','Coche un lieu dans chacune des 10 régions.',zon.length,10,miss(ZONES,zon)],
    ['🤿','Ami de Kenton','Remonte tous les trésors d’épaves.',sub('Trésors d\'épaves'),nSub('Trésors d\'épaves')],
    ['🍾','Bouteille à la mer','Trouve tous les messages dans une bouteille.',sub('Messages dans une bouteille'),nSub('Messages dans une bouteille')],
    ['☄️','Chasseur de météorites','Ramasse 50 météorites.',sub('Météorites'),50],
    ['💰','Braqueur','Vide 25 coffres-forts.',sub('Coffres-forts'),25],
    ['🏦','Roi du casse','Fais toutes les banques.',sub('Banques'),nSub('Banques')],
    ['👀','Œil de lynx','Découvre 50 easter eggs.',cat('egg'),50],
    ['🎯','Bras droit de Bret','Abats les 15 cibles de Bret.',sub('Cibles de Bret (chasse)'),15],
    ['🔥','Nettoyeur','Termine toutes les opérations de gangs.',sub('Opérations de gangs'),nSub('Opérations de gangs')]
  ];
}
const nSub = s => P.filter(p => p.sub === s).length;

function sheet() {
  $('sheet').hidden = !view; $('fab').hidden = !!view;
  for (const [b, v, t] of [['bList','list','Liste'],['bFil','fil','Filtres']]) { $(b).setAttribute('aria-pressed', view === v); $(b).textContent = view === v ? 'Carte' : t; }
  if (view === 'list') $('sheet').innerHTML = !shown.length && !st.on.length && !st.fav && !$('q').value.trim() ? '<p class="note">Choisis une catégorie en haut, ou cherche un lieu.</p>' : `<div class="note">${shown.length} lieux${shown.length > 200 ? ', les 200 premiers sont affichés. Utilise la recherche pour préciser.' : ''}</div>` +
    shown.slice(0,200).map(p => `<div class="it${done[p.id] ? ' ok' : ''}"><button class="go" data-go="${esc(p.id)}"><b>${CATS[p.cat].i} ${esc(p.name)}${fav[p.id] ? ' ⭐' : ''}</b><span>${esc(p.desc || p.near || p.sub)}</span></button><button class="tick" data-id="${esc(p.id)}" aria-label="Fait : ${esc(p.name)}" aria-pressed="${!!done[p.id]}">✓</button></div>`).join('');
  if (view === 'def') { const G = goals(); $('sheet').innerHTML = `<button class="btn" id="bBack" style="width:100%">Retour à la carte</button><h2>Défis réussis : ${G.filter(g => g[3] >= g[4]).length} sur ${G.length}</h2>` +
    G.map(([i,n,d,a,t,m]) => `<div class="goal${a >= t ? ' win' : ''}"><div class="gi">${i}</div><div><b>${n}</b><div class="note">${d}</div><div class="gb"><i><b style="width:${Math.min(100, a/t*100)}%"></b></i><span>${a >= t ? 'Réussi !' : a + ' / ' + t}</span></div>${m ? `<div class="note">${m}</div>` : ''}</div></div>`).join(''); }
  if (view === 'add') $('sheet').innerHTML = `<h2>Nouveau point</h2><label class="note" for="aN">Nom</label><input id="aN" class="fld" maxlength="80" placeholder="Par exemple : moto cachée"><label class="note" for="aD">Note</label><textarea id="aD" class="fld" rows="3" maxlength="500" placeholder="Comment y aller, ce qu’il y a…"></textarea><p class="note" id="aM" role="status"></p><div class="two"><button class="btn" id="bBack">Annuler</button><button class="done" id="bAdd">Ajouter</button></div>`;
  if (view === 'fil') $('sheet').innerHTML = `<button class="btn" id="bShare" style="width:100%">Partager le guide</button><div id="share" class="note" role="status"></div><p class="note">Pour ajouter ton propre point, garde le doigt appuyé sur la carte.</p><label class="opt"><input type="checkbox" id="hide" ${st.hide ? 'checked' : ''}>Masquer ce qui est fait</label>` +
    Object.entries(CATS).filter(([k]) => nCat[k]).map(([k,c]) => `<h2>${c.i} ${c.n}</h2>` + [...new Set(P.filter(p => p.cat === k).map(p => p.sub))].map(s => { const a = P.filter(p => p.sub === s);
      return `<label class="opt"><input type="checkbox" data-sub="${esc(s)}" data-c="${k}" ${st.on.includes(k) && !st.off.includes(s) ? 'checked' : ''}>${esc(s)}<span>${a.filter(p => done[p.id]).length} / ${a.length}</span></label>`; }).join('')).join('') +
    '<h2>Sauvegarder ma progression</h2><p class="note">Copie ce texte pour garder tes coches, tes favoris et tes points, ou les passer sur un autre téléphone. Pour les récupérer, colle-le ici puis touche Restaurer.</p><textarea id="code" class="fld" rows="3" aria-label="Texte de sauvegarde"></textarea><div class="two"><button class="btn" id="bCopy">Copier</button><button class="btn" id="bRest">Restaurer</button></div><p class="note" id="msg" role="status"></p>' +
    '<p class="note">Lieux relevés par la communauté : quelques positions peuvent être approximatives. Projet de fan, non affilié à Rockstar Games.</p>';
}
function draw() {
  compute(); save('gta6filtres', {hide:st.hide});
  $('hint').hidden = !!(st.on.length || st.fav || $('q').value.trim());
  index = new Supercluster({radius:46, extent:1024, minZoom:0, maxZoom:5}).load(shown.map(feat));
  layer.clearLayers(); onMap.clear(); paint(); chips(); sheet();
}
function toggle(id) {
  const won = new Set(goals().filter(g => g[3] >= g[4]).map(g => g[1]));
  if (done[id]) delete done[id]; else done[id] = 1;
  save('gta6done', done); map.closePopup(); refresh(byId.get(id));
  const g = goals().find(g => g[3] >= g[4] && !won.has(g[1])); if (g) toast(`${g[0]} Défi réussi : ${g[1]} !`);
  if (st.hide) return draw();
  chips();
  const b = document.querySelector(`.tick[data-id="${CSS.escape(id)}"]`);
  if (b) { b.parentNode.classList.toggle('ok', !!done[id]); b.setAttribute('aria-pressed', !!done[id]); }
}
let tt; function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3500); }
let at; map.on('contextmenu', e => { at = {x:+e.latlng.lng.toFixed(1), y:+(-e.latlng.lat).toFixed(1)}; if (at.x < 0 || at.y < 0 || at.x > 1024 || at.y > 1024) return; map.closePopup(); view = 'add'; sheet(); $('sheet').scrollTop = 0; });

function restore(t) {
  let j; try { j = JSON.parse(t); } catch { j = null; }
  if (!j || typeof j !== 'object') j = {d:t.split(/\s+/)};   // ancien format
  const A = v => Array.isArray(v) ? v : [];
  const pts = A(j.m).filter(m => m && /^moi-\w+$/.test(m.id) && Number.isFinite(m.x) && Number.isFinite(m.y) && !mine.some(o => o.id === m.id)).map(m => ({id:m.id, x:m.x, y:m.y, name:String(m.name).slice(0,80), desc:String(m.desc || '').slice(0,500)}));
  if (pts.length) setMine([...mine, ...pts]);
  const d = A(j.d).filter(i => byId.has(i)), f = A(j.f).filter(i => byId.has(i));
  d.forEach(i => done[i] = 1); f.forEach(i => fav[i] = 1); save('gta6done', done); save('gta6fav', fav);
  draw();
  $('msg').textContent = d.length + f.length + pts.length ? `Récupéré : ${d.length} lieux cochés, ${f.length} favoris, ${pts.length} points perso.` : 'Aucun lieu reconnu dans ce texte.';
}
const go = v => { view = view === v ? '' : v; sheet(); $('sheet').scrollTop = 0; };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.id) toggle(d.id);
  else if (d.fav) { const p = byId.get(d.fav); if (fav[p.id]) delete fav[p.id]; else fav[p.id] = 1; save('gta6fav', fav); b.textContent = fav[p.id] ? '★' : '☆'; b.setAttribute('aria-pressed', !!fav[p.id]); if (st.fav) { draw(); } else { refresh(p); chips(); } }
  else if (d.del) { map.closePopup(); delete done[d.del]; delete fav[d.del]; save('gta6done', done); save('gta6fav', fav); setMine(mine.filter(m => m.id !== d.del)); draw(); toast('Point supprimé'); }
  else if (d.go) show(byId.get(d.go));
  else if (d.next) { const a = byId.get(d.next);
    const n = P.filter(p => p.cat === a.cat && (a.cat === 'super' || p.sub === a.sub) && p !== a && !done[p.id]).sort((p,q) => Math.hypot(p.x-a.x,p.y-a.y) - Math.hypot(q.x-a.x,q.y-a.y))[0];
    if (n) show(n); else b.textContent = 'Tout est fait !'; }
  else if (d.k) { const k = d.k, i = st.on.indexOf(k), free = () => { st.off = st.off.filter(s => !P.some(p => p.cat === k && p.sub === s)); };
    // 1er appui : affiche la catégorie et ouvre ses sous-catégories. 2e appui : l'enlève.
    if (st.fav || i < 0) { st.fav = false; if (i < 0) { st.on.push(k); free(); } open = k; }
    else if (open !== k && subs(k).length > 1) open = k;
    else { st.on.splice(i,1); free(); if (open === k) open = ''; }
    if (k === 'moi' && !mine.length) toast('Garde le doigt appuyé sur la carte pour ajouter un point');
    draw(); }
  else if (b.classList.contains('sub')) { const all = subs(open).map(s => s[0]), sel = all.filter(s => !st.off.includes(s)); let n;
    if (!d.s) n = all; else if (sel.length === all.length) n = [d.s]; else n = sel.includes(d.s) ? sel.filter(s => s !== d.s) : [...sel, d.s];
    if (!n.length) n = all;
    st.off = st.off.filter(s => !all.includes(s)).concat(all.filter(s => !n.includes(s))); draw(); }
  else if (b.id === 'bFav') { st.fav = !st.fav; if (st.fav) open = ''; if (st.fav && !Object.keys(fav).length) toast('Touche ☆ sur une fiche pour l’ajouter ici'); draw(); }
  else if (b.id === 'bList') go('list');
  else if (b.id === 'bFil') go('fil');
  else if (b.id === 'bDef') go('def');
  else if (b.id === 'bBack') { view = ''; sheet(); }
  else if (b.id === 'bRnd') { const a = (shown.length ? shown : P.filter(p => p.cat !== 'lieu')).filter(p => !done[p.id]); if (a.length) show(a[Math.floor(Math.random() * a.length)]); else toast('Rien à proposer avec ces filtres'); }
  else if (b.id === 'bAdd') { const n = $('aN').value.trim(); if (!n) { $('aM').textContent = 'Donne un nom à ton point.'; $('aN').focus(); return; }
    const m = {id:'moi-' + Date.now().toString(36), x:at.x, y:at.y, name:n, desc:$('aD').value.trim()};
    const ok = setMine([...mine, m]); if (!st.on.includes('moi')) st.on.push('moi'); st.off = st.off.filter(s => s !== 'Mes points'); st.fav = false; $('q').value = ''; draw(); show(byId.get(m.id)); if (!ok) toast('Ce navigateur ne garde pas les données : le point sera perdu'); }
  else if (b.id === 'bShare') { const url = location.origin + location.pathname, q = qrcode(0, 'M'); q.addData(url); q.make();
    $('share').innerHTML = '<p>Fais scanner ce code avec l’appareil photo de l’autre téléphone :</p><img src="' + q.createDataURL(8, 32) + '" alt="QR code du guide" width="220" height="220" style="display:block;margin:0 auto;border-radius:12px"><p style="overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">' + esc(url) + '</p>';
    if (navigator.share) navigator.share({title:'Guide GTA 6', url}).catch(() => {}); }
  else if (b.id === 'bCopy') { const t = $('code'); t.value = JSON.stringify({d:Object.keys(done), f:Object.keys(fav), m:mine}); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => $('msg').textContent = 'Copié. Garde ce texte dans tes notes.', () => $('msg').textContent = 'Copie le texte ci-dessus à la main.'); }
  else if (b.id === 'bRest') restore($('code').value.trim());
});
$('sheet').addEventListener('change', e => {
  const t = e.target, y = $('sheet').scrollTop; if (t.type !== 'checkbox') return;
  if (t.id === 'hide') st.hide = t.checked;
  else { const s = t.dataset.sub, k = t.dataset.c, all = [...new Set(P.filter(p => p.cat === k).map(p => p.sub))]; st.fav = false;
    if (t.checked && !st.on.includes(k)) { st.on.push(k); st.off.push(...all); }
    st.off = st.off.filter(o => o !== s); if (!t.checked) st.off.push(s);
    if (all.every(o => st.off.includes(o))) { st.on = st.on.filter(o => o !== k); st.off = st.off.filter(o => !all.includes(o)); } }
  if (!st.on.includes(open)) open = '';
  draw(); $('sheet').scrollTop = y;
});
let to; $('q').addEventListener('input', () => { clearTimeout(to); to = setTimeout(draw, 200); });
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.target.blur(); view = 'list'; clearTimeout(to); draw(); } });
draw();
// Les descriptions arrivent juste après la carte.
fetch('details.json').then(r => r.ok ? r.json() : Promise.reject()).then(d => {
  d.forEach(([desc,area,near,page], i) => { Object.assign(P[i], {desc,area,near,page}); P[i].s = null; });
  if ($('q').value) draw(); else if (view === 'list' || view === 'def') sheet();
}).catch(() => toast('Les descriptions n’ont pas pu être chargées'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
