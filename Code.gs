/** HUERTA ESCUELA ESTHER VÁSQUEZ - v3: Tamagochi Andrea + agenda semanal + registros de huerta */
const TZ = 'America/Bogota';
const HOJA_ID_ = '1UEx_2AB13FUs7jGEQ2iFOraYz-_K__4FIHbvN82mJO8';
const ss_ = () => SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(HOJA_ID_);
const fmt_ = (f, d) => Utilities.formatDate(d || new Date(), TZ, f);
function include_(n) { return HtmlService.createHtmlOutputFromFile(n).getContent(); }

function doGet() {
  try {
    return HtmlService.createTemplateFromFile('Index').evaluate()
      .setTitle('Huerta Esther Vásquez')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1');
  } catch (e) {
    return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;font-size:20px">🌱 Agenda de la huerta: abre <a href="https://huertaesthervasquez.github.io/cheev/">huertaesthervasquez.github.io/cheev</a></p>');
  }
}

/** API para la página que vive en GitHub: recibe {fn, args} y responde {ok, data} o {ok:false, error}. */
const API_ = { getTodo: getTodo, getClima: getClima, getSemana: getSemana, getRopero: getRopero, agregar: agregar,
  agregarHora: agregarHora, borrarEntrada: borrarEntrada, ponerColor: ponerColor, crearActividad: crearActividad,
  editarActividad: editarActividad, borrarActividad: borrarActividad, guardarPrenda: guardarPrenda, estadoPrenda: estadoPrenda };
