'use strict';
/* EnerGeo · visor multiciudad (v3) · dos pestañas: reproducción y evaluación geoespacial (Fase III) y aplicación EnerGeo (Tunja)
   Tunja: resultado EnerGeo, ráster de 25 m (data.js), regla de percentiles 30/62/85/95 con empate hacia arriba.
   Bogotá, Medellín, Cali, Barranquilla y Cartagena: reproducción del modelo de la Fase III (tesis),
   celdas de 250 m (ciudades/*.js), clasificación por posición 29,39/61,81/84,23/94,50 % con desempate por CELL_ID. */
const $ = id => document.getElementById(id);
const fmt = (n, d = 0) => n.toLocaleString('es-CO', { minimumFractionDigits: d, maximumFractionDigits: d });
const dec8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const dec32 = s => new Int32Array(dec8(s).buffer);
const LABELS = ['Muy bajo', 'Bajo', 'Medio', 'Alto', 'Muy alto'];
const COLORS = ['#F7F3E2', '#FBD98B', '#F79E56', '#E85B3A', '#9E2A1B'];
const RGB = COLORS.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
const VAR_NAMES = { R_uso: 'Uso del suelo', R_ene: 'Consumo energético', R_gas: 'Consumo de gas', R_emis: 'Emisiones GEI', R_agua: 'Distancia al agua', R_terr: 'Área de terreno' };
const VARS_ESC = { SIN: ['R_uso', 'R_ene', 'R_gas', 'R_agua', 'R_terr'], CON: ['R_uso', 'R_ene', 'R_gas', 'R_emis', 'R_agua', 'R_terr'] };
const CIUDADES = [
  { id: 'bogota', nombre: 'Bogotá D.C.' }, { id: 'medellin', nombre: 'Medellín' }, { id: 'cali', nombre: 'Cali' },
  { id: 'barranquilla', nombre: 'Barranquilla' }, { id: 'cartagena', nombre: 'Cartagena' }, { id: 'monteria', nombre: 'Montería · evaluación' }];
const MODOS = {
  validacion: { intro: 'El modelo de zonas potenciales de la Fase III del Programa Distritos Energéticos se reprodujo en ArcGIS Pro en cinco ciudades, con los escenarios con y sin GEI, y se evaluó qué tan estable es. Montería se incluyó en la evaluación de productos institucionales, pero su mapa no pudo reproducirse de manera independiente por disponibilidad limitada de datos de origen. Responde si el modelo se puede reproducir y de qué depende. Las categorías son relativas a cada ciudad y no se comparan con las de Tunja, que usan otra regla de clasificación.' },
  aplicacion: { intro: 'Tunja, ciudad que no estaba en el Programa, procesada desde datos abiertos (catastro IDEEP y consumo SUI) con la herramienta EnerGeo y malla de 25 m. Responde si el procedimiento se transfiere a una ciudad nueva. La herramienta se verificó contra ArcGIS Pro: el 96,7 % de las celdas prioritarias de ArcGIS también lo son en EnerGeo.' } };
let modo = 'validacion', ultimaCiudad = 'bogota', versionCarga = 0;
const ATR_TUNJA = 'Datos base: Alcaldía de Tunja (IDEEP, datos abiertos) · consumo: SUI · procesamiento: EnerGeo';
const ATR_FASE3 = 'Reproducción del modelo: J. A. Huertas López (2026) · variables por celda: Programa Distritos Energéticos, Fase III (ONUDI–MinAmbiente)';

/* Resultados de validación ya obtenidos en la tesis (no se recalculan en el visor).
   Fuentes: reproducción ArcGIS Pro vs capas oficiales (Zonas_DE_<Ciudad> vs REF_ZONAS, 1 dic 2026);
   monografía: Tablas 28 (escenarios), 30 (reconstrucción), 31 (empates), 34 (sensibilidad ±5–15 %),
   37 (redundancia), 49 (resolución, exploratoria), 50 (ausencia de insumos, CON GEI);
   Calibración y sensibilidad en Cartagena (4 dic 2026). */