function doPost(e) {
  let out;
  try {
    const req = JSON.parse(e.postData.contents);
    if (!Object.prototype.hasOwnProperty.call(API_, req.fn)) throw new Error('Función no permitida');
    out = { ok: true, data: API_[req.fn].apply(null, req.args || []) };
  } catch (err) { out = { ok: false, error: String((err && err.message) || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** Ejecutar UNA vez (y otra vez al actualizar): crea pestañas y la revisión cada 15 min. */
function setup() {
  const ss = ss_();
  const defs = {
    'Agenda': [['Fecha', 'Hora', 'Tipo', 'Turno', 'Detalle', 'Quién', 'Zona', 'Cantidad', 'Marca de tiempo']],
    'Inventario': [['Producto', 'Cantidad', 'Unidad', 'Mínimo'], ['Comida gatos', 2, 'kg', 1]],
    'Tareas': [['Tarea', 'Zona', 'Cada (días)', 'Emoji', 'Hora (0-23, opcional)'],
      ['Voltear el compost', 'Compost', 2, '🔄', 8], ['Regar el huerto', 'Huerto', 1, '🚿', 7],
      ['Revisar aromáticas', 'Aromáticas', 3, '🌿', 9], ['Revisar árboles frutales', 'Árboles', 7, '🍋', 9]],
    'Zonas': [['Zona', 'Qué hay', 'Emoji'], ['Huerto', 'Lechuga, acelga', '🥬'], ['Árboles', 'Limón, papayo', '🍋'],
      ['Aromáticas', '', '🌿'], ['Compost', 'Se voltea cada 2 días', '♻️'], ['Gatos', 'Comederos', '🐱']],
    'Config': [['Clave', 'Valor', 'Explicación'],
      ['lat', 6.2965, 'Latitud exacta de la huerta (Google Maps: mantén presionado el sitio)'],
      ['lon', -75.5410, 'Longitud de la huerta'],
      ['kg_por_comida', 0.15, 'Kilos por comida (ajústalo a la realidad)'],
      ['dias_alerta', 3, 'Avisar cuando la reserva dure menos de estos días'],
      ['correos', '', 'Correos para alertas, separados por coma'],
      ['cuenta', 'POR DEFINIR', 'Cuenta para donaciones'], ['titular', '', 'Titular de la cuenta']],
    'Clima': [['Fecha', 'Hora', 'mm ahora', 'mm próxima hora', 'Nivel']],
    'Ropero': [['ID', 'Fecha', 'Nombre', 'Categoría', 'Talla', 'Precio', 'Estado', 'Descripción', 'Foto', 'Quién']],
    'Historial': [['Fecha', 'Hora', 'Acción', 'Detalle', 'Quién']]
  };
  Object.keys(defs).forEach(n => {
    let sh = ss.getSheetByName(n);
    if (!sh) {
      sh = ss.insertSheet(n);
      sh.getRange(1, 1, defs[n].length, defs[n][0].length).setValues(defs[n]);
      sh.setFrozenRows(1);
    }
    sh.getRange(1, 1, 1, defs[n][0].length).setFontWeight('bold').setBackground('#d9ead3');
    if (n === 'Agenda') { sh.getRange(1, 1, 1, 9).setValues([defs[n][0]]); sh.getRange('A:B').setNumberFormat('@'); }
    if (n === 'Clima' || n === 'Historial') sh.getRange('A:B').setNumberFormat('@');
  });
  asegurarCfg_('calendario_id', '', 'ID del calendario (se crea solo; o pega el de uno que ya tengas)');
  const th = ss.getSheetByName('Tareas');
  if (!th.getRange('E1').getValue()) th.getRange('E1').setValue('Hora (0-23, opcional)').setFontWeight('bold').setBackground('#d9ead3');
  const ag = ss.getSheetByName('Agenda');
  ag.getRange('A1').setNote('Fecha: AAAA-MM-DD, ej. 2026-12-09');
  ag.getRange('B1').setNote('Hora: ej. 9:00 am o 14:00. Si la dejas vacía sale en "Todo el día"');
  ag.getRange('C1').setNote('Tipo: puedes dejarlo vacío (o poner nota)');
  ag.getRange('J1').setValue('Color').setFontWeight('bold').setBackground('#d9ead3');
  ag.getRange('J1').setNote('Color: rojo, naranja, amarillo, verde, azul, morado, rosa, celeste, menta, lila, durazno, limón o gris. Vacío = color por defecto');
  ag.getRange('E1').setNote('Detalle: lo que se hizo. Escríbelo libre');
  actualizarSemana_();
  asegurarCfg_('hora_manana', 7, 'Hora a la que suelen darles la comida de la mañana (0-23)');
  asegurarCfg_('hora_tarde', 16, 'Hora a la que suelen darles la comida de la tarde (0-23)');
  asegurarCfg_('whatsapp', '', 'WhatsApp para el ropero con indicativo, ej. 573001234567');
  cal_(); folder_();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'vigilar'))
    ScriptApp.newTrigger('vigilar').timeBased().everyMinutes(15).create();
}

function cfg_() {
  const o = {};
  ss_().getSheetByName('Config').getDataRange().getValues().slice(1).forEach(r => o[r[0]] = r[1]);
  return o;
}

/* ---------- Inventario ---------- */
function stock_() {
  const sh = ss_().getSheetByName('Inventario'), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === 'Comida gatos') return { sh, fila: i + 1, kg: Number(v[i][1]) || 0 };
  sh.appendRow(['Comida gatos', 0, 'kg', 1]); return stock_();
}
function ajustarStock_(d) { const s = stock_(); s.sh.getRange(s.fila, 2).setValue(Math.max(0, Math.round((s.kg + d) * 100) / 100)); }
function inventario_() {
  const s = stock_(), c = cfg_(), porDia = (Number(c.kg_por_comida) || 0.15) * 2, dias = porDia ? s.kg / porDia : 99;
  return { kg: Math.round(s.kg * 100) / 100, dias: Math.floor(dias), bajo: dias <= (Number(c.dias_alerta) || 3) };
}

/* ---------- Estado general ---------- */
const dia_ = (f) => new Date(f + 'T12:00:00-05:00');
const diasEntre_ = (a, b) => Math.round((dia_(b) - dia_(a)) / 86400000);

function getTodo() {
  const hoy = fmt_('yyyy-MM-dd');
  const v = agendaRows_();
  const comida = { 'Mañana': null, 'Tarde': null }, porDia = {};
  v.forEach(r => {
    const f = String(r[0]);
    if (r[2] === 'comida') { (porDia[f] = porDia[f] || {})[r[3]] = 1; if (f === hoy) comida[r[3]] = { por: r[5], hora: String(r[1]) }; }
  });
  // racha: días seguidos con las dos comidas
  let racha = 0, d = new Date();
  const completo = f => porDia[f] && porDia[f]['Mañana'] && porDia[f]['Tarde'];
  if (!completo(hoy)) d = new Date(d.getTime() - 86400000);
  while (completo(fmt_('yyyy-MM-dd', d)) && racha < 365) { racha++; d = new Date(d.getTime() - 86400000); }
  // memoria de la huerta: último registro de cada tipo, conteo de hoy y ventas de la semana
  const ultimos = {}, hoyN = {}; let ventas7 = 0;
  const lim7 = fmt_('yyyy-MM-dd', new Date(Date.now() - 6 * 86400000));
  v.forEach(r => {
    const t = r[2], f = String(r[0]);
    ultimos[t] = { f: f, h: String(r[1]), d: r[4], q: r[5] };
    if (f === hoy) hoyN[t] = (hoyN[t] || 0) + 1;
    if (t === 'venta' && f >= lim7) ventas7++;
  });
  // tareas
  const ult = {};
  v.forEach(r => { if (r[2] === 'tarea') ult[r[4]] = String(r[0]); });
  const tareas = ss_().getSheetByName('Tareas').getDataRange().getValues().slice(1).filter(r => r[0]).map(r => {
    const u = ult[r[0]], cada = Number(r[2]) || 1, dd = u ? diasEntre_(u, hoy) : 999;
    return { n: r[0], z: r[1], e: r[3] || '✅', cada: cada, estado: dd === 0 ? 'hecho' : dd >= cada ? 'toca' : 'ok', falta: cada - dd, hora: (r[4] === '' || r[4] === undefined || isNaN(Number(r[4]))) ? null : Number(r[4]) };
  });
  const c = cfg_();
  return {
    fecha: fmt_("EEEE d 'de' MMMM"), hoy: hoy, hora: Number(fmt_('H')), min: Number(fmt_('m')), hm: Number(c.hora_manana) || 7, ht: Number(c.hora_tarde) || 16,
    ult: ultimos, hoyN: hoyN, ventas7: ventas7, lluvia: ultLluvia_(v), turno: Number(fmt_('H')) < 12 ? 'Mañana' : 'Tarde',
    comida, racha, tareas,
    semana: semana_(v, 0),
    inv: inventario_(), cuenta: c.cuenta, titular: c.titular, proximas: proximas_(), ropero: roperoN_(),
    zonas: ss_().getSheetByName('Zonas').getDataRange().getValues().slice(1).filter(r => r[0]).map(r => ({ n: r[0], q: r[1], e: r[2] || '🌿' })),
    siembras: v.filter(r => r[2] === 'siembra' && String(r[0]) >= fmt_('yyyy-MM-dd', new Date(Date.now() - 150 * 86400000)))
      .reverse().slice(0, 30).map(r => ({ f: String(r[0]), d: r[4], z: r[6], q: r[5] }))
  };
}

/** Registra cualquier cosa. Fecha y hora se guardan solas. */
function agregar(tipo, detalle, quien, turno, kg, zona) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = ss_().getSheetByName('Agenda');
    quien = String(quien || 'Alguien').slice(0, 40); detalle = String(detalle || '').slice(0, 200);
    let cant = '';
    if (tipo === 'comida') {
      quien = 'Toque a Andrea 🐱';
      if (turno !== 'Mañana' && turno !== 'Tarde') turno = Number(fmt_('H')) < 12 ? 'Mañana' : 'Tarde';
      if (getTodo().comida[turno]) return getTodo();
      ajustarStock_(-(Number(cfg_().kg_por_comida) || 0.15));
      detalle = 'Les dieron de comer a los gatos (' + turno + ')'; zona = 'Gatos';
    } else if (tipo === 'donacion') {
      cant = Math.min(Math.max(Number(kg) || 0, 0), 500); ajustarStock_(cant);
      detalle = 'Llegó donación de comida: ' + cant + ' kg ' + (detalle ? '(' + detalle + ')' : ''); zona = 'Gatos';
    } else if (tipo === 'reserva') { detalle = 'Se está acabando la comida. ' + detalle; zona = 'Gatos'; }
    else if (tipo === 'lluvia') detalle = 'Está lloviendo en la huerta ' + detalle;
    else if (kg) cant = Number(kg) || '';
    const now = new Date();
    sh.appendRow([fmt_('yyyy-MM-dd', now), fmt_('h:mm a', now), tipo, turno || '', detalle, quien, zona || '', cant, now.toISOString()]);
  } finally { lock.releaseLock(); }
  actualizarSemana_();
  return getTodo();
}

/* ---------- Clima (Open-Meteo, cada 15 min) ---------- */
function getClima(fresco) {
  const cache = CacheService.getScriptCache();
  if (!fresco) { const h = cache.get('clima'); if (h) return JSON.parse(h); }
  const c = cfg_(), radar = 'https://siata.gov.co';
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + c.lat + '&longitude=' + c.lon +
    '&current=temperature_2m,precipitation&minutely_15=precipitation&hourly=precipitation_probability&forecast_days=1&timezone=America%2FBogota';
  let j;
  try { j = JSON.parse(UrlFetchApp.fetch(url, { muteHttpExceptions: true }).getContentText()); }
  catch (e) { return { nivel: 'x', msg: '📡 No pude consultar el clima ahora', radar }; }
  if (!j.minutely_15) return { nivel: 'x', msg: '📡 Clima no disponible ahora', radar };
  const t = j.minutely_15.time, p = j.minutely_15.precipitation;
  const ahoraS = fmt_("yyyy-MM-dd'T'HH:") + ('0' + Math.floor(Number(fmt_('m')) / 15) * 15).slice(-2);
  let i = t.indexOf(ahoraS); if (i < 0) i = 0;
  const sum = (a, b) => p.slice(a, b).reduce((x, y) => x + (y || 0), 0);
  const ahora = j.current.precipitation || 0, h1 = sum(i, i + 4), h2 = sum(i, i + 8), hoy = sum(0, i + 1);
  const hh = Number(fmt_('H')), pr = j.hourly.precipitation_probability.slice(hh, hh + 3), prob = Math.max.apply(null, pr.length ? pr : [0]);
  let nivel = 'verde', msg = '☀️ Sin lluvia por ahora. ¡Buen momento para trabajar en la huerta!';
  if (h2 >= 0.2 || prob >= 50) { nivel = 'amarillo'; msg = '⛅ Puede llover en las próximas horas. Ten a la mano la sombrilla ☂️'; }
  if (ahora >= 0.2 || h1 >= 0.5) { nivel = 'naranja'; msg = '🌧️ Está lloviendo o va a llover pronto. Guarda herramientas y la comida de los gatos.'; }
  if (ahora >= 4 || h1 >= 8) { nivel = 'rojo'; msg = '⛈️ Lluvia FUERTE. Aléjate de la quebrada La Rosa y de las laderas. Busca refugio.'; }
  const r1 = x => Math.round(x * 10) / 10;
  const out = { nivel, msg, ahora: r1(ahora), h1: r1(h1), prob, hoy: r1(hoy), temp: j.current.temperature_2m, hora: fmt_('h:mm a'), radar };
  cache.put('clima', JSON.stringify(out), 300);
  return out;
}