const VALIDACION = {
  bogota:       { rep: { SIN: [5831, 5921], CON: [5828, 5921] }, rec: { SIN: '100,00 % (con la regla «Desarrollo»)', CON: '99,44 % (con la regla «Desarrollo»)' },
                  esc: { k: 0.622, j4: 0.628, cambio: 28.64 }, sens: { CON: [36, 2.33, 5.71, 0.925, 80.8], SIN: [30, 1.74, 4.58, 0.940, 85.5] },
                  aus: { mayor: ['Índice de demanda (uso)', 36.0], menor: ['Gas', 11.5] }, eg: 0.90, res: [0.78, 0.45], emp: [5.69, 0.907] },
  medellin:     { rep: { SIN: [3814, 3885], CON: [3828, 3885] }, rec: { SIN: '100,00 %', CON: '99,36 %' },
                  esc: { k: 0.737, j4: 0.714, cambio: 19.64 }, sens: { CON: [36, 1.24, 3.76, 0.950, 90.7], SIN: [30, 1.59, 5.77, 0.923, 74.1] },
                  aus: { mayor: ['Emisiones GEI', 20.3], menor: ['Gas', 3.2] }, eg: 0.99, res: [0.72, 0.52], emp: [6.51, 0.990] },
  cali:         { rep: { SIN: [1977, 1999], CON: [1972, 1999] }, rec: { SIN: '100,00 %', CON: '99,45 %' },
                  esc: { k: 0.611, j4: 0.585, cambio: 28.91 }, sens: { CON: [36, 1.57, 4.95, 0.933, 80.1], SIN: [30, 1.63, 4.85, 0.935, 83.2] },
                  aus: { mayor: ['Emisiones GEI', 27.3], menor: ['Gas', 8.6] }, eg: 0.96, res: [0.80, 0.52], emp: [7.40, 0.933] },
  barranquilla: { rep: { SIN: [1750, 1768], CON: [1738, 1768] }, rec: { SIN: '100,00 %', CON: '99,49 %' },
                  esc: { k: 0.708, j4: 0.747, cambio: 21.72 }, sens: { CON: [36, 1.88, 4.41, 0.941, 93.1], SIN: [30, 1.76, 3.90, 0.948, 95.7] },
                  aus: { mayor: ['Emisiones GEI', 21.5], menor: ['Gas', 7.1] }, eg: 0.95, res: [0.88, 0.68], emp: [7.35, 0.967] },
  cartagena:    { rep: { SIN: [2312, 2507], CON: [2260, 2507] }, rec: { SIN: '98,7 % con el vector 30/30/20/10/10 (uso/energía/gas/agua/terreno)', CON: '100 % con el vector aplicado 25/25/15/10/15/10 (uso/energía/gas/emisiones/agua/terreno)' },
                  esc: { k: 0.856, j4: 0.893, cambio: 10.69 }, sens: { CON: [36, 2.01, 4.11, 0.945, 87.2], SIN: null },
                  aus: { mayor: ['Índice de demanda (uso)', 24.9], menor: ['Gas', 5.2] }, eg: 0.64, res: [0.77, 0.55], emp: [17.11, 1.000],
                  cal: true }
};

/* ---------- mapa base ---------- */
const map = L.map('map', { preferCanvas: true }).setView([5.54, -73.36], 13);
const blank = L.layerGroup();
const tile = (path, attr) => L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/' + path + '/MapServer/tile/{z}/{y}/{x}', { attribution: attr, maxNativeZoom: 19, maxZoom: 20 });
const sat = tile('World_Imagery', 'Esri, Vantor, Earthstar Geographics, GIS User Community'),
  topo = tile('World_Topo_Map', 'Esri, HERE, Garmin, USGS, GIS User Community'),
  street = tile('World_Street_Map', 'Esri, HERE, Garmin, OpenStreetMap contributors, GIS User Community'),
  gray = tile('Canvas/World_Light_Gray_Base', 'Esri, HERE, Garmin, OpenStreetMap contributors, GIS User Community');
topo.addTo(map);
const ref = L.layerGroup().addTo(map);
map.createPane('placeLabels'); map.getPane('placeLabels').style.zIndex = 650; map.getPane('placeLabels').style.pointerEvents = 'none';
L.control.layers({ 'Gris local (sin servicios)': blank, 'Esri Gris claro': gray, 'Esri Satélite': sat, 'Esri Topográfico': topo, 'Esri Calles': street }, { 'Nombres de barrios (Tunja)': ref }).addTo(map);
for (const p of [sat, topo, street, gray]) p.on('tileerror', () => { if (map.hasLayer(p)) $('basemap-status').textContent = 'Algunas teselas del mapa base no están disponibles.'; });
map.on('baselayerchange', e => { $('basemap-status').textContent = e.layer === blank ? 'Fondo local.' : 'Mapa externo · sujeto a disponibilidad y condiciones del proveedor.'; });
L.control.scale({ imperial: false }).addTo(map);
const renderer = L.canvas({ padding: 0.3 });

/* ---------- estado ---------- */
let city = null;        // conjunto de datos activo (normalizado)
let esc = 'SIN';        // escenario de las ciudades de la Fase III
let weights = {};       // pesos en %
let current = null;     // clases actuales (Uint8Array, 0 = sin dato)
let scores = null;      // índice por celda (Float64Array)
let counts = [];
let overlay = null, cellLayer = null, polys = [];
let attrActual = '';

function setAttr(t) { if (attrActual) map.attributionControl.removeAttribution(attrActual); attrActual = t; map.attributionControl.addAttribution(t); }

/* ---------- carga de datos ---------- */
const cache = {};
function cargarScript(src) { return new Promise((ok, err) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => err(new Error('No se pudo cargar ' + src)); document.head.appendChild(s); }); }

function normTunja() {
  const D = window.ENERGEO_DATA, keys = ['R_uso', 'R_ene', 'R_agua', 'R_terr'];
  const names = { R_uso: 'Aptitud del suelo', R_ene: 'Consumo energético', R_agua: 'Distancia al agua', R_terr: 'Cobertura de terrenos' };
  const vars = {}; keys.forEach((k, i) => vars[k] = dec8(D.classes[i]));
  return { id: 'tunja', tipo: 'raster', nombre: 'Tunja', region: 'Boyacá', celda: 25, area: 625, D, vars, names,
    official: dec8(D.official), idx: new Int32Array(dec8(D.index).buffer), n: dec8(D.official).length,
    pesos: { SIN: { R_uso: 45, R_ene: 30, R_agua: 15, R_terr: 10 } }, vars_esc: { SIN: keys }, bounds: D.bounds };
}
function normFase3(C) {
  const vars = {}; for (const k in C.vars) vars[k] = dec8(C.vars[k]);
  return { id: C.id, tipo: 'celdas', nombre: C.nombre, region: 'Fase III', celda: Math.round(C.celda_m), area: C.celda_m * C.celda_m,
    n: C.n, vars, names: VAR_NAMES, corners: dec32(C.corners), cid: dec32(C.cid), especial: dec8(C.especial), n_especial: C.n_especial,
    orig: { SIN: dec8(C.orig.SIN), CON: dec8(C.orig.CON) }, pesos: C.pesos, vars_esc: VARS_ESC, bounds: C.bounds };
}
async function obtener(id) {
  if (cache[id]) return cache[id];
  if (id === 'tunja') { if (!window.ENERGEO_DATA) await cargarScript('data.js'); if (!window.ENERGEO_PLACES) await cargarScript('places.js').catch(() => {}); cache[id] = normTunja(); }
  else { if (!(window.ENERGEO_CITIES && window.ENERGEO_CITIES[id])) await cargarScript('ciudades/' + id + '.js'); cache[id] = normFase3(window.ENERGEO_CITIES[id]); }
  return cache[id];
}

/* ---------- cálculo ---------- */
const varsActivas = () => city.vars_esc[city.tipo === 'raster' ? 'SIN' : esc];
function indice(w) {
  const keys = varsActivas(), n = city.n, s = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let x = 0, ok = true;
    for (const k of keys) { const wk = w[k] || 0; if (!wk) continue; const v = city.vars[k][i]; if (!v) { ok = false; break; } x += wk / 100 * v; }
    s[i] = ok ? x : NaN;
  }
  return s;
}
/* Tunja (EnerGeo): percentiles 30/62/85/95 por interpolación lineal; un puntaje igual al corte sube de clase. */
function clasesPercentil(s) {
  const v = Array.from(s).filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const cuts = [30, 62, 85, 95].map(p => { const k = (v.length - 1) * p / 100, i = Math.floor(k), f = k - i; return v[i] + (v[Math.min(i + 1, v.length - 1)] - v[i]) * f; });
  return { cls: Uint8Array.from(s, x => Number.isFinite(x) ? 1 + cuts.filter(c => x >= c).length : 0), nota: 'cortes del índice: ' + cuts.map(x => fmt(x, 2)).join(' / ') };
}
/* Fase III (script 2A de la tesis): posición acumulada (pos + 0,5)/n frente a 29,39/61,81/84,23/94,50 %,
   desempate por CELL_ID; celdas especiales (Bogotá, "Desarrollo") fijas en Alto. */