/** Corre solo cada 15 min: guarda clima y manda alertas por correo. */
function vigilar() {
  const c = cfg_(), p = PropertiesService.getScriptProperties(), ahora = Date.now(), cl = getClima(true);
  const correos = String(c.correos || '').trim();
  const aviso = (k, h, asunto, cuerpo) => {
    if (ahora - Number(p.getProperty(k) || 0) < h * 3600000) return;
    p.setProperty(k, String(ahora)); if (correos) MailApp.sendEmail(correos, asunto, cuerpo);
  };
  if (cl.nivel !== 'x') {
    ss_().getSheetByName('Clima').appendRow([fmt_('yyyy-MM-dd'), fmt_('h:mm a'), cl.ahora, cl.h1, cl.nivel]);
    if (cl.nivel === 'naranja' || cl.nivel === 'rojo') {
      aviso('aLluvia', 3, '🌧️ Alerta de lluvia - Huerta', cl.msg + '\nAhora: ' + cl.ahora + ' mm | Próxima hora: ' + cl.h1 + ' mm\nRadar: ' + cl.radar);
      if (cl.ahora >= 0.2) registrarLluviaAuto_(cl.ahora);
    }
  }
  actualizarSemana_();
  const inv = inventario_();
  if (inv.bajo) aviso('aComida', 24, '⚠️ Se acaba la comida de los gatos', 'Quedan ' + inv.kg + ' kg (≈ ' + inv.dias + ' días).');
  const toca = getTodo().tareas.filter(t => t.estado === 'toca').map(t => t.e + ' ' + t.n);
  if (toca.length && Number(fmt_('H')) >= 8) aviso('aTareas', 24, '🌱 Tareas pendientes en la huerta', toca.join('\n'));
}