function clasesPosicion(s) {
  const P = [0.2939, 0.6181, 0.8423, 0.9450], ids = [];
  for (let i = 0; i < s.length; i++) if (Number.isFinite(s[i])) ids.push(i);
  ids.sort((a, b) => (s[a] - s[b]) || (city.cid[a] - city.cid[b]));
  const cls = new Uint8Array(s.length), n = ids.length;
  ids.forEach((i, pos) => { const f = (pos + 0.5) / n; let r = 1; for (const b of P) if (f > b) r++; cls[i] = Math.min(r, 5); });
  let forz = 0; for (let i = 0; i < s.length; i++) if (city.especial[i] && cls[i]) { cls[i] = 4; forz++; }
  return { cls, nota: 'clasificación por posición 29,39 / 61,81 / 84,23 / 94,50 %' + (forz ? ' · ' + fmt(forz) + ' celdas especiales en Alto' : '') };
}

/* ---------- dibujo ---------- */
function limpiarCapas() {
  if (overlay) { map.removeLayer(overlay); overlay = null; }
  if (cellLayer) { map.removeLayer(cellLayer); cellLayer = null; polys = []; }
  ref.clearLayers();
}
function capaVisible() { const v = $('layer').value; return v === 'final' ? current : city.vars[v]; }
function render() {
  const arr = capaVisible(), op = +$('opacity').value / 100;
  if (city.tipo === 'raster') {
    const D = city.D, cv = document.createElement('canvas'); cv.width = D.displayWidth; cv.height = D.displayHeight;
    const ctx = cv.getContext('2d'), im = ctx.createImageData(cv.width, cv.height);
    for (let i = 0; i < city.idx.length; i++) { const v = city.idx[i] ? arr[city.idx[i] - 1] : 0; if (v) im.data.set([...RGB[v - 1], 255], i * 4); }
    ctx.putImageData(im, 0, 0);
    if (!overlay) overlay = L.imageOverlay(cv.toDataURL(), D.bounds, { opacity: op }).addTo(map); else overlay.setUrl(cv.toDataURL());
  } else {
    if (!cellLayer) {
      cellLayer = L.layerGroup(); const c = city.corners;
      for (let i = 0; i < city.n; i++) {
        const o = i * 8, ll = [[c[o] / 1e6, c[o + 1] / 1e6], [c[o + 2] / 1e6, c[o + 3] / 1e6], [c[o + 4] / 1e6, c[o + 5] / 1e6], [c[o + 6] / 1e6, c[o + 7] / 1e6]];
        const p = L.polygon(ll, { renderer, weight: 0.3, color: '#ffffff', fillOpacity: op });
        p.on('click', () => consulta(i)); polys.push(p); cellLayer.addLayer(p);
      }
      cellLayer.addTo(map);
    }
    for (let i = 0; i < city.n; i++) { const v = arr[i]; polys[i].setStyle({ fillColor: v ? COLORS[v - 1] : '#cccccc', fillOpacity: v ? op : 0, opacity: v ? 0.6 : 0 }); }
  }
  const final = $('layer').value === 'final';
  $('legend').innerHTML = '<b>' + (final ? 'Potencial energético' : 'Clase reclasificada') + '</b><br>' + LABELS.map((n, i) => `<div><span class="swatch" style="background:${COLORS[i]}"></span>${final ? n : 'Clase ' + (i + 1)}</div>`).join('');
}
function drawNames() {
  ref.clearLayers(); if (!city || city.id !== 'tunja' || !window.ENERGEO_PLACES || !map.hasLayer(ref)) return;
  const used = [];
  for (const [lat, lon, name] of window.ENERGEO_PLACES) {
    if (!map.getBounds().contains([lat, lon])) continue;
    const pt = map.latLngToContainerPoint([lat, lon]), w = Math.max(64, name.length * 6);
    if (used.some(q => Math.abs(pt.x - q.x) < (w + q.w) / 2 + 8 && Math.abs(pt.y - q.y) < 24)) continue;
    used.push({ x: pt.x, y: pt.y, w });
    const t = document.createElement('span'); t.textContent = name;
    L.marker([lat, lon], { pane: 'placeLabels', interactive: false, keyboard: false, icon: L.divIcon({ className: 'place-label', html: t, iconSize: [w, 18], iconAnchor: [w / 2, 9] }) }).addTo(ref);
  }
}
map.on('moveend zoomend overlayadd', drawNames);

/* ---------- estadísticas y consulta ---------- */
function stats() {
  counts = [0, 0, 0, 0, 0]; let sum = 0, n = 0;
  for (let i = 0; i < current.length; i++) if (current[i]) { counts[current[i] - 1]++; n++; if (Number.isFinite(scores[i])) sum += scores[i]; }
  $('valid').textContent = fmt(n);
  $('priority').textContent = fmt(100 * (counts[3] + counts[4]) / n, 2) + ' %';
  $('mean').textContent = fmt(sum / n, 3);
  const mx = Math.max(...counts);
  $('bars').innerHTML = counts.map((c, i) => `<div class="barline"><span>${LABELS[i]}</span><div class="bar" style="background:${COLORS[i]};width:${100 * c / mx}%"></div><span>${fmt(c)} · ${fmt(100 * c / n, 2)}%</span></div>`).join('');
}
function consulta(i) {
  if (i < 0 || !current[i]) { $('pixel').textContent = 'Sin potencial válido en este punto.'; return; }
  $('pixel').textContent = LABELS[current[i] - 1] + ' · índice ' + fmt(scores[i], 3) + ' · ' + varsActivas().map(k => city.names[k] + ': ' + (city.vars[k][i] || 'Sin dato')).join(' · ') + (city.especial && city.especial[i] ? ' · celda especial (Desarrollo)' : '');
}
map.on('click', e => {
  if (!city || city.tipo !== 'raster') return;
  const D = city.D, p = map.options.crs.project(e.latlng), sw = map.options.crs.project(L.latLng(D.bounds[0])), ne = map.options.crs.project(L.latLng(D.bounds[1]));
  const x = Math.floor((p.x - sw.x) / (ne.x - sw.x) * D.displayWidth), y = Math.floor((ne.y - p.y) / (ne.y - sw.y) * D.displayHeight);
  if (x < 0 || y < 0 || x >= D.displayWidth || y >= D.displayHeight) return;
  consulta(city.idx[y * D.displayWidth + x] - 1);
});