/* ---------- Agenda de la semana (lunes a domingo) ---------- */
const DN_ = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const MN_ = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function semana_(v, off) {
  const hoy = fmt_('yyyy-MM-dd'), dow = Number(fmt_('u'));
  const lunes = Date.now() + (7 * (off || 0) - (dow - 1)) * 86400000;
  const dias = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(lunes + i * 86400000), f = fmt_('yyyy-MM-dd', d);
    dias.push({ f: f, n: DN_[i] + ' ' + fmt_('d', d) + ' ' + MN_[Number(fmt_('M', d)) - 1], hoy: f === hoy, futuro: f > hoy, ev: [] });
  }
  v.forEach(r => {
    const dia = dias.filter(x => x.f === String(r[0]))[0];
    if (dia) dia.ev.push({ fila: r[9], h: String(r[1]), hr: r[10], c: r[11], t: r[2], d: r[4], q: r[5], z: r[6] });
  });
  try {
    actividades_(new Date(dias[0].f + 'T00:00:00-05:00'), new Date(dias[6].f + 'T23:59:59-05:00')).forEach(a => {
      const dia = dias.filter(x => x.f === a.f)[0]; if (dia) dia.ev.unshift(a);
    });
  } catch (e) {}
  return { off: off || 0, dias: dias };
}
function getSemana(off) {
  const v = agendaRows_();
  return semana_(v, Math.min(Math.max(Number(off) || 0, -52), 4));
}

/* ============ CALENDARIO (cualquiera puede agregar, editar o borrar) ============ */
function guardarCfg_(k, v) {
  const sh = ss_().getSheetByName('Config'), vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) if (vals[i][0] === k) { sh.getRange(i + 1, 2).setValue(v); return; }
  sh.appendRow([k, v, '']);
}
function asegurarCfg_(k, v, nota) {
  const vals = ss_().getSheetByName('Config').getDataRange().getValues();
  if (!vals.some(r => r[0] === k)) ss_().getSheetByName('Config').appendRow([k, v, nota]);
}
function cal_() {
  const id = cfg_().calendario_id; let cal = null;
  if (id) { try { cal = CalendarApp.getCalendarById(id); } catch (e) {} }
  if (!cal) { cal = CalendarApp.createCalendar('🌱 Huerta Esther Vásquez', { timeZone: TZ }); guardarCfg_('calendario_id', cal.getId()); }
  return cal;
}
function hist_(accion, detalle, quien) {
  ss_().getSheetByName('Historial').appendRow([fmt_('yyyy-MM-dd'), fmt_('h:mm a'), accion, String(detalle).slice(0, 200), quien || 'Alguien']);
}
function actDesdeEv_(ev) {
  const d = ev.getDescription() || '', g = k => { const m = d.match(new RegExp(k + ': ([^\n]*)')); return m ? m[1] : ''; };
  const todo = ev.isAllDayEvent(), ini = ev.getStartTime();
  return { id: ev.getId(), t: 'actividad', d: ev.getTitle(), f: fmt_('yyyy-MM-dd', ini), h: todo ? 'Todo el día' : fmt_('h:mm a', ini),
    hh: todo ? '' : fmt_('HH:mm', ini), hr: todo ? null : Number(fmt_('H', ini)) + Number(fmt_('m', ini)) / 60, z: g('Zona'), q: g('Quién'), n: g('Notas') };
}
function actividades_(desde, hasta) { return cal_().getEvents(desde, hasta).map(actDesdeEv_); }
function proximas_() {
  try { const ini = new Date(fmt_('yyyy-MM-dd') + 'T00:00:00-05:00');
    return actividades_(ini, new Date(ini.getTime() + 14 * 86400000)).slice(0, 12); } catch (e) { return []; }
}
function descAct_(a, quien) {
  return 'Zona: ' + (a.zona || '') + '\nQuién: ' + (quien || 'Alguien') + '\nNotas: ' + (a.notas || '');
}
function limpiaAct_(a) {
  a.titulo = String(a.titulo || '').trim().slice(0, 120);
  if (!a.titulo) throw new Error('Falta el nombre');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a.fecha || '')) throw new Error('Fecha inválida');
  if (a.hora && !/^\d{2}:\d{2}$/.test(a.hora)) a.hora = '';
  a.zona = String(a.zona || '').slice(0, 40); a.notas = String(a.notas || '').slice(0, 300);
  return a;
}
function ponerFecha_(ev, a) {
  if (a.hora) { const s = new Date(a.fecha + 'T' + a.hora + ':00-05:00'); ev.setTime(s, new Date(s.getTime() + 3600000)); }
  else ev.setAllDayDate(new Date(a.fecha + 'T12:00:00-05:00'));
}
function crearActividad(a, quien) {
  a = limpiaAct_(a); const cal = cal_(); let ev;
  if (a.hora) { const s = new Date(a.fecha + 'T' + a.hora + ':00-05:00'); ev = cal.createEvent(a.titulo, s, new Date(s.getTime() + 3600000)); ev.addPopupReminder(30); }
  else ev = cal.createAllDayEvent(a.titulo, new Date(a.fecha + 'T12:00:00-05:00'));
  ev.setDescription(descAct_(a, quien));
  hist_('Actividad creada', a.titulo + ' · ' + a.fecha + ' ' + (a.hora || ''), quien);
  return getTodo();
}
function editarActividad(id, a, quien) {
  a = limpiaAct_(a); const ev = cal_().getEventById(id);
  if (!ev) throw new Error('No encontré la actividad');
  ev.setTitle(a.titulo); ev.setDescription(descAct_(a, quien)); ponerFecha_(ev, a);
  hist_('Actividad editada', a.titulo + ' · ' + a.fecha + ' ' + (a.hora || ''), quien);
  return getTodo();
}
function borrarActividad(id, quien) {
  const ev = cal_().getEventById(id);
  if (ev) { hist_('Actividad borrada', ev.getTitle(), quien); ev.deleteEvent(); }
  return getTodo();
}

/* ============ ROPERO (vitrina con fotos) ============ */
function folder_() {
  const p = PropertiesService.getScriptProperties(), id = p.getProperty('roperoFolder');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  const f = DriveApp.createFolder('Ropero Huerta Esther Vásquez'); p.setProperty('roperoFolder', f.getId()); return f;
}
function roperoN_() {
  try { return ss_().getSheetByName('Ropero').getDataRange().getValues().slice(1).filter(r => r[0] && r[6] === 'Disponible').length; } catch (e) { return 0; }
}
function getRopero() {
  const v = ss_().getSheetByName('Ropero').getDataRange().getValues().slice(1).filter(r => r[0] && r[6] !== 'Retirada');
  return { wa: String(cfg_().whatsapp || '').replace(/\D/g, ''),
    items: v.reverse().map(r => ({ id: r[0], f: String(r[1]), nombre: r[2], cat: r[3], talla: r[4], precio: Number(r[5]) || 0, estado: r[6], desc: r[7], foto: r[8], q: r[9] })) };
}
function guardarPrenda(id, p, b64, quien) {
  const lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    const sh = ss_().getSheetByName('Ropero');
    const nombre = String(p.nombre || '').trim().slice(0, 80); if (!nombre) throw new Error('Falta el nombre');
    let fotoId = '';
    if (b64) {
      if (b64.length > 4000000) throw new Error('La foto es muy grande');
      const file = folder_().createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', nombre + '.jpg'));
      try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
      fotoId = file.getId();
    }
    const vals = [nombre, String(p.cat || 'Otro').slice(0, 20), String(p.talla || '').slice(0, 20), Math.max(0, Number(p.precio) || 0)];
    const desc = String(p.desc || '').slice(0, 300), v = sh.getDataRange().getValues();
    let fila = 0; if (id) for (let i = 1; i < v.length; i++) if (v[i][0] === id) fila = i + 1;
    if (fila) {
      sh.getRange(fila, 3, 1, 4).setValues([vals]); sh.getRange(fila, 8).setValue(desc);
      if (fotoId) sh.getRange(fila, 9).setValue(fotoId);
      hist_('Prenda editada', nombre, quien);
    } else {
      sh.appendRow([Utilities.getUuid().slice(0, 8), fmt_('yyyy-MM-dd'), vals[0], vals[1], vals[2], vals[3], 'Disponible', desc, fotoId, quien || 'Alguien']);
      ss_().getSheetByName('Agenda').appendRow([fmt_('yyyy-MM-dd'), fmt_('h:mm a'), 'ropero', '', 'Nueva prenda en el ropero: ' + nombre + ' ($' + vals[3] + ')', quien || 'Alguien', 'Ropero', vals[3], new Date().toISOString()]);
    }
  } finally { lock.releaseLock(); }
  return getRopero();
}
function estadoPrenda(id, estado, quien) {
  if (['Disponible', 'Reservada', 'Vendida', 'Retirada'].indexOf(estado) < 0) throw new Error('Estado inválido');
  const sh = ss_().getSheetByName('Ropero'), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === id) {
    sh.getRange(i + 1, 7).setValue(estado); hist_('Prenda ' + estado, v[i][2], quien);
    if (estado === 'Vendida') ss_().getSheetByName('Agenda').appendRow([fmt_('yyyy-MM-dd'), fmt_('h:mm a'), 'venta', '', 'Se vendió: ' + v[i][2] + ' ($' + v[i][5] + ')', quien || 'Alguien', 'Ropero', v[i][5], new Date().toISOString()]);
    break;
  }
  return getRopero();
}