/* ---------- panel de resultados de validación / verificación ---------- */
const pct = (a, b) => fmt(100 * a / b, 2) + ' %';
function fila(t, v, n) { return `<tr><th>${t}</th><td>${v}</td>${n !== undefined ? `<td>${n}</td>` : ''}</tr>`; }
function panelValidacion() {
  const el = $('valpanel');
  if (city.tipo === 'raster') {
    el.innerHTML = `<h3>Verificación de la herramienta: EnerGeo frente a ArcGIS Pro (Tunja, 25 m)</h3>
      <p class="muted">Mismo procedimiento ejecutado en las dos herramientas y comparado celda a celda (20.252 celdas comunes). Las mallas coinciden porque ambas se anclan a múltiplos de 25 m en EPSG:9377.</p>
      <table class="vt"><thead><tr><th>Indicador</th><th>Universos distintos</th><th>Mismo universo</th></tr></thead><tbody>
      ${fila('Celdas prioritarias de ArcGIS que también lo son en EnerGeo', '3.112 de 3.219 (96,7 %)', '—')}
      ${fila('Misma categoría final', '45,5 %', '71,9 %')}
      ${fila('A ±1 categoría', '97,9 %', '99,7 %')}
      ${fila('κ de Cohen', '0,292', '0,622')}
      ${fila('κ ponderado lineal', '0,562', '0,773')}
      ${fila('IoU de las zonas prioritarias', '0,622', '0,665')}</tbody></table>
      <p class="muted">Universos distintos: ArcGIS calcula los cortes solo con las celdas con construcción (20.255) y EnerGeo con todas las celdas válidas del perímetro (33.936). Con el mismo universo, la correlación de Spearman entre los índices es 0,94. Con los pesos 45/30/15/10, el visor reproduce las 33.936 categorías publicadas por EnerGeo.</p>`;
    return;
  }
  const v = VALIDACION[city.id]; if (!v) { el.innerHTML = ''; return; }
  const s = e => v.sens[e] ? `${fmt(v.sens[e][1], 2)} % medio · ${fmt(v.sens[e][2], 2)} % máx. · κ mín. ${fmt(v.sens[e][3], 3)} · núcleo persistente ${fmt(v.sens[e][4], 1)} %` : 'Exploratorio (fuera del conjunto principal)';
  let h = `<h3>Resultados de la reproducción y evaluación en ${city.nombre}</h3>
    <p class="muted">Resultados obtenidos en la tesis sobre los mapas de la Fase III; el visor los muestra, no los recalcula.</p>
    <table class="vt"><thead><tr><th>Prueba</th><th>Sin GEI</th><th>Con GEI</th></tr></thead><tbody>
    ${fila('Reproducción en ArcGIS Pro: celdas que coinciden con el mapa oficial', fmt(v.rep.SIN[0]) + ' de ' + fmt(v.rep.SIN[1]) + ' (' + pct(v.rep.SIN[0], v.rep.SIN[1]) + ')', fmt(v.rep.CON[0]) + ' de ' + fmt(v.rep.CON[1]) + ' (' + pct(v.rep.CON[0], v.rep.CON[1]) + ')')}
    ${fila(v.cal ? 'Con los pesos calibrados de Cartagena' : 'Con la regla de empates documentada (el empate sube de clase)', v.rec.SIN, v.rec.CON)}
    ${fila('Sensibilidad de los pesos (±5, ±10 y ±15 %): celdas que cambian', s('SIN'), s('CON'))}
    </tbody></table>
    <table class="vt"><thead><tr><th>Prueba</th><th colspan="2">Resultado</th></tr></thead><tbody>
    ${fila('Cambio entre escenarios sin y con GEI', `${fmt(v.esc.cambio, 2)} % de las celdas · κ ${fmt(v.esc.k, 3)} · Jaccard de Alto–Muy alto ${fmt(v.esc.j4, 3)}`)}
    ${fila('Quitar un insumo (con GEI)', `más influyente: ${v.aus.mayor[0]} (${fmt(v.aus.mayor[1], 1)} % cambia) · menos: ${v.aus.menor[0]} (${fmt(v.aus.menor[1], 1)} %)`)}
    ${fila('Redundancia energía–gas (Spearman)', 'ρ = ' + fmt(v.eg, 2) + (v.eg >= 0.7 ? ' · alta' : ' · moderada'))}
    ${fila('Empates en la reclasificación (con GEI)', `${fmt(v.emp[0], 2)} % de las celdas cambian si los valores iguales reciben la misma clase · Jaccard ${fmt(v.emp[1], 3)}`)}
    ${fila('Resolución (exploratorio): IoU de Alto–Muy alto frente a 250 m', `100 m: ${fmt(v.res[0], 2)} · 500 m: ${fmt(v.res[1], 2)}`)}
    </tbody></table>`;
  if (v.cal) h += `<h3>Pulido del modelo en Cartagena</h3>
    <table class="vt"><tbody>
    ${fila('Calibración con GEI', 'Memoria Técnica 90,7 % · anexo de Cartagena 92,2 % · vector aplicado 25/25/15/10/15/10 (uso/energía/gas/emisiones/agua/terreno): 100 % (puntaje idéntico al oficial)')}
    ${fila('Calibración sin GEI', 'búsqueda de pesos al 1 %: 30/30/20/10/10 (uso/energía/gas/agua/terreno) reproduce el 98,7 %')}
    ${fila('Quitar cada variable (con / sin GEI)', 'energía 26,7 / 30,1 % · uso 21,6 / 26,2 % · agua 18,7 / 11,6 % · terreno 10,6 / 11,7 % · gas 8,6 / 13,8 % · emisiones 7,5 % / —')}
    ${fila('Quitar variables una tras otra', 'con 4 variables cambia ≈11 %; con 2 (uso y energía) 25–28 %; con 1, más del 55 %')}
    ${fila('Mover cada peso ±25 % (110 ensayos)', 'ninguno cambia más del 6,7 % de las celdas; κ ≥ 0,91')}
    ${fila('Zonas prioritarias robustas', '278 de 378 celdas con GEI y 250 de 398 sin GEI siguen en Alto o Muy alto en todos los ensayos; 236 en los dos escenarios')}
    </tbody></table>
    <p class="muted">El mapa de esta pestaña es la reproducción con los pesos de la Memoria Técnica; por eso coincide con el oficial en el 90–92 %. Los pesos calibrados se pueden escribir en la ponderación para explorar el mapa con ellos, con la regla de clasificación del visor.</p>`;
  h += `<p class="muted">Fuentes: reproducción en ArcGIS Pro comparada celda a celda con las capas oficiales; monografía, tablas 28, 30, 31, 34, 37, 49 y 50${v.cal ? '; informe de calibración y sensibilidad en Cartagena' : ''}.</p>`;
  el.innerHTML = h;
}