/** Última vez que llovió: reportes en la agenda o lecturas automáticas del clima. */
function ultLluvia_(v) {
  let best = null;
  v.forEach(r => { if (r[2] === 'lluvia') best = { f: String(r[0]), h: String(r[1]), mm: Number(r[7]) || 0 }; });
  try {
    const sh = ss_().getSheetByName('Clima'), n = sh.getLastRow();
    if (n > 1) sh.getRange(Math.max(2, n - 399), 1, Math.min(400, n - 1), 3).getValues().forEach(r => {
      if (Number(r[2]) >= 0.2 && (!best || String(r[0]) >= best.f)) best = { f: String(r[0]), h: String(r[1]), mm: Number(r[2]) };
    });
  } catch (e) {}
  return best;
}

/* ============ HORARIO DE LA SEMANA (7 am a 6 pm) ============ */
const EMO_ = { comida: '🍽️', donacion: '🎁', reserva: '⚠️', lluvia: '🌧️', nota: '📝', tarea: '✅', siembra: '🌱', cosecha: '🧺',
  abono: '🪱', poda: '✂️', riego: '🚿', plaga: '🐛', visita: '👥', actividad: '📅', venta: '💰', ropero: '👚' };
function nf_(v) {
  if (v instanceof Date) return fmt_('yyyy-MM-dd', v);
  const s = String(v).trim(); let m;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if ((m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/)))
    return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return s;
}
function nh_(v) {
  if (v instanceof Date) return Number(fmt_('H', v)) + Number(fmt_('m', v)) / 60;
  const s = String(v).trim().toLowerCase(); if (!s) return null;
  const m = s.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*([ap])?\.?\s*m?\.?$/);
  if (!m) return null;
  let h = Number(m[1]); const mi = Number(m[2] || 0);
  if (m[3] === 'p' && h < 12) h += 12; if (m[3] === 'a' && h === 12) h = 0;
  return h < 24 && mi < 60 ? h + mi / 60 : null;
}
function hLabel_(hr) {
  const H = Math.floor(hr), M = Math.round((hr - H) * 60);
  return ((H + 11) % 12 + 1) + ':' + ('0' + M).slice(-2) + ' ' + (H < 12 ? 'am' : 'pm');
}
const COLS_ = { rojo: '#ffcdd2', naranja: '#ffe0b2', amarillo: '#fff59d', verde: '#c8e6c9', azul: '#bbdefb', morado: '#e1bee7',
  rosa: '#f8bbd0', celeste: '#b3e5fc', menta: '#b2dfdb', lila: '#d1c4e9', durazno: '#ffccbc', 'limón': '#f0f4c3', gris: '#eceff1' };
const TCOL_ = { comida: 'naranja', lluvia: 'azul', tarea: 'verde', actividad: 'morado', venta: 'rosa', ropero: 'rosa', riego: 'celeste',
  siembra: 'verde', cosecha: 'amarillo', plaga: 'rojo', visita: 'lila', abono: 'durazno', poda: 'menta', donacion: 'rosa', reserva: 'amarillo', nota: 'gris' };