/* ---------- controles ---------- */
function controles() {
  const keys = varsActivas();
  $('layer').innerHTML = '<option value="final">Potencial energético</option>' + keys.map(k => `<option value="${k}">${city.names[k]}</option>`).join('');
  $('weights').innerHTML = keys.map(k => `<label class="weight">${city.names[k]}<input aria-label="${city.names[k]}" type="number" min="0" max="100" step="0.5" value="${weights[k]}" data-k="${k}"></label>`).join('');
  $('weights').querySelectorAll('input').forEach(e => e.oninput = validar);
  validar();
}
function validar() {
  const ins = [...$('weights').querySelectorAll('input')], v = ins.map(e => e.value === '' ? NaN : Number(e.value)), s = v.reduce((a, b) => a + b, 0);
  $('total').textContent = Number.isFinite(s) ? fmt(s, 1) + ' %' : '—';
  $('run').disabled = !(v.every(x => Number.isFinite(x) && x >= 0 && x <= 100 && Math.abs(x * 2 - Math.round(x * 2)) < 1e-9) && Math.abs(s - 100) < 1e-6);
  const w = {}; ins.forEach((e, i) => w[e.dataset.k] = v[i]); return w;
}
function original() {
  weights = { ...city.pesos[city.tipo === 'raster' ? 'SIN' : esc] };
  scores = indice(weights);
  current = city.tipo === 'raster' ? city.official : city.orig[esc];
  $('status').textContent = city.tipo === 'raster' ? 'Resultado original exportado por EnerGeo.' : 'Resultado original de la reproducción (' + (esc === 'CON' ? 'con' : 'sin') + ' GEI).';
}
function encabezado() {
  const f3 = city.tipo === 'celdas';
  $('city-title').textContent = f3 ? 'Reproducción y evaluación geoespacial · Fase III' : 'Aplicación EnerGeo · Tunja';
  $('city-eyebrow').textContent = f3 ? city.nombre.toUpperCase() : 'TUNJA, BOYACÁ · CIUDAD NUEVA CON DATOS ABIERTOS';
  $('city-tag').textContent = f3 ? (esc === 'CON' ? 'Escenario con GEI' : 'Escenario sin GEI') : 'Demostración pública';
  $('res').textContent = city.celda + ' m';
  $('valid-label').textContent = f3 ? 'Celdas válidas' : 'Píxeles válidos';
  $('esc-wrap').style.display = f3 ? '' : 'none';
  $('panel-title').textContent = f3 ? city.nombre : 'Caso Tunja';
  $('city-note').textContent = f3
    ? 'Celdas de ' + city.celda + ' m. Variables reclasificadas de 1 a 5; índice = suma ponderada; categorías por posición acumulada (29,39 / 61,81 / 84,23 / 94,50 %), con desempate por identificador de celda' + (city.n_especial ? '; las ' + fmt(city.n_especial) + ' celdas marcadas como «Desarrollo» se fijan en Alto' : '') + '. Pesos iniciales: Memoria Técnica de la Fase III.'
    : 'Malla de 25 m procesada con EnerGeo. Pesos iniciales: uso 45 %, energía 30 %, agua 15 %, terreno 10 %. Percentiles 30/62/85/95; un puntaje igual al corte sube de clase.';
  setAttr(f3 ? ATR_FASE3 : ATR_TUNJA);
}
async function cambiarCiudad(id) {
  const version = ++versionCarga;
  $('status').textContent = 'Cargando…';
  let loaded;
  try { loaded = await obtener(id); } catch (e) { if(version === versionCarga) $('status').textContent = e.message; return; }
  if (version !== versionCarga) return;
  city = loaded;
  limpiarCapas(); map.invalidateSize(); original(); encabezado(); controles();
  map.fitBounds(city.bounds); $('layer').value = 'final'; render(); stats(); drawNames(); panelValidacion();
  $('pixel').textContent = city.tipo === 'raster' ? 'Selecciona un punto en el mapa para consultar las clases de las variables.' : 'Haz clic en una celda para consultar sus clases.';
}
$('tabs-f3').innerHTML = CIUDADES.map(c => `<button type="button" class="modo" role="tab" data-id="${c.id}">${c.nombre.replace(' D.C.', '')}</button>`).join('');
$('tabs-f3').querySelectorAll('button').forEach(b => b.onclick = () => seleccionar(b.dataset.id));
function actualizarURL() { try { const q = modo === 'aplicacion' ? '?modo=tunja' : '?modo=validacion&ciudad=' + ultimaCiudad; history.replaceState(null, '', location.pathname + q + '#visor'); } catch (e) {} }
const MONTERIA = { SIN: [951,1028,718,329,166], CON: [958,1019,709,336,170] };
function mostrarMonteria() {
  const scenario = $('monteria-esc').value, data=MONTERIA[scenario], n=data.reduce((a,b)=>a+b,0), mx=Math.max(...data);
  const src='investigacion/atlas/monteria_'+scenario.toLowerCase()+'.webp';
  $('monteria-map').src=src;
  $('monteria-map').alt='Montería · potencial '+(scenario==='SIN'?'sin':'con')+' GEI · producto institucional analizado';
  $('monteria-map-link').href=src;
  $('monteria-caption').textContent='Producto institucional '+scenario+' GEI · Malla de 100 m. Anexo E, p. '+(scenario==='SIN'?48:49)+'. Pulsa para ampliar.';
  $('monteria-priority').textContent='Alto y muy alto: '+fmt(100*(data[3]+data[4])/n,2)+' % · '+fmt(n)+' celdas.';
  $('monteria-bars').innerHTML=data.map((c,i)=>`<div class="barline"><span>${LABELS[i]}</span><div class="bar" style="background:${COLORS[i]};width:${100*c/mx}%"></div><span>${fmt(c)} · ${fmt(100*c/n,2)}%</span></div>`).join('');
}
$('monteria-esc').onchange=mostrarMonteria;
function seleccionar(id) {
  modo = id === 'tunja' ? 'aplicacion' : 'validacion';
  if (modo === 'validacion') ultimaCiudad = id;
  document.querySelectorAll('#tabs-f3 button, #tab-apl').forEach(t => { const on = (t.dataset.id || 'tunja') === id; t.classList.toggle('activo', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
  const mt = id==='monteria';
  $('modo-intro').textContent = mt ? 'Montería integra el universo de seis ciudades evaluadas. Aquí se presentan los productos institucionales y los ensayos derivados, distinguiéndolos de la reproducción cartográfica de las otras cinco ciudades.' : MODOS[modo].intro;
  $('met-validacion').style.display = modo === 'validacion' && !mt ? '' : 'none';
  $('met-aplicacion').style.display = modo === 'aplicacion' ? '' : 'none';
  $('met-monteria').hidden = !mt;
  $('monteria-panel').hidden = !mt;
  $('map-interactivo').hidden = mt;
  if(mt){ ++versionCarga; limpiarCapas(); city=null; mostrarMonteria(); }
  else cambiarCiudad(id);
  actualizarURL();
}
$('tab-apl').onclick = () => seleccionar('tunja');
$('esc').onchange = e => { esc = e.target.value; original(); encabezado(); controles(); $('layer').value = 'final'; render(); stats(); };
$('run').onclick = () => {
  const w = validar(); if ($('run').disabled) return; weights = w;
  scores = indice(weights);
  const r = city.tipo === 'raster' ? clasesPercentil(scores) : clasesPosicion(scores);
  if (!r) { $('status').textContent = 'No hay celdas válidas comunes.'; return; }
  current = r.cls; $('status').textContent = 'Escenario recalculado · ' + r.nota;
  $('layer').value = 'final'; render(); stats();
};
$('reset').onclick = () => { original(); controles(); $('layer').value = 'final'; render(); stats(); };
$('layer').onchange = render;
$('opacity').oninput = e => { if (overlay) overlay.setOpacity(+e.target.value / 100); else render(); };
$('download').onclick = () => {
  const n = counts.reduce((a, b) => a + b, 0);
  const csv = 'ciudad,escenario,categoria,' + (city.tipo === 'raster' ? 'pixeles' : 'celdas') + ',porcentaje,area_nominal_m2\n' +
    counts.map((c, i) => [city.nombre, city.tipo === 'raster' ? 'EnerGeo' : esc, LABELS[i], c, 100 * c / n, Math.round(c * city.area)].join(',')).join('\n');
  const u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
  a.href = u; a.download = 'energeo_' + city.id + '_estadisticas.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
};
{
  const q = new URLSearchParams(location.search), m = (q.get('modo') || '').toLowerCase(), c = (q.get('ciudad') || '').toLowerCase();
  if (CIUDADES.some(x => x.id === c)) ultimaCiudad = c;
  seleccionar(m === 'tunja' || m === 'aplicacion' || c === 'tunja' ? 'tunja' : ultimaCiudad);
}