function colorOk_(c) { c = String(c || '').trim().toLowerCase(); if (c === 'limon') c = 'limón'; return COLS_[c] ? c : ''; }
function colorHex_(e) { const k = colorOk_(e.c); return COLS_[k || TCOL_[e.t] || 'gris']; }
/** Agenda leída y normalizada: [fecha, hora, tipo, turno, detalle, quién, zona, cantidad, marca, fila, hora numérica] */
function agendaRows_() {
  const sh = ss_().getSheetByName('Agenda'), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 10).getValues().map((r, i) => {
    const hr = nh_(r[1]);
    return [nf_(r[0]), hr === null ? '' : hLabel_(hr), r[2] || 'nota', r[3], r[4], r[5] || 'Alguien', r[6], r[7], r[8], i + 2, hr, String(r[9] || '').trim().toLowerCase()];
  }).filter(r => r[0] && r[4] !== '' && r[4] !== undefined);
}
/** Alguien tocó una hora del horario y escribió lo que se hizo. hr = 7..19, o '' para "todo el día". */
function agregarHora(fecha, hr, texto, quien, color) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || '')) throw new Error('Fecha inválida');
  texto = String(texto || '').trim().slice(0, 200); if (!texto) throw new Error('Escribe qué se hizo');
  hr = (hr === '' || hr === null || hr === undefined) ? null : Math.min(23, Math.max(0, Math.floor(Number(hr))));
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    ss_().getSheetByName('Agenda').appendRow([fecha, hr === null ? '' : hLabel_(hr), 'nota', '', texto,
      String(quien || 'Alguien').slice(0, 40), '', '', new Date().toISOString(), colorOk_(color)]);
  } finally { lock.releaseLock(); }
  actualizarSemana_();
  return getTodo();
}
function borrarEntrada(fila, detalle, quien) {
  const sh = ss_().getSheetByName('Agenda'); fila = Number(fila);
  if (fila >= 2 && fila <= sh.getLastRow() && String(sh.getRange(fila, 5).getValue()) === String(detalle)) {
    hist_('Entrada borrada', detalle, quien); sh.deleteRow(fila); actualizarSemana_();
  }
  return getTodo();
}
function ponerColor(fila, detalle, color) {
  const sh = ss_().getSheetByName('Agenda'); fila = Number(fila);
  if (fila >= 2 && fila <= sh.getLastRow() && String(sh.getRange(fila, 5).getValue()) === String(detalle)) {
    sh.getRange(fila, 10).setValue(colorOk_(color)); actualizarSemana_();
  }
  return getTodo();
}
function registrarLluviaAuto_(mm) {
  const hoy = fmt_('yyyy-MM-dd'), hh = Number(fmt_('H'));
  if (agendaRows_().some(r => r[2] === 'lluvia' && r[5] === '🤖 Sistema' && r[0] === hoy && Math.floor(r[10] || 0) === hh)) return;
  ss_().getSheetByName('Agenda').appendRow([hoy, fmt_('h:mm a'), 'lluvia', '', 'Llovió en la huerta (' + mm + ' mm) · registro automático', '🤖 Sistema', '', mm, new Date().toISOString()]);
}
/** Mantiene la pestaña "Semana": el mismo horario de la app, para verlo en la hoja. */
function actualizarSemana_() {
  try {
    const ss = ss_(), sh = ss.getSheetByName('Semana') || ss.insertSheet('Semana');
    const S = semana_(agendaRows_(), 0);
    const evs = (d, h) => d.ev.filter(e => h === null ? (e.hr === null || e.hr === undefined)
      : (e.hr !== null && e.hr !== undefined && Math.min(19, Math.max(7, Math.floor(e.hr))) === h));
    const celda = (d, h) => evs(d, h).map(e => (EMO_[e.t] || '📌') + ' ' + e.d).join('\n');
    const fondo = (d, h) => { const l = evs(d, h); return l.length ? colorHex_(l[0]) : '#ffffff'; };
    const filas = [['Hora'].concat(S.dias.map(d => d.n + (d.hoy ? ' (HOY)' : '')))];
    filas.push(['Todo el día'].concat(S.dias.map(d => celda(d, null))));
    for (let h = 7; h <= 19; h++) filas.push([hLabel_(h)].concat(S.dias.map(d => celda(d, h))));
    const bg = [S.dias.map(d => fondo(d, null))];
    for (let h = 7; h <= 19; h++) bg.push(S.dias.map(d => fondo(d, h)));
    sh.clear();
    sh.getRange(2, 2, bg.length, 7).setBackgrounds(bg);
    sh.getRange(1, 1, filas.length, 8).setValues(filas).setWrap(true).setVerticalAlignment('top');
    sh.getRange(1, 1, 1, 8).setFontWeight('bold').setBackground('#d9ead3');
    sh.getRange(1, 1, filas.length, 1).setFontWeight('bold').setBackground('#f1f8e9');
    sh.setColumnWidth(1, 90); sh.setColumnWidths(2, 7, 170); sh.setFrozenRows(1); sh.setFrozenColumns(1);
  } catch (e) {}
}
