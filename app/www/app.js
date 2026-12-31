{
/* ================= estado y utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Sesión SIMULADA: no hay servidor ni contraseñas guardadas. Cada correo tiene su propio espacio de datos en este navegador.
   Arquitectura prevista: autenticación real (correo + Google) y una base en la nube por usuario, con la misma forma que el objeto S. */
const SES = 'cfp-sesion', dkey = (e) => 'cfp-v3:' + e.toLowerCase();
const mem = {}; const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (_) { return mem[k] ?? null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { mem[k] = v; } }, del: (k) => { try { localStorage.removeItem(k); } catch (_) { delete mem[k]; } } };
let sesion = null; try { sesion = JSON.parse(ls.get(SES)); } catch (_) {}
let S = null;
function cargarDatos() { try { const d = JSON.parse(ls.get(dkey(sesion.email))); S = d && d.version === 4 ? d : VACIO_INICIAL(sesion.nombre); S.perfil = S.perfil || { tipo: 'inicial' }; if (S.modo === 'propio') { S.hoy = hoyISO(); if (S.tarjetas && S.movs) migrarCuotas(); if (S.dolar && !S.mepFixV) { S.mepOk = null; const d = S.dolar.v && S.dolar.v[refDolar()]; if (d && d.compra > 0 && d.venta / d.compra - 1 > 0.03) { S.mep = d.compra; S.mepOk = null; } S.dolar.ts = 0; S.mepFixV = 1; } if (!S.altaMes) S.altaMes = [S.hoy.slice(0, 7), ...S.movs.map(m => String(m.fecha).slice(0, 7))].sort()[0]; } } catch (_) { S = DEMO_INICIAL(sesion.nombre); } guardar(); }
const UI = { oculto: false, accAbiertas: false, filtro: { tipo: '', cuenta: '', ent: '', q: '', mes: '', orden: 'fd' }, gx: { mes: '' }, mon: 'ARS', per: '6M', gFiltro: '', opPlat: '', medioSel: '', notifAbierta: false };
function guardar() { if (sesion && S) ls.set(dkey(sesion.email), JSON.stringify(S)); }
const nf0 = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfq = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 6 });
const money = (v, m = 'ARS', signo) => {
  if (UI.oculto) return m === 'ARS' ? '$ ••••' : 'US$ ••••';
  const s = signo ? (v > 0.004 ? '+' : v < -0.004 ? '−' : '') : (v < -0.004 ? '−' : '');
  return s + (m === 'ARS' ? '$ ' + nf0.format(Math.abs(v)) : 'US$ ' + nf2.format(Math.abs(v)));
};
const pct = (v, d = 1, signo) => !isFinite(v) ? '—' : (signo && v > 0.0005 ? '+' : v < -0.0005 ? '−' : '') + Math.abs(v * 100).toFixed(d).replace('.', ',') + '%';
const toArs = (v, m) => m === 'ARS' ? v : v * (S.mep || 0);
const fdt = (iso) => { const [d, t] = iso.split('T'); const [, mo, da] = d.split('-'); return da + '/' + mo + (t ? ' · ' + t : ''); };
const fd = (iso) => { if (!iso) return '—'; const [y, mo, da] = iso.split('-'); return da ? da + '/' + mo : mo + '/' + y; };
const dias = (iso) => Math.round((Date.parse(iso + 'T12:00') - Date.parse(S.hoy + 'T12:00')) / 864e5);
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const mesCorto = (m) => MESES[+m.slice(5, 7) - 1], mesLargo = (m) => MESL[+m.slice(5, 7) - 1];
const mesAnt = (m) => { let [y, mo] = m.split('-').map(Number); mo--; if (!mo) { mo = 12; y--; } return y + '-' + String(mo).padStart(2, '0'); };
const masMes = (iso) => { const [y, mo, d] = iso.split('-').map(Number); const n = mo === 12 ? [y + 1, 1] : [y, mo + 1]; return n[0] + '-' + String(n[1]).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
const ahora = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return S.hoy + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); };
const plat = (id) => S.plataformas.find(p => p.id === id);
const cuenta = (id) => S.cuentas.find(c => c.id === id);
const tarjeta = (id) => S.tarjetas.find(t => t.id === id);
const pos = (id) => S.posiciones.find(p => p.id === id);
const cat = (id) => S.categorias.find(c => c.id === id) || S.categorias.find(c => c.fija) || { id, corto: id, ic: 'cat_otros', col: '#9AA4B5' };
const nomCta = (id) => { const c = cuenta(id), e = c && !c.plataforma && S.entidades.find(z => z.id === c.entidad); return e && e.nombre && e.nombre !== c.nombre ? e.nombre + ' · ' + c.nombre : nombreDe(id); };
const finCuentas = () => S.cuentas.filter(c => !c.plataforma);
const nombreDe = (id) => { const c = cuenta(id); if (c) return c.plataforma ? plat(c.plataforma).nombre : c.nombre; const t = tarjeta(id); return t ? t.nombre + ' ' + t.emisor : id; };
const valorPos = (p) => p.cant * p.precio;
const vArs = (p) => toArs(valorPos(p), p.moneda), cArs = (p) => toArs(p.costo, p.moneda);

const deudaTxt = (r) => r.aPagarUsd > 0.004 ? (r.aPagar > 0.004 ? money(r.aPagar) + ' + ' : '') + money(r.aPagarUsd, 'USD') : money(r.aPagar);
const tcMon = (r) => `<span class="tcmon"><span><small>Pesos</small><b>${money(r.aPagar)}</b></span>${r.aPagarUsd > 0.004 ? `<span><small>Dólares</small><b>${money(r.aPagarUsd, 'USD')}</b></span>` : ''}</span>`;
const usdTxt = (v) => v > 0.004 ? ' + ' + money(v, 'USD') : '';
/* tecla de coma decimal: algunos teclados numéricos de Android no la traen */
(function teclaComa() {
  const k = document.createElement('button'); k.type = 'button'; k.id = 'kbComa'; k.hidden = true; k.textContent = ', decimal'; k.setAttribute('aria-label', 'Escribir coma decimal');
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(k)); if (document.body) document.body.appendChild(k);
  let campo = null;
  document.addEventListener('focusin', (e) => { const t = e.target; if (t.matches && t.matches('input[inputmode=decimal]')) { campo = t; k.hidden = false; } });
  document.addEventListener('focusout', (e) => { if (e.target === campo) setTimeout(() => { if (document.activeElement !== campo) { k.hidden = true; campo = null; } }, 120); });
  k.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!campo || campo.value.includes(',')) return; const s = campo.selectionStart ?? campo.value.length, v = campo.value;
    campo.value = v.slice(0, s) + (s === 0 ? '0,' : ',') + v.slice(campo.selectionEnd ?? s); const p = s + (s === 0 ? 2 : 1); campo.setSelectionRange(p, p); campo.dispatchEvent(new Event('input', { bubbles: true })); });
})();
/* ================= motor de la simulación ================= */
/* 0.5.0: compras en cuotas. No suman el total a la tarjeta: cada período toma solo la cuota que le toca. */
const menosMes = (iso) => { const [y, mo, d] = iso.split('-').map(Number); const n = mo === 1 ? [y - 1, 12] : [y, mo - 1]; return n[0] + '-' + String(n[1]).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
// número de cuota que cae en el período abierto (el que cierra en t.cierre); 1 = la primera
function cuotaEnPeriodo(m, t) { const f = String(m.fecha).slice(0, 10); let c = t.cierre, k = 1, g = 0; while (g++ < 60 && menosMes(c) >= f) { c = menosMes(c); k++; } return k + (m.cuotasPrevias || 0); }
// suscripciones mensuales que se debitan de una tarjeta (Netflix, Spotify, Claude…)
const subsDe = (t) => (S.suscripciones || []).filter(x => x.tarjeta === t.id && !x.hasta);
const comprasCuotas = (t) => S.movs.filter(m => m.tarjeta === t.id && m.tipo === 'gasto' && m.cuotaDin && m.cuotas > 1);
function cuotasTarjeta(t) {
  const o = { per: 0, perUsd: 0, fut: 0, futUsd: 0, activas: [], subs: subsDe(t), subsPer: 0, subsPerUsd: 0 };
  for (const x of o.subs) { if (x.moneda === 'USD') { o.perUsd += x.monto; o.subsPerUsd += x.monto; } else { o.per += x.monto; o.subsPer += x.monto; } }
  for (const m of comprasCuotas(t)) { const k = cuotaEnPeriodo(m, t); if (k > m.cuotas) continue; const rest = m.cuotas - k, usd = m.moneda === 'USD';
    if (usd) { o.perUsd += m.consumo; o.futUsd += m.consumo * rest; } else { o.per += m.consumo; o.fut += m.consumo * rest; }
    o.activas.push({ m, k, rest }); }
  ['per', 'perUsd', 'fut', 'futUsd'].forEach(x => { o[x] = Math.round(o[x] * 100) / 100; }); return o;
}
// pasa las compras en cuotas viejas (que sumaban el total al período) al modelo nuevo
function migrarCuotas() { let n = 0; for (const m of S.movs) { if (m.tipo !== 'gasto' || !m.tarjeta || !(m.cuotas > 1) || m.cuotaDin) continue; const t = tarjeta(m.tarjeta);
    if (t && !(t.resumen && t.resumen.cierre && String(m.fecha).slice(0, 10) <= t.resumen.cierre)) { if (m.moneda === 'USD') t.abiertoUsd = Math.max(0, Math.round(((t.abiertoUsd || 0) - m.importe) * 100) / 100); else t.abierto = Math.max(0, Math.round((t.abierto - m.importe) * 100) / 100); }
    m.cuotaDin = true; n++; } return n; }
function resumenTarjeta(t) {
  const r = t.resumen; const saldoRes = r ? Math.max(0, r.total - r.pagado) : 0, saldoResUsd = r ? Math.max(0, (r.totalUsd || 0) - (r.pagadoUsd || 0)) : 0;
  const pend = saldoRes + saldoResUsd * (S.mep || 0), tot = r ? r.total + (r.totalUsd || 0) * (S.mep || 0) : 0;
  const estado = !r ? 'sin resumen' : pend <= 0.004 ? 'pagado' : pend < tot - 0.004 ? 'parcial' : 'pendiente';
  const cerro = t.cierre <= S.hoy; // ya cerró el período en curso y falta cargar su resumen
  const q = cuotasTarjeta(t), prox = t.abierto + q.per, proxUsd = (t.abiertoUsd || 0) + q.perUsd;
  const deudaUsd = saldoResUsd + proxUsd + q.futUsd, deuda = saldoRes + prox + q.fut;
  const aPagar = saldoRes + prox, aPagarUsd = saldoResUsd + proxUsd;
  return { saldoRes, saldoResUsd, estado, deuda, deudaUsd, deudaTotal: deuda + toArs(deudaUsd, 'USD'), aPagar, aPagarUsd, aPagarTot: aPagar + toArs(aPagarUsd, 'USD'), prox, proxUsd, cuotas: q, faltaCargar: cerro, venceEn: r ? dias(r.vence) : null };
}
const difMeses = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
// cuotas de compras de meses anteriores que caen en este mes (cuota 2 en adelante)
const cuotasDelMes = (mes) => S.movs.filter(m => m.tipo === 'gasto' && m.tarjeta && m.cuotas > 1 && m.fecha.slice(0, 7) < mes).map(m => { const d = difMeses(m.fecha.slice(0, 7), mes), pv = m.cuotasPrevias || 0; return d >= 1 && d < m.cuotas - pv ? { ...m, desc: m.desc + ' · cuota ' + (d + 1 + pv) + ' de ' + m.cuotas, cuotaN: d + 1 + pv, fecha: mes + '-01T00:00', virtual: true } : null; }).filter(Boolean)
  .concat((S.suscripciones || []).filter(x => x.desde <= mes && (!x.hasta || mes <= x.hasta) && mes <= S.hoy.slice(0, 7)).map(x => ({ id: 'sub-' + x.id, subId: x.id, tipo: 'gasto', desc: x.nombre + ' · suscripción', cat: x.cat, importe: x.monto, consumo: x.monto, moneda: x.moneda, tarjeta: x.tarjeta, fecha: mes + '-01T00:00', virtual: true })));
function statsMes(mes) {
  const ms = S.movs.filter(m => m.fecha.startsWith(mes)).concat(cuotasDelMes(mes));
  if (!ms.length) { const h = S.historia.find(x => x.mes === mes); return h ? { mes, conDetalle: false, ingresos: h.ingresos || 0, consumo: h.gastos || 0, otros: 0, porCat: {}, aportes: 0, gastos: [] } : (mes === S.hoy.slice(0, 7) ? { mes, conDetalle: true, vacio: true, ingresos: 0, consumo: 0, otros: 0, porCat: {}, aportes: 0, gastos: [] } : null); }
  const porCat = {}; let ingresos = 0, otros = 0, aportes = 0;
  for (const m of ms) {
    if (m.consumo) porCat[m.cat] = (porCat[m.cat] || 0) + toArs(m.consumo, m.moneda);
    if (m.tipo === 'ingreso' && m.sub === 'Reintegro') porCat[m.cat] = (porCat[m.cat] || 0) - toArs(m.importe, m.moneda);
    else if (m.tipo === 'ingreso') ingresos += toArs(m.importe, m.moneda);
    ingresos += toArs(m.ingresoFin || 0, m.moneda);
    otros += toArs(m.otros || 0, m.moneda);
    aportes += toArs(m.aporte || 0, 'ARS');
  }
  const consumo = Object.values(porCat).reduce((s, v) => s + v, 0);
  const gastos = ms.filter(m => m.consumo || m.otros).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return { mes, conDetalle: true, ingresos, consumo, otros, porCat, aportes, gastos, corr: (S.corrDisp && S.corrDisp[mes]) || 0 };
}
function calc() {
  const liquido = finCuentas().reduce((s, c) => s + toArs(c.saldo, c.moneda), 0);
  const invPlat = S.plataformas.map(p => {
    const ps = S.posiciones.filter(x => x.plat === p.id), cc = S.cuentas.find(c => c.plataforma === p.id);
    const cash = cc ? toArs(cc.saldo, cc.moneda) : 0, val = ps.reduce((s, x) => s + vArs(x), 0), costo = ps.reduce((s, x) => s + cArs(x), 0);
    const mes = S.hoy.slice(0, 7), aporteMes = S.movs.filter(m => m.fecha.startsWith(mes) && cc && m.destino === cc.id && m.aporte).reduce((s, m) => s + m.aporte, 0);
    return { ...p, ps, cc, cash, val, costo, total: val + cash, aportado: costo + cash, res: val - costo, aporteMes };
  });
  const invertido = invPlat.reduce((s, p) => s + p.total, 0);
  const creditos = S.prestamos.filter(p => p.sentido === 'dado').reduce((s, p) => s + toArs(p.saldo, p.moneda), 0);
  const deudaTarj = S.tarjetas.reduce((s, t) => s + resumenTarjeta(t).deudaTotal, 0);
  const deudaPrest = S.prestamos.filter(p => p.sentido === 'recibido').reduce((s, p) => s + toArs(p.saldo, p.moneda), 0);
  const deudas = deudaTarj + deudaPrest;
  // lo que hay que pagar en los próximos resúmenes y préstamos que vencen en 31 días (sin las cuotas futuras)
  const aPagarTarj = S.tarjetas.reduce((s, t) => s + resumenTarjeta(t).aPagarTot, 0), aPagarPrest = S.prestamos.filter(p => p.sentido === 'recibido' && p.saldo > 0 && dias(p.vence) <= 31).reduce((s, p) => s + toArs(p.saldo, p.moneda), 0);
  const mes = S.hoy.slice(0, 7), sm = statsMes(mes);
  const costoInv = invPlat.reduce((s, p) => s + p.costo, 0), valPos = invPlat.reduce((s, p) => s + p.val, 0);
  return (calc._ult = { liquido, invertido, creditos, deudas, deudaTarj, deudaPrest, aPagar: aPagarTarj + aPagarPrest, aPagarTarj, neto: liquido + invertido + creditos - deudas, mes, sm, egresos: sm.consumo + sm.otros, disponible: sm.ingresos - sm.consumo - sm.otros + (sm.corr || 0),
    invPlat, costoInv, valPos, resInv: valPos - costoInv, aportadoTotal: invPlat.reduce((s, p) => s + p.aportado, 0), aporteMes: invPlat.reduce((s, p) => s + p.aporteMes, 0) });
}
function avanceMeta(m) {
  const c = calc._ult || calc(), conv = (ars) => m.moneda === 'ARS' ? ars : ars / S.mep, F = m.fuentes;
  const partes = [];
  if (F.inicial && m.inicial) partes.push({ k: 'Capital inicial', v: m.inicial, c: '#263B5A' });
  if (F.liquido) partes.push({ k: 'Disponible del mes', v: conv(Math.max(0, c.disponible)), c: '#477DC4' });
  if (F.inversiones) partes.push({ k: 'Inversiones', v: conv(c.invertido), c: '#8068C7' });
  const acum = partes.reduce((s, x) => s + x.v, 0), pc = Math.min(1, acum / m.objetivo);
  return { partes, acum, pct: pc, falta: Math.max(0, m.objetivo - acum), estado: m.estado === 'realizada' ? 'realizada' : acum <= 0.004 ? 'pendiente' : pc >= 0.9999 ? 'alcanzada' : 'en progreso' };
}
const metasOrden = () => S.metas.filter(m => m.estado === 'activa').sort((a, b) => toArs(a.objetivo, a.moneda) - toArs(b.objetivo, b.moneda));
const nombreUsr = () => (S && S.usuario || '').trim();
const saludo = () => { const h = new Date().getHours(); return h >= 6 && h < 12 ? 'Buen día' : h >= 12 && h < 20 ? 'Buenas tardes' : 'Buenas noches'; };
const conNombre = (t) => nombreUsr() ? t + ', ' + nombreUsr() : t;
function revisarMetas() { calc._ult = null; const nuevas = []; for (const m of S.metas) { if (m.estado !== 'activa') continue; const a = avanceMeta(m); if (a.estado === 'alcanzada' && !m.notificada) { m.notificada = true; nuevas.push(m.nombre);
  if (S.prefs.notif.meta.mail) S.correos.unshift({ fecha: S.hoy, asunto: `¡Felicitaciones${nombreUsr() ? ', ' + nombreUsr() : ''}! Alcanzaste tu meta ${m.nombre}`, cuerpo: `Llegaste a ${money(m.objetivo, m.moneda)}. Cuando la uses, marcala como realizada.` }); }
  if (a.estado !== 'alcanzada') m.notificada = false; } return nuevas; }
function alertas(c) {
  const al = [], P = S.prefs.notif;
  for (const t of S.tarjetas) {
    const r = resumenTarjeta(t);
    if (P.tarjeta.app && t.resumen && r.estado !== 'pagado' && r.venceEn != null && r.venceEn <= P.tarjeta.dias) al.push({ niv: r.venceEn <= 2 ? 'r' : 'w', ic: 'tarjeta', uni: 'fin', t: `${t.nombre}: vence ${r.venceEn <= 0 ? 'hoy' : 'en ' + r.venceEn + ' días'}`, s: `A pagar ${money(r.saldoRes)} · mínimo ${money(Math.max(0, t.resumen.minimo - t.resumen.pagado))} · ${fd(t.resumen.vence)}`, href: 'tarjetas' });
    if (P.resumen.app && r.faltaCargar) al.push({ niv: 'w', ic: 'doc', t: `Cargá el resumen de ${t.nombre}`, s: `El período cerró el ${fd(t.cierre)}. Registrado: ${money(r.prox)}${usdTxt(r.proxUsd)}`, href: 'tarjetas', uni: 'fin' });
  }
  for (const p of S.prestamos) if (P.prestamo.app && p.saldo > 0 && dias(p.vence) <= P.prestamo.dias) al.push({ uni: 'fin', niv: 'w', ic: 'prestamo', t: `Préstamo con ${p.persona}: vence ${fd(p.vence)}`, s: money(p.saldo, p.moneda), href: 'prestamos' });
  if (P.meta.app) for (const m of S.metas) if (m.estado === 'activa' && avanceMeta(m).pct >= 0.9999) al.push({ uni: 'home', niv: 'ok', ic: 'meta', t: `Meta alcanzada: ${m.nombre}`, s: 'Cuando la uses, marcala como realizada', href: 'metas' });
  const iolL = S.plataformas.find(p => p.tipoCat === 'iol' && p.vinc);
  if (iolL && (!S.iolTs || Date.now() - S.iolTs > 24 * 3600e3)) al.push({ uni: 'inv', niv: 'w', ic: 'alerta', reco: true, t: 'Precios de IOL desactualizados', s: S.iolHora ? `Última actualización: ${S.iolHora}. Tocá para actualizar con tu contraseña.` : 'Tocá para actualizar con tu contraseña.', href: 'inversiones' });
  return al;
}
/* correos que se enviarían según preferencias (simulación: no se envía nada) */
function correosProgramados() {
  const P = S.prefs.notif, out = [];
  for (const t of S.tarjetas) { const r = resumenTarjeta(t);
    if (P.tarjeta.mail && t.resumen && r.estado !== 'pagado') { const env = new Date(Date.parse(t.resumen.vence + 'T12:00') - P.tarjeta.dias * 864e5).toISOString().slice(0, 10); out.push({ fecha: env < S.hoy ? S.hoy : env, asunto: `Tu ${t.nombre} vence el ${fd(t.resumen.vence)}`, cuerpo: `Total ${money(r.saldoRes)} · mínimo ${money(Math.max(0, t.resumen.minimo - t.resumen.pagado))}.` }); }
    if (P.resumen.mail && r.faltaCargar) out.push({ fecha: S.hoy, asunto: `Falta cargar el resumen de ${t.nombre}`, cuerpo: `El período cerró el ${fd(t.cierre)}.` }); }
  for (const p of S.prestamos) if (P.prestamo.mail && p.saldo > 0) out.push({ fecha: new Date(Date.parse(p.vence + 'T12:00') - P.prestamo.dias * 864e5).toISOString().slice(0, 10), asunto: `Préstamo con ${p.persona}: vence el ${fd(p.vence)}`, cuerpo: money(p.saldo, p.moneda) });
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/* ================= íconos ================= */
const I = (d) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  info: I('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'), aportar: I('<path d="M17 7L7 17M16 17H7V8"/>'), retirar: I('<path d="M7 17L17 7M8 7h9v9"/>'),
  mas3: I('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
  moneda: I('<circle cx="12" cy="12" r="9"/><path d="M14.8 9.3c-.5-.9-1.5-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2s1.2 1.6 2.8 1.9 2.9.8 2.9 2-1.3 2.1-2.9 2.1c-1.3 0-2.4-.5-2.9-1.5M12 6v1.9M12 16.1V18"/>'),
  nota: I('<path d="M4 5h16v11H9l-5 4z"/>'), camara: I('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'), basura: I('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  persona: I('<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.4-3.4 4.3-5 7.5-5s6.1 1.6 7.5 5"/>'),
  candado: I('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  cat_cubiertos: I('<path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3"/><path d="M17 21V3c-2.5 1.5-3.5 4.5-3.5 8H17"/>'), cat_carrito: I('<path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6L5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>'),
  cat_cafe: I('<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 3v3M12 3v3"/>'), cat_casa: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>'),
  cat_enchufe: I('<path d="M9 3v5M15 3v5"/><path d="M6 8h12v3a6 6 0 0 1-12 0z"/><path d="M12 17v4"/>'), cat_wifi: I('<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><path d="M12 19.5h.01"/>'),
  cat_celular: I('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'), cat_avion: I('<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>'),
  cat_ticket: I('<path d="M3 8h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 8v10"/>'), cat_musica: I('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'),
  cat_pesa: I('<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'), cat_libro: I('<path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6v15"/>'),
  cat_bolsa: I('<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  cat_regalo: I('<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13"/><path d="M12 8C10 4 6 4 6 6.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"/>'),
  cat_mascota: I('<circle cx="6.5" cy="10.5" r="1.7"/><circle cx="17.5" cy="10.5" r="1.7"/><circle cx="10" cy="6" r="1.7"/><circle cx="14" cy="6" r="1.7"/><path d="M12 12c-3 0-5 3-5 5.5 0 1.5 1.5 2.5 3 2l2-.5 2 .5c1.5.5 3-.5 3-2 0-2.5-2-5.5-5-5.5z"/>'),
  cat_familia: I('<circle cx="9" cy="7" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M15 20v-1.5a4 4 0 0 1 6-3.4"/>'),
  cat_herramienta: I('<path d="M14.5 4a5 5 0 0 0-4.6 6.9L3 17.8 6.2 21l6.9-6.9A5 5 0 0 0 20 9.5l-3 1.5-3.5-3.5 1.5-3z"/>'),
  cat_impuesto: I('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9.5 17l5-5"/><path d="M10 12h.01M14 17h.01"/>'),
  cat_ahorro: I('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>'),
  cat_hoja: I('<path d="M5 21c0-9 5-15 15-16-1 10-7 15-15 16z"/><path d="M5 21l8-8"/>'),
  inicio: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'), finanzas: I('<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/>'),
  inversiones: I('<path d="M3 20h18"/><path d="M6 16v-4M11 16V8M16 16v-6M21 4l-5 5-4-3-6 6"/>'), analisis: I('<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>'),
  oportunidades: I('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>'),
  gasto: I('<path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6L5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>'), ingreso: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v10M8 13l4 4 4-4"/>'),
  transferir: I('<path d="M4 8h14l-3-3M20 16H6l3 3"/>'), invertir: I('<path d="M4 20V14M10 20V9M16 20v-8M22 4l-6 6-4-3-8 7"/>'),
  prestamo: I('<path d="M7 11l3-3 4 3 3-2"/><path d="M2 13l5 5h4l7-5-2-2-5 3"/>'), movimientos: I('<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>'),
  ojo: I('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'), ojoNo: I('<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.7 8.5 2 12 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  flecha: I('<path d="M9 6l6 6-6 6"/>'), atras: I('<path d="M15 6l-6 6 6 6"/>'), mas: I('<path d="M6 9l6 6 6-6"/>'), menos: I('<path d="M6 15l6-6 6 6"/>'), plus: I('<path d="M12 5v14M5 12h14"/>'),
  auto: I('<path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>'), casa: I('<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>'), viaje: I('<path d="M2 16l20-8-3 9-6-2-3 4v-5"/>'),
  compu: I('<rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 19h20"/>'), caja: I('<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/>'), meta: I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
  tarjeta: I('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'), doc: I('<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'), reset: I('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  x: I('<path d="M6 6l12 12M18 6L6 18"/>'), ok: I('<path d="M5 12l5 5 9-10"/>'), alerta: I('<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>'), link: I('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>'),
  cat_comida: I('<path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6L5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>'), cat_hogar: I('<path d="M3 11l9-7 9 7v9H3z"/>'),
  cat_auto: I('<path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>'), cat_salud: I('<path d="M12 21s-8-5-8-11a5 5 0 0 1 8-4 5 5 0 0 1 8 4c0 6-8 11-8 11z"/>'),
  cat_ocio: I('<path d="M3 8h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 8v10"/>'), cat_edu: I('<path d="M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6v15"/>'),
  cat_ropa: I('<path d="M8 3L3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a3 3 0 0 1-8 0z"/>'), cat_otros: I('<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>')
};
const ACC = [['gasto', 'Gasto', IC.gasto], ['ingreso', 'Ingreso', IC.ingreso], ['transferencia', 'Transferir', IC.transferir], ['inversion', 'Invertir', IC.invertir], ['prestamo', 'Préstamo', IC.prestamo], ['movimientos', 'Movimientos', IC.movimientos]];

/* ================= rutas ================= */
const SECC = [['finanzas', 'Finanzas', IC.finanzas], ['analisis', 'Análisis', IC.analisis], ['inicio', 'Inicio', IC.inicio], ['inversiones', 'Inversiones', IC.inversiones], ['oportunidades', 'Radar', IC.oportunidades]];
const ruta = () => (location.hash || '#inicio').slice(1) || 'inicio';
/* universo cromático: Finanzas (azul), Inversiones (violeta), Inicio (identidad propia, punto de encuentro) */
const universoDe = (r) => /^(inversiones|bingx-|plataforma-|activo-|operaciones|aportes|clase-|analisis-cartera|cartera-|oportunidad|aprende)/.test(r) ? 'inv'
  : /^(finanzas|entidad-|tarjeta|deudas|prestamos|movimientos|liquido|disponible|analisis-gastos|mes-|medios-|gastos-|cat-|categorias)/.test(r) ? 'fin' : 'home';
function seccionDe(r) {
  if (/^(entidad-|tarjeta|deudas|prestamos|movimientos|liquido)/.test(r)) return 'finanzas';
  if (/^(plataforma-|activo-|operaciones|aportes|clase-|bingx-)/.test(r)) return 'inversiones';
  if (/^(analisis|mes-|medios-|gastos-|cat-|categorias|cartera-)/.test(r)) return 'analisis';
  if (r.startsWith('oportunidad') || r.startsWith('aprende')) return 'oportunidades';
  if (/^(patrimonio|metas|meta-|ajustes|disponible)/.test(r)) return 'inicio';
  return r;
}
function volver(r) {
  const mesV = (m) => m === S.hoy.slice(0, 7) ? 'analisis-gastos' : 'mes-' + m;
  if (r.startsWith('activo-')) { const p = pos(r.slice(7)); return p ? 'plataforma-' + p.plat : 'inversiones'; }
  if (r.startsWith('tarjeta-')) return 'tarjetas';
  if (/^(entidad-|tarjetas|deudas|prestamos|movimientos|liquido)/.test(r)) return 'finanzas';
  if (/^(plataforma-|operaciones|aportes|clase-|bingx-)/.test(r)) return 'inversiones';
  if (r.startsWith('oportunidad-')) return 'oportunidades';
  if (r.startsWith('aprende-t-')) { const x = APR.find(z => z.id === r.slice(10)); return x ? 'aprende-eje-' + x.e : 'aprende'; }
  if (r.startsWith('aprende-')) return 'aprende';
  if (r.startsWith('meta-')) return 'metas';
  if (/^(patrimonio|metas|ajustes|disponible)$/.test(r)) return 'inicio';
  if (r.startsWith('gastos-')) return mesV(r.slice(7));
  if (r.startsWith('cat-')) return mesV(r.slice(-7));
  if (r.startsWith('cartera-')) return 'analisis-cartera';
  if (r.startsWith('mes-') || r.startsWith('medios-') || r === 'categorias') return 'analisis-gastos';
  return null;
}
/* ================= gráficos ================= */
let RO = [];
function fig(el, draw) { if (!el) return; const ro = new ResizeObserver(() => draw(el, el.clientWidth, el.clientHeight)); ro.observe(el); RO.push(ro); }
const PAL = ['#477DC4', '#8068C7', '#48A8BD', '#A18BD8', '#668CD0', '#263B5A', '#C9733A', '#9AA4B5'];
function donut(el, data, centro) {
  fig(el, (e, W, H) => {
    const R = Math.min(W, H) / 2 - 3, r0 = R * 0.62, cx = W / 2, cy = H / 2, tot = data.reduce((s, d) => s + Math.max(0, d.v), 0) || 1;
    let a = -Math.PI / 2, h = '';
    const p = (ang, rr) => [cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)].map(n => n.toFixed(2)).join(' ');
    data.forEach((d, i) => { if (d.v <= 0) return; const a2 = a + d.v / tot * Math.PI * 2 - 0.015, L = a2 - a > Math.PI ? 1 : 0;
      h += `<path d="M${p(a, R)} A${R} ${R} 0 ${L} 1 ${p(a2, R)} L${p(a2, r0)} A${r0} ${r0} 0 ${L} 0 ${p(a, r0)}Z" fill="${d.c || PAL[i % PAL.length]}"><title>${esc(d.k)}: ${money(d.v)}</title></path>`; a = a2 + 0.015; });
    e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(centro ? centro.join(' ') : 'Distribución')}">${h}${centro ? `<text x="${cx}" y="${cy - 3}" text-anchor="middle" class="dl">${esc(centro[0])}</text><text x="${cx}" y="${cy + 15}" text-anchor="middle" class="dv">${esc(centro[1])}</text>` : ''}</svg>`;
  });
}
function lineas(el, xs, series, fmtY) {
  fig(el, (e, W, H) => {
    const m = { t: 12, r: 12, b: 24, l: W < 420 ? 46 : 60 };
    const all = series.flatMap(s => s.v); let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.15 || hi * 0.05 || 1; lo -= pad; hi += pad;
    const x = (i) => m.l + (W - m.l - m.r) * (xs.length === 1 ? 0.5 : i / (xs.length - 1)), y = (v) => m.t + (H - m.t - m.b) * (1 - (v - lo) / (hi - lo));
    let h = '';
    for (let k = 0; k <= 3; k++) { const v = lo + (hi - lo) * k / 3; h += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end" class="ax">${esc(fmtY(v))}</text>`; }
    xs.forEach((t, i) => { if (W > 380 || i % 2 === 0 || i === xs.length - 1) h += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="ax">${esc(t)}</text>`; });
    series.forEach(s => { h += `<polyline fill="none" stroke="${s.c}" stroke-width="2.5" ${s.dash ? 'stroke-dasharray="5 4"' : ''} points="${s.v.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>`;
      s.v.forEach((v, i) => { h += `<circle cx="${x(i)}" cy="${y(v)}" r="${i === s.v.length - 1 ? 4.5 : 2.5}" fill="${s.c}"><title>${esc(xs[i] + ' · ' + s.n + ': ' + fmtY(v, true))}</title></circle>`; }); });
    e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${h}</svg>`;
  });
}
function barrasV(el, xs, vals, fmtY, resaltar, hrefs) {
  fig(el, (e, W, H) => {
    const m = { t: 18, r: 6, b: 24, l: 6 }, hi = Math.max(...vals) * 1.12 || 1, gw = (W - m.l - m.r) / xs.length, bw = Math.min(34, gw * 0.62);
    const y = (v) => m.t + (H - m.t - m.b) * (1 - v / hi);
    let h = '';
    xs.forEach((t, i) => { const x0 = m.l + gw * i + (gw - bw) / 2, v = vals[i], on = i === resaltar;
      h += `<rect x="${x0}" y="${y(v)}" width="${bw}" height="${Math.max(1, y(0) - y(v))}" rx="4" fill="${on ? '#C9733A' : 'var(--bar)'}" ${hrefs ? `data-href="${hrefs[i]}" tabindex="0" role="link" aria-label="${esc(t + ' ' + fmtY(v, true))}" class="clk"` : ''}><title>${esc(t + ': ' + fmtY(v, true))}</title></rect>`;
      if (on || W > 420) h += `<text x="${x0 + bw / 2}" y="${y(v) - 5}" text-anchor="middle" class="ax ${on ? 'axb' : ''}">${esc(fmtY(v))}</text>`;
      h += `<text x="${x0 + bw / 2}" y="${H - 6}" text-anchor="middle" class="ax ${on ? 'axb' : ''}">${esc(t)}</text>`; });
    e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${h}</svg>`;
    e.querySelectorAll('[data-href]').forEach(r => { const go = () => { location.hash = r.dataset.href; }; r.addEventListener('click', go); r.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); }); });
  });
}
const mill = (v, full) => full ? money(v) : (UI.oculto ? '••' : (Math.abs(v) >= 1e6 ? '$ ' + (v / 1e6).toFixed(1).replace('.', ',') + ' M' : '$ ' + Math.round(v / 1e3) + ' k'));
const barrasH = (rows, total, hrefs) => `<div class="hbars">${rows.map((r, i) => { const tag = r.href ? 'a' : 'div'; return `<${tag} class="hb" ${r.href ? `href="#${r.href}"` : ''}><span class="hl"><i class="dot" style="background:${r.c || PAL[i % PAL.length]}"></i>${esc(r.k)}</span><span class="ht"><i style="width:${Math.max(1, (total ? r.v / total : 0) * 100).toFixed(1)}%;background:${r.c || PAL[i % PAL.length]}"></i></span><span class="hv">${pct(total ? r.v / total : 0, 0)} <small>${money(r.v)}</small></span></${tag}>`; }).join('')}</div>`;
const divergente = (rows) => { const mx = Math.max(...rows.map(x => Math.abs(x.r)), 0.01); return `<div class="div">${rows.map(x => `<a class="dr" href="#${x.href}"><span>${esc(x.k)}</span><span class="tbl"><span>${x.r < 0 ? `<i class="n" style="width:${(-x.r / mx * 100).toFixed(1)}%"></i>` : ''}</span><span>${x.r >= 0 ? `<i class="p" style="width:${(x.r / mx * 100).toFixed(1)}%"></i>` : ''}</span></span><b class="${x.r >= 0 ? 'pos' : 'neg'}">${pct(x.r, 1, true)}</b></a>`).join('')}</div>`; };
function serieSim(p) { let s = 0; for (const ch of p.ticker) s += ch.charCodeAt(0); const vol = p.clase === 'Cripto' ? 0.12 : p.clase === 'FCI' || p.clase === 'Stablecoin' ? 0.01 : 0.05; const r = []; let v = 1;
  for (let i = 0; i < 12; i++) { v *= 1 + Math.sin(i * 1.7 + s) * vol * 0.6 + (p.clase === 'FCI' ? 0.012 : 0.006); r.push(v); } return r.map(x => x / r[11] * p.precio); }

/* ================= piezas comunes ================= */
IC.sol = I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>');
IC.luna = I('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>');
const temaPref = () => { try { return localStorage.getItem('cfp-tema') || 'auto'; } catch (_) { return 'auto'; } };
const temaOscuro = () => { const t = temaPref(); return t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches); };
function aplicarTema(t) { if (t) { try { localStorage.setItem('cfp-tema', t); } catch (_) {} } const v = temaPref(); if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = temaOscuro() ? '#1B2432' : '#F0F3F8'; }
aplicarTema();
const card = (inner, cls = '') => `<section class="card ${cls}">${inner}</section>`;
const fila = (href, ico, titulo, sub, valor, vsub, cls = '') => `<a class="row ${cls}" href="#${href}">${ico ? `<span class="ri">${ico}</span>` : ''}<span class="rt"><b>${titulo}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="rv"><b>${valor}</b>${vsub ? `<small>${vsub}</small>` : ''}</span>${IC.flecha}</a>`;
const badge = (sig, col, cls = '') => `<span class="sig ${cls}" style="background:${col}">${esc(sig)}</span>`;
/* identidad por entidad: logo (recortado de la referencia del usuario) o color propio */
const LOGOS = [[/^efectivo$/, 'peso'], [/^d[oó]lares( en efectivo)?$/, 'dolar'], [/cuenta ?dni/, 'cuentadni'], [/bna ?(\+|plus)/, 'bnaplus'], [/santander/, 'santander'], [/mercado ?pago/, 'mercadopago'], [/galicia/, 'galicia'], [/naci[oó]n|\bbna\b/, 'nacion'], [/provincia/, 'provincia'], [/macro/, 'macro'], [/bbva|franc[eé]s/, 'bbva'], [/supervielle/, 'supervielle'], [/icbc/, 'icbc'], [/hipotecario/, 'hipotecario'], [/naranja/, 'naranjax'], [/ual[aá]/, 'uala'], [/brubank/, 'brubank'], [/personal ?pay/, 'personalpay'], [/\bmodo\b/, 'modo'], [/balanz/, 'balanz'], [/\biol\b|invertir ?online/, 'iol'], [/\bppi\b|portfolio personal/, 'ppi'], [/cocos/, 'cocos'], [/bull ?market/, 'bullmarket'], [/bingx/, 'bingx'], [/binance/, 'binance'], [/nexo/, 'nexo'], [/lemon/, 'lemon'], [/buenbit/, 'buenbit'], [/bitso/, 'bitso']];
const LOGO_LLENO = new Set([]), FONDO_LLENO = {}, LOGO_TONO = { bbva: 'neg ancho', ppi: 'neg', macro: 'neg', balanz: 'luz ancho', nexo: 'luz', cocos: 'luz', lemon: 'luz', naranjax: 'ancho', modo: 'ancho', binance: 'som', bullmarket: 'som', peso: 'mon', dolar: 'mon' };
const COL_MARCA = { santander: '#EC0000', mercadopago: '#00A3E0', galicia: '#F26E21', nacion: '#1B4F8F', provincia: '#00A65A', macro: '#1C3D6E', bbva: '#004481', supervielle: '#C4122F', icbc: '#C4122F', hipotecario: '#0079C1', naranjax: '#FE5000', uala: '#5B5BF0', brubank: '#6B3FD4', personalpay: '#6D3EC8', modo: '#7BC043', cuentadni: '#3DA845', bnaplus: '#2E9CCA', balanz: '#1D3F8F', iol: '#6A2BD9', ppi: '#0A3D91', cocos: '#1E6FD9', bullmarket: '#13294B', bingx: '#2F6BFF', binance: '#F0B90B', nexo: '#1A4199', lemon: '#00F068', buenbit: '#5A4FCF', bitso: '#1E9E6A' };
const PAL_FIN = ['#2E7DD7', '#7A5AF0', '#D9822B', '#C2417A', '#2A9D8F', '#8D6E63', '#5C6BC0'], PAL_INV = ['#9B4DCA', '#C2417A', '#2A9D8F', '#D9822B', '#5C6BC0'];
const logoKey = (n) => { const t = String(n || '').toLowerCase(); const m = LOGOS.find(([re]) => re.test(t)); return m ? m[1] : null; };
const hashN = (t) => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function colorDe(nombre, inv) { const k = logoKey(nombre); if (k && COL_MARCA[k]) return COL_MARCA[k]; if (/efectivo/i.test(nombre || '')) return '#1E9E5A'; const P = inv ? PAL_INV : PAL_FIN; return P[hashN(String(nombre).toLowerCase()) % P.length]; }
function marca(nombre, sig, cls = '', inv) { const k = logoKey(nombre);
  if (k) return `<span class="sig logo ${LOGO_TONO[k] || ''} ${LOGO_LLENO.has(k) ? 'lleno' : ''} ${cls}" ${LOGO_LLENO.has(k) ? `style="background:${FONDO_LLENO[k]}"` : ''} title="${esc(nombre)}"><img src="logos/${k}.png" alt="${esc(nombre)}"></span>`;
  return badge(sig || siglaDe(nombre || '?'), colorDe(nombre, inv), cls); }
const monedaIco = (m) => m === 'ARS' || m === 'USD' ? `<span class="sig logo mon sm"><img src="logos/${m === 'ARS' ? 'peso' : 'dolar'}.png" alt="${m === 'ARS' ? 'Pesos' : 'Dólares'}"></span>` : '';
const moneda1 = (m, cls = '') => `<span class="sig logo mon ${cls}"><img src="logos/${m === 'USD' ? 'dolar' : 'peso'}.png" alt="${m === 'USD' ? 'Dólares' : 'Pesos'}"></span>`;
const entBadge = (e, cls = '', mon) => { if (/^efectivo$/i.test(e.nombre || '')) { const ms = mon ? [mon] : [...new Set((e.cuentas || []).map(id => (cuenta(id) || {}).moneda).filter(m => m === 'ARS' || m === 'USD'))];
    if (ms.length === 2) return `<span class="sig logo mon dual ${cls}" title="Pesos y dólares"><img src="logos/peso.png" alt="Pesos"><img src="logos/dolar.png" alt="Dólares"></span>`; return moneda1(ms[0] || 'ARS', cls); }
  return marca(e.nombre, e.sigla, cls, false); }, platBadge = (p, cls = '') => marca(p.nombre, p.sigla, cls, true);
const COL_ENT = { banco: '#477DC4', mp: '#48A8BD', efectivo: '#668CD0', dolares: '#263B5A' }, COL_PLAT = { balanz: '#477DC4', iol: '#8068C7', bingx: '#48A8BD' }, COL_RED = { Visa: '#1A1F71', Mastercard: '#8068C7', Amex: '#48A8BD', Otra: '#668CD0' };
const SIG_RED = { Visa: 'VISA', Mastercard: 'MC', Amex: 'AMEX', Otra: 'TC' };
const ojo = () => `<button class="eye" type="button" data-ojo aria-pressed="${UI.oculto}" aria-label="${UI.oculto ? 'Mostrar saldos' : 'Ocultar saldos'}">${UI.oculto ? IC.ojoNo : IC.ojo}</button>`;
const chipEst = (e) => `<span class="est est-${e.replace(' ', '-')}">${esc(e)}</span>`;
const MEDIOS_COL = { 'Tarjeta de crédito': '#8068C7', 'Débito': '#477DC4', 'Transferencia': '#263B5A', 'Mercado Pago': '#48A8BD', 'Efectivo': '#668CD0', 'Otros': '#9AA4B5' };
function medioDe(m) { if (m.tarjeta) return 'Tarjeta de crédito'; const c = cuenta(m.cuenta); if (!c) return 'Otros'; if (c.entidad === 'mp') return 'Mercado Pago'; if (c.entidad === 'efectivo') return 'Efectivo'; if (c.entidad === 'banco' || c.entidad === 'dolares') return m.medio || 'Débito'; return 'Otros'; }
function efectoMov(m) {
  const T = { gasto: [cat(m.cat).ic, 'g', 'Gasto · ' + cat(m.cat).corto, -1], ingreso: ['ingreso', 'f', 'Ingreso · ' + (m.sub || ''), 1],
    transferencia: ['transferir', 'n', m.aporte ? 'Aporte a inversiones' : m.retiro ? 'Retiro de inversiones' : TSUB[m.subtipo] || 'Transferencia propia', 0], cambio: ['transferir', 'n', TSUB[m.subtipo] || 'Cambio de moneda', 0],
    compra: ['invertir', 'v', 'Compra', 0], venta: ['invertir', 'v', 'Venta o rescate', 0], 'prestamo-dado': ['prestamo', 'n', 'Préstamo otorgado', 0], 'prestamo-recibido': ['prestamo', 'n', 'Préstamo recibido', 0],
    cobro: ['prestamo', 'f', 'Cobro de préstamo', 0], 'pago-prestamo': ['prestamo', 'n', 'Pago de préstamo', 0], 'pago-tarjeta': ['tarjeta', 'n', 'Pago de tarjeta', 0], 'cargo-tarjeta': ['tarjeta', 'g', 'Otros egresos · cargos de tarjeta', -1], ajuste: ['nota', 'n', m.signoAj > 0 ? 'Ajuste de saldo (+)' : 'Ajuste de saldo (−)', 0] }[m.tipo] || ['movimientos', 'n', m.tipo, 0];
  const medio = m.tarjeta ? nombreDe(m.tarjeta) : m.destino ? nombreDe(m.cuenta) + ' → ' + nombreDe(m.destino) : m.cuenta ? nombreDe(m.cuenta) + (m.medio ? ' · ' + m.medio : '') : '';
  return { ico: IC[T[0]] || IC.movimientos, cls: T[1], etq: T[2], signo: T[3], medio };
}
const movFila = (m) => { const e = efectoMov(m); const imp = m.tipo === 'cargo-tarjeta' ? m.otros : m.importe;
  return `<button class="row mv" type="button" data-mov="${esc(m.id)}"><span class="ri ${e.cls}">${e.ico}</span><span class="rt"><b>${esc(m.desc)}</b><small>${esc(fdt(m.fecha))} · ${esc(e.etq)}</small>${e.medio ? `<small class="mvmedio">${esc(e.medio)}${m.cuotas > 1 && !m.virtual ? ' · ' + m.cuotas + ' cuotas de ' + money(m.consumo, m.moneda) : ''}</small>` : ''}${m.nota ? `<small class="mvnota">${IC.nota}<span>${esc(m.nota)}</span></small>` : ''}</span><span class="rv"><b class="${e.signo > 0 ? 'pos' : ''}">${e.signo > 0 ? '+' : e.signo < 0 ? '−' : ''}${money(Math.abs(imp), m.moneda).replace('−', '')}</b></span></button>`; };
const avisosUI = (al, scope) => { const estilo = S.prefs.aviso, lvl = al.some(a => a.niv === 'r') ? 'r' : al.some(a => a.niv === 'w') ? 'w' : 'ok';
  return { strip: al.length && estilo === 'A' ? `<button type="button" class="nstrip ${lvl}" data-notif="${scope}">${IC[al[0].ic] || IC.alerta}<span>${esc(al[0].t)}${al.length > 1 ? ` <em>+${al.length - 1}</em>` : ''}</span>${IC.flecha}</button>` : '',
    chip: al.length && estilo === 'B' ? `<button type="button" class="nbadge ${lvl}" data-notif="${scope}" aria-label="${al.length} avisos">${IC[al[0].ic] || IC.alerta}<b>${al.length}</b></button>` : '' }; };
const alertasHTML = (al) => al.length ? `<div class="alerts">${al.map(a => `<a class="alert ${a.niv}" href="#${a.href}" ${a.reco ? 'data-reco' : ''}><span class="ai">${IC[a.ic] || IC.alerta}</span><span><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span>${IC.flecha}</a>`).join('')}</div>` : '';
const metaFila = (m) => { const a = avanceMeta(m); return `<a class="meta e-${a.estado.replace(' ', '-')}" href="#meta-${m.id}"><span class="ri v">${IC[m.icono] || IC.meta}</span><span class="rt"><b>${esc(m.nombre)}</b><small>${money(a.acum, m.moneda)} de ${money(m.objetivo, m.moneda)}</small><span class="bar"><i style="width:${(a.pct * 100).toFixed(1)}%"></i></span></span><span class="rv"><b>${pct(a.pct, 0)}</b>${chipEst(a.estado)}</span></a>`; };

/* ================= INICIO ================= */
function vInicio(v, c) {
  const cats = catsDe(c.sm.porCat);
  const al = alertas(c), estilo = S.prefs.aviso, lvl = al.some(a => a.niv === 'r') ? 'r' : al.some(a => a.niv === 'w') ? 'w' : 'ok';
  const prog = metasOrden().slice(0, 3);
  const strip = al.length && estilo === 'A' ? `<button type="button" class="nstrip ${lvl}" data-notif="home">${IC[al[0].ic] || IC.alerta}<span>${esc(al[0].t)}${al.length > 1 ? ` <em>+${al.length - 1}</em>` : ''}</span>${IC.flecha}</button>` : '';
  const chipB = al.length && estilo === 'B' ? `<button type="button" class="nbadge ${lvl}" data-notif="home" aria-label="${al.length} avisos">${IC[al[0].ic] || IC.alerta}<b>${al.length}</b></button>` : '';
  v.innerHTML = `<div class="hello"><small>${esc(conNombre(saludo()))}</small><b>¿Qué necesitás hacer hoy?</b></div>
  <section class="hero ${chipB ? 'conaviso' : ''}"><div class="hero-top"><span>Patrimonio total</span><span class="hero-tools">${chipB}${ojo()}</span></div>
    <a href="#patrimonio" class="hero-main" aria-label="Ver el desglose del patrimonio"><span class="hero-amt">${money(c.neto)}</span>${IC.flecha}</a></section>
  ${strip}
  ${card(`<div class="ch"><h2>Acciones rápidas</h2><button class="link" type="button" id="btnExpand" aria-expanded="${UI.accAbiertas}">${UI.accAbiertas ? 'Ver menos ' + IC.menos : 'Ver todas ' + IC.mas}</button></div>
    <div class="acc ${UI.accAbiertas ? 'abiertas' : ''}">${(UI.accAbiertas ? ACC : ACC.slice(0, 4)).map(([id, t, ic]) => `<button class="accb acc-${id}" type="button" data-acc="${id}">${ic}<span>${t}</span></button>`).join('')}</div>`)}
  ${card(`<div class="ch"><h2>Resumen de ${mesLargo(c.mes)}</h2><a class="link" href="#analisis-gastos">Ver gastos ${IC.flecha}</a></div>
    <div class="duo"><a class="kpi eg" href="#medios-${c.mes}"><small>Egresos</small><b>${money(c.egresos)}</b></a><a class="kpi dsp" href="#disponible"><small>Disponible</small><b>${money(c.disponible)}</b></a></div>
    <div class="gastos"><div class="fig dn" id="fDonut"></div><div class="glist">${cats.slice(0, 5).map(x => `<div><i class="dot" style="background:${x.c}"></i><span>${esc(x.k)}</span><b>${pct(x.v / (c.sm.consumo || 1), 0)}</b></div>`).join('')}</div></div>`)}
  ${card(`<div class="ch"><h2>Tus metas</h2><a class="link" href="#metas">Ver todas ${IC.flecha}</a></div>${prog.map(metaFila).join('') || '<p class="muted">Sin metas activas.</p>'}`)}
  <p class="foot">Prototipo · datos DEMO · sin conexión a bancos, billeteras ni brokers.</p>`;
  donut($('#fDonut'), cats, ['Consumo', mill(c.sm.consumo)]);
  $('#btnExpand').addEventListener('click', () => { UI.accAbiertas = !UI.accAbiertas; render(); });
}
function centroAvisos(scope) {
  const al = alertas(calc()).filter(a => !scope || scope === 'home' || a.uni === scope);
  hoja(cab('Avisos', al.length ? al.length + ' para revisar' : 'Nada pendiente') + (al.length ? alertasHTML(al) : '<p class="muted">No hay nada que requiera atención.</p>') + `<p class="muted small">Configurá qué avisos ver y cuáles recibir por correo en <a href="#ajustes" data-cerrar>Ajustes</a>.</p>`, (s) => $$('a.alert', s).forEach(a => a.addEventListener('click', cerrarHoja)));
}

/* ================= PATRIMONIO (único punto de integración) ================= */
function vPatrimonio(v, c) {
  const cats = [['Líquido', c.liquido, '#477DC4', 'finanzas', 'Finanzas · cuentas, billeteras, efectivo'], ['Invertido', c.invertido, '#8068C7', 'inversiones', 'Inversiones · plataformas y activos'], ['Créditos', c.creditos, '#48A8BD', 'prestamos', 'Finanzas · préstamos por cobrar'], ['Deudas', c.deudas, '#C9733A', 'deudas', 'Finanzas · tarjetas y préstamos']];
  const base = cats.reduce((s, x) => s + x[1], 0) || 1;
  v.innerHTML = `<section class="hero sm"><div class="hero-top"><span>Patrimonio total · neto</span>${ojo()}</div><div class="hero-amt">${money(c.neto)}</div><div class="hero-var">Lo que tenés menos lo que debés</div></section>
  ${card(`<div class="stack" role="img" aria-label="Distribución del patrimonio">${cats.map(([k, x, col]) => x > 0 ? `<i style="flex:${x};background:${col}" title="${k} ${pct(x / base, 0)}"></i>` : '').join('')}</div>
    <div class="list">${cats.map(([k, x, col, href, sub]) => `<a class="row" href="#${href}"><span class="sq" style="background:${col}"></span><span class="rt"><b>${k}</b><small>${sub}</small></span><span class="rv"><b>${k === 'Deudas' ? '−' : ''}${money(x)}</b><small>${pct(x / base, 0)}</small></span>${IC.flecha}</a>`).join('')}</div>
    <div class="sum"><span>Líquido + invertido + créditos</span><b>${money(c.liquido + c.invertido + c.creditos)}</b><span>− Deudas</span><b>${money(c.deudas)}</b><span>= Patrimonio neto</span><b class="big2">${money(c.neto)}</b></div>`)}
  <p class="foot">Los porcentajes se calculan sobre la suma de las cuatro categorías. Tipo de cambio ${S.modo === "propio" ? "cargado por vos" : "DEMO"}: $ ${nf0.format(S.mep)} por dólar.</p>`;
}

/* ================= FINANZAS ================= */
function vFinanzas(v, c) {
  const ents = S.entidades.map(e => { const cs = e.cuentas.map(cuenta); const mons = [...new Set(cs.map(x => x.moneda))];
    const txt = mons.length === 1 ? money(cs.reduce((s, x) => s + x.saldo, 0), mons[0]) : cs.map(x => money(x.saldo, x.moneda)).join(' + ');
    const rc = e.cuentas.map(cuenta).find(x => x && x.rinde);
    return `<a class="ent" href="#entidad-${e.id}">${entBadge(e)}<span><b>${esc(e.nombre)}</b><span class="amt">${txt}</span>${rc ? `<small class="ent-rd">${IC.flecha}${rindeTxt(rc)}</small>` : ''}</span></a>`; }).join('');
  const al = alertas(c).filter(a => a.uni === 'fin'), AV = avisosUI(al, 'fin');
  const rec = S.movs.filter(m => !['compra', 'venta'].includes(m.tipo)).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 3);
  v.innerHTML = `<section class="hero fin ${AV.chip ? 'conaviso' : ''}"><div class="hero-top"><span>Dinero disponible</span><span class="hero-tools">${AV.chip}${ojo()}</span></div><a class="hero-main" href="#liquido" aria-label="Ver composición del dinero disponible"><span class="hero-amt">${money(c.liquido)}</span>${IC.flecha}</a>
    <a class="hero-link" href="#deudas">A pagar en los próximos resúmenes: <b>${money(c.aPagar)}</b> ${IC.flecha}</a></section>
  ${AV.strip}
  <div class="quick">${[['gasto', 'Gasto', 'gasto'], ['ingreso', 'Ingreso', 'ingreso'], ['transferencia', 'Transferir', 'transferir']].map(([k, t, i]) => `<button type="button" class="chipb" data-acc="${k}">${IC[i]}${t}</button>`).join('')}</div>
  ${S.modo === 'propio' && mesAlta() === c.mes && !S.movs.some(m => m.reclasif) ? `<button type="button" class="nstrip rc-strip" data-acc="reclasif">${IC.info}<span>${S.movs.some(m => m.reclasif) ? 'Capital inicial reclasificado: ' + money(S.movs.filter(m => m.reclasif).reduce((s2, m) => s2 + toArs(m.importe, m.moneda), 0)) : '¿Empezás a medir este mes? Convertí parte de tu capital inicial en ingreso (por ejemplo, el aguinaldo)'}</span><b class="iolgo">${S.movs.some(m => m.reclasif) ? 'Agregar' : 'Convertir'}</b></button>` : ''}
  ${card(`<div class="ch"><h2>Dónde está tu dinero</h2></div><div class="ents">${ents}</div><button type="button" class="ent-add" id="bNuevaCta">${IC.plus}<span><b>Agregar cuenta, billetera o moneda</b><small>Banco, Naranja X, Ualá, dólares, euros…</small></span></button>`)}
  ${card(`<div class="ch"><h2>Tarjetas de crédito</h2><a class="link" href="#tarjetas">Administrar ${IC.flecha}</a></div><div class="list">${S.tarjetas.map(t => { const r = resumenTarjeta(t);
    return `<a class="row tcrow" href="#tarjetas">${badge(SIG_RED[t.red] || 'TC', COL_RED[t.red] || '#668CD0', 'sm')}<span class="rt"><b class="ell">${esc(t.nombre)} · ${esc(t.emisor)}</b>${tcMon(r)}<small>${t.resumen ? 'Vence ' + fd(t.resumen.vence) + ' · ' + r.estado : 'Falta cargar el resumen'}</small></span><span class="rv"><b>${money(r.aPagarTot)}</b><small>a pagar</small></span>${IC.flecha}</a>`; }).join('')}</div>`)}
  ${card(`<div class="list">${fila('prestamos', IC.prestamo, 'Créditos y deudas por préstamos', S.prestamos.filter(p => p.saldo > 0).length + ' abiertos', money(c.creditos - c.deudaPrest, 'ARS', true), 'saldo neto')}
    <a class="row" href="#inversiones"><span class="ri v">${IC.inversiones}</span><span class="rt"><b>Plataformas de inversión</b><small>Balanz, IOL y BingX se gestionan en Inversiones</small></span><span class="plats">${S.plataformas.map(p => platBadge(p, 'xs')).join('')}</span>${IC.flecha}</a></div>`)}
  ${card(`<h2>Movimientos recientes</h2><div class="list">${rec.map(movFila).join('')}</div>${verTodos('movimientos')}`)}`;
  $('#bNuevaCta', v)?.addEventListener('click', fTipoCuenta);
}
function vEntidad(v, id) {
  const e = S.entidades.find(x => x.id === id); if (!e) return nf(v);
  const cs = e.cuentas.map(cuenta), ids = new Set(e.cuentas);
  const ms = S.movs.filter(m => ids.has(m.cuenta) || ids.has(m.destino)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  v.innerHTML = `<section class="hero fin sm"><div class="hero-top"><span>${entBadge(e, 'xs')} ${esc(e.tipo)}</span></div><div class="hero-amt">${cs.map(x => money(x.saldo, x.moneda)).join(' <small>+</small> ')}</div></section>
  ${card(`<h2>${cs.length > 1 ? 'Cuentas' : 'Cuenta'}</h2><div class="list">${cs.map(x => `<div class="row cta-row">${monedaIco(x.moneda)}<span class="rt"><b>${esc(x.nombre)}</b><small>${esc(x.detalle)}</small></span><span class="rv"><b>${money(x.saldo, x.moneda)}</b>${x.moneda !== 'ARS' ? `<small>≈ ${money(toArs(x.saldo, x.moneda))}</small>` : ''}</span><span class="cta-b"><button class="btn sm" type="button" data-valor="${x.id}">Valor</button><button class="btn sm" type="button" data-acc="transferencia" data-cuenta="${x.id}">Transferir</button></span></div>`).join('')}</div>`)}
  ${cs.filter(x => x.moneda === 'ARS').map(x => { const c0 = cuenta(x.id); if (c0.rinde) { const g = ganadoMes(c0), t = RINDE_TNA[c0.rinde.fondo];
      return card(`<div class="ch"><h2>Rendimiento</h2><button type="button" class="link" data-rinde="${x.id}">Ajustes</button></div><div class="rd-k"><div><small>Tasa estimada</small><b>${t ? pct(t.tna, 1) + ' TNA' : '—'}</b></div><div><small>Ganado este mes</small><b class="pos">${plata2(g)}</b></div></div><p class="muted small" style="margin:8px 0 0">Sigue la cuotaparte de ${esc(c0.rinde.fondo)} (al ${fFecha(c0.rinde.fecha)}). Cada vez que se publica una nueva, Neto suma lo que rindió tu saldo y lo registra como ingreso «Rendimiento». La tasa es la del último día publicado: cambia a diario y no está garantizada.</p>`); }
    return FONDO_BILLETERA[logoKey(e.nombre)] || /billetera/i.test(e.tipo || '') ? `<button type="button" class="nstrip rc-strip" data-rinde="${x.id}">${IC.info}<span>¿El saldo de ${esc(e.nombre)} rinde en un fondo money market? Activá el rendimiento diario.</span><b class="iolgo">Activar</b></button>` : ''; }).join('')}
  <div class="quick"><button class="chipb" type="button" data-acc="gasto" data-cuenta="${cs[0].id}">${IC.gasto}Gasto</button><button class="chipb" type="button" data-acc="ingreso" data-cuenta="${cs[0].id}">${IC.ingreso}Ingreso</button></div>
  ${card(`<div class="ch"><h2>Movimientos</h2><span class="muted small">${ms.length}</span></div><div class="list">${ms.slice(0, 3).map(movFila).join('') || '<p class="muted">Sin movimientos.</p>'}</div>${ms.length ? verTodos('movimientos?ent=' + e.id) : ''}`)}`;
  $$('[data-rinde]', v).forEach(b => b.addEventListener('click', () => fRindeCuenta(b.dataset.rinde)));
  $$('[data-valor]', v).forEach(b => b.addEventListener('click', () => fCorregirSaldo(b.dataset.valor)));
}
function vTarjetas(v) {
  v.innerHTML = `<div class="quick"><button class="chipb" type="button" data-acc="pagotarjeta">${IC.tarjeta}Pagar tarjeta</button><button class="chipb" type="button" data-acc="nuevatarjeta">${IC.plus}Agregar tarjeta</button></div>
  ${S.tarjetas.map(t => { const r = resumenTarjeta(t), R = t.resumen;
    return card(`<div class="tj-head">${badge(SIG_RED[t.red] || 'TC', COL_RED[t.red] || '#668CD0')}<span><b class="ell">${esc(t.nombre)}</b><small>${esc(t.emisor)} · cierre ${fd(t.cierre)} · vence ${fd(t.vence)}</small></span><b class="tj-deuda">${money(r.aPagarTot)}<small>a pagar</small></b></div>${tcMon(r)}${r.cuotas.fut + r.cuotas.futUsd > 0.004 ? `<small class="muted tj-tot">Deuda total con las cuotas que faltan: <span class="nw">${money(r.deuda)}</span>${r.deudaUsd > 0.004 ? ' + <span class="nw">' + money(r.deudaUsd, 'USD') + '</span>' : ''}</small>` : ''}
      ${R ? `<div class="resumen"><div class="rs-top"><span>Resumen ${esc(R.periodo)}</span>${chipEst(r.estado)}</div>
        <div class="rs-grid"><div><small>Total</small><b>${money(R.total)}${R.totalUsd ? `<br>${money(R.totalUsd, 'USD')}` : ''}</b></div><div><small>Mínimo</small><b>${money(R.minimo)}</b></div><div><small>Pagado</small><b>${money(R.pagado)}${R.totalUsd ? `<br>${money(R.pagadoUsd || 0, 'USD')}` : ''}</b></div><div><small>Vence</small><b class="${r.estado !== 'pagado' && r.venceEn <= 7 ? 'warn' : ''}">${fd(R.vence)}</b></div></div>
        <span class="bar lg"><i style="width:${Math.min(100, R.total + (R.totalUsd || 0) * (S.mep || 0) > 0 ? (R.pagado + (R.pagadoUsd || 0) * (S.mep || 0)) / (R.total + (R.totalUsd || 0) * (S.mep || 0)) * 100 : 100).toFixed(1)}%;background:var(--pos)"></i></span>
        <small class="muted">${esc(R.origen)} · saldo del resumen ${money(r.saldoRes)}${usdTxt(r.saldoResUsd)}</small></div>` : `<div class="resumen warnbox"><b>${IC.alerta} Falta cargar el resumen</b><small>El período cerró el ${fd(t.cierre)}. Cargalo para saber cuánto pagar.</small></div>`}
      <div class="rs-next"><span>${r.faltaCargar ? 'Consumos del período cerrado' : 'Próximo resumen estimado'}<small>cierre ${fd(t.cierre)}</small></span><b>${money(r.prox)}${r.proxUsd > 0.004 ? `<small>${money(r.proxUsd, 'USD')}</small>` : ''}</b></div>
      ${r.cuotas.subs.length ? `<div class="rs-next rs-q"><span>Incluye suscripciones<small>${r.cuotas.subs.length} por mes</small></span><b>${money(r.cuotas.subsPer)}${r.cuotas.subsPerUsd > 0.004 ? `<small>${money(r.cuotas.subsPerUsd, 'USD')}</small>` : ''}</b></div>` : ''}
      ${r.cuotas.activas.length ? `<div class="rs-next rs-q"><span>Incluye cuotas del período<small>${r.cuotas.activas.length} compra${r.cuotas.activas.length > 1 ? 's' : ''} en cuotas</small></span><b>${money(r.cuotas.per - r.cuotas.subsPer)}${r.cuotas.perUsd - r.cuotas.subsPerUsd > 0.004 ? `<small>${money(r.cuotas.perUsd - r.cuotas.subsPerUsd, 'USD')}</small>` : ''}</b></div>
      <div class="rs-next rs-q"><span>Cuotas que faltan<small>entran una por mes en los próximos resúmenes</small></span><b>${money(r.cuotas.fut)}${r.cuotas.futUsd > 0.004 ? `<small>${money(r.cuotas.futUsd, 'USD')}</small>` : ''}</b></div>` : ''}
      <div class="actions left"><button class="btn sm" type="button" data-agt="${t.id}">${IC.plus}Agregar</button><button class="btn sm primary" type="button" data-acc="pagotarjeta" data-tarjeta="${t.id}" ${r.deudaTotal <= 0.004 ? 'disabled' : ''}>Pagar</button><button class="btn sm" type="button" data-acc="resumen" data-tarjeta="${t.id}" ${r.faltaCargar ? '' : 'disabled'} title="${r.faltaCargar ? '' : 'Disponible después del cierre'}">Cargar resumen</button><a class="btn sm" href="#tarjeta-${t.id}">Consumos</a></div>`); }).join('')}
  ${card(`<div class="row" style="border:0"><span class="ri n">${IC.link}</span><span class="rt"><b>Conexión con homebanking</b><small>No conectada. Hoy los resúmenes se cargan a mano; la app te recuerda hacerlo y te avisa antes del vencimiento.</small></span><button class="btn sm" type="button" id="btnHB">Ver cómo sería</button></div>`)}`;
  $$('[data-agt]', v).forEach(b => b.addEventListener('click', () => fAgregarTarjeta(b.dataset.agt)));
  $('#btnHB').addEventListener('click', () => hoja(cab('Conexión bancaria (futura)', 'Simulación de la alternativa B') + `<ol class="steps"><li>Autorizás la conexión con tu banco desde su sitio (nunca se pide tu clave en la app).</li><li>La app recibe cierres, vencimientos, resúmenes y consumos.</li><li>Los consumos se concilian con los que ya registraste para no contarlos dos veces.</li><li>El resumen se carga solo; vos sólo confirmás el pago.</li></ol><p class="muted small">No se desarrolla en esta etapa. En el formulario “Cargar resumen” podés probar una importación simulada.</p><div class="actions"><button class="btn primary" type="button" data-cerrar>Entendido</button></div>`));
}
function vTarjeta(v, id) {
  const t = tarjeta(id); if (!t) return nf(v);
  const ms = S.movs.filter(m => m.tarjeta === id || m.destino === id).sort((a, b) => b.fecha.localeCompare(a.fecha));
  v.innerHTML = `<section class="hero fin sm"><div class="hero-top"><span>${esc(t.nombre)} · ${esc(t.emisor)}</span></div><div class="hero-amt">${deudaTxt(resumenTarjeta(t))}</div><div class="hero-var">A pagar · próximo cierre ${fd(t.cierre)}${(() => { const r = resumenTarjeta(t); return r.cuotas.fut + r.cuotas.futUsd > 0.004 ? ' · faltan ' + money(r.cuotas.fut) + (r.cuotas.futUsd > 0.004 ? ' + ' + money(r.cuotas.futUsd, 'USD') : '') + ' en cuotas' : ''; })()}</div></section>
  <div class="quick"><button class="chipb" type="button" id="tjAg">${IC.plus}Agregar compra, cuotas o suscripción</button></div>
  ${(() => { const q = cuotasTarjeta(t); return q.subs.length ? card(`<div class="ch"><h2>Suscripciones</h2><span class="muted small">${money(q.subsPer)}${q.subsPerUsd > 0.004 ? ' + ' + money(q.subsPerUsd, 'USD') : ''} por mes</span></div><div class="list">${q.subs.map(x => `<button type="button" class="row mv" data-sub="${esc(x.id)}"><span class="ri g">${IC.reloj}</span><span class="rt"><b>${esc(x.nombre)}</b><small>Todos los meses · ${esc(cat(x.cat).corto)}</small></span><span class="rv"><b>${money(x.monto, x.moneda)}</b></span></button>`).join('')}</div>`) : ''; })()}
  ${(() => { const q = cuotasTarjeta(t); return q.activas.length ? card(`<h2>Compras en cuotas</h2><div class="list">${q.activas.map(({ m, k, rest }) => `<button type="button" class="row mv" data-mov="${esc(m.id)}"><span class="ri g">${IC.tarjeta}</span><span class="rt"><b>${esc(m.desc)}</b><small>Cuota ${k} de ${m.cuotas} en este resumen · ${m.financ ? 'con interés' : 'sin interés'}</small><small class="mvmedio">Faltan ${rest} · ${money(m.consumo * rest, m.moneda)}</small></span><span class="rv"><b>${money(m.consumo, m.moneda)}</b></span></button>`).join('')}</div><p class="muted small">Cada cuota entra sola en el resumen que le corresponde, cuando cargás el resumen del período anterior.</p>`) : ''; })()}
  ${card(`<p class="muted small" style="margin-top:0">Cada consumo cuenta como gasto el día de la compra; las compras en cuotas cuentan una cuota por mes. Pagar el resumen cancela la deuda y no vuelve a contarse como gasto.</p><h2>Consumos y pagos</h2><div class="list">${ms.slice(0, 3).map(movFila).join('') || '<p class="muted">Sin movimientos.</p>'}</div>${ms.length ? verTodos('movimientos?cuenta=' + id) : ''}`)}
  ${card(`<div class="row" style="border:0"><span class="ri n">${IC.basura || IC.x}</span><span class="rt"><b>Vaciar la tarjeta</b><small>Borra todas sus compras, cuotas, suscripciones y el resumen, para cargar todo de nuevo.</small></span><button class="btn sm" type="button" id="tjVac">Vaciar</button></div>`)}`;
  $('#tjAg', v).addEventListener('click', () => fAgregarTarjeta(id)); $('#tjVac', v).addEventListener('click', () => fVaciarTarjeta(id));
  $$('[data-sub]', v).forEach(b => b.addEventListener('click', () => fSuscripcion(id, b.dataset.sub)));
}
function vDeudas(v, c) {
  v.innerHTML = `<section class="hero fin sm"><div class="hero-top"><span>A pagar en los próximos resúmenes</span></div><div class="hero-amt">${money(c.aPagar)}</div><div class="hero-var">Deuda total, con las cuotas que faltan: ${money(c.deudas)}</div></section>
  ${card(`<h2>Por tarjeta</h2><div class="list">${S.tarjetas.map(t => { const r = resumenTarjeta(t); return fila('tarjeta-' + t.id, IC.tarjeta, esc(t.nombre + ' · ' + t.emisor), (r.aPagarUsd > 0.004 ? `Pesos ${money(r.aPagar)} · Dólares ${money(r.aPagarUsd, 'USD')} · ` : '') + (r.cuotas.fut + r.cuotas.futUsd > 0.004 ? 'faltan ' + money(r.cuotas.fut) + (r.cuotas.futUsd > 0.004 ? ' + ' + money(r.cuotas.futUsd, 'USD') : '') + ' en cuotas' : 'sin cuotas pendientes'), money(r.aPagarTot), 'a pagar'); }).join('')}
    ${S.prestamos.filter(p => p.sentido === 'recibido' && p.saldo > 0).map(p => fila('prestamos', IC.prestamo, 'Préstamo de ' + esc(p.persona), 'Vence ' + fd(p.vence), money(p.saldo, p.moneda), '')).join('') || ''}</div>`)}`;
}
function vPrestamos(v, c) {
  v.innerHTML = `<section class="hero fin sm"><div class="hero-top"><span>Préstamos</span></div><div class="hero-amt">${money(c.creditos)} <small>por cobrar</small></div><div class="hero-var">Deudas por préstamos: ${money(c.deudaPrest)}</div></section>
  <div class="quick"><button class="chipb" type="button" data-acc="prestamo">${IC.prestamo}Registrar préstamo</button></div>
  ${card(`<h2>Abiertos</h2><div class="list">${S.prestamos.filter(p => p.saldo > 0.004).map(p => `<div class="row"><span class="ri ${p.sentido === 'dado' ? 'f' : 'g'}">${IC.prestamo}</span><span class="rt"><b>${esc(p.persona)}</b><small>${p.sentido === 'dado' ? 'Te debe' : 'Le debés'} · vence ${fd(p.vence)}</small></span><span class="rv"><b>${money(p.saldo, p.moneda)}</b><small>de ${money(p.capital, p.moneda)}</small></span><button class="btn sm" type="button" data-acc="prestamo" data-prestamo="${esc(p.id)}">${p.sentido === 'dado' ? 'Cobrar' : 'Pagar'}</button></div>`).join('') || '<p class="muted">No hay préstamos abiertos.</p>'}</div>`)}`;
}
/* ================= INVERSIONES ================= */
const distBar = (ps) => { const tot = ps.reduce((s, x) => s + vArs(x), 0) || 1; return `<span class="stack sm">${ps.map((x, i) => `<i style="flex:${vArs(x)};background:${PAL[i % PAL.length]}" title="${esc(x.ticker)} ${pct(vArs(x) / tot, 0)}"></i>`).join('')}</span>`; };
function vPlataforma(v, id, c) {
  const p = c.invPlat.find(x => x.id === id); if (!p) return nf(v);
  const tot = p.val || 1;
  v.innerHTML = `<section class="hero inv sm"><div class="hero-top"><span>${platBadge(p, 'xs')} ${esc(p.nombre)}${S.modo === 'propio' ? '' : ' · DEMO'}</span></div><div class="hero-amt">${money(p.total)}</div><div class="hero-var">Rendimiento <b>${money(p.res, 'ARS', true)} (${pct(p.costo ? p.res / p.costo : 0, 1, true)})</b></div></section>
  <div class="stats4"><div><small>Disponible</small><b>${money(p.cash)}</b></div><div><small>Aportado</small><b>${money(p.aportado)}</b></div><div><small>Valuación</small><b>${money(p.val)}</b></div><div><small>Aportado en el mes</small><b>${money(p.aporteMes)}</b></div></div>
  <div class="quick"><button class="chipb" type="button" data-acc="inversion" data-plat="${id}">${IC.invertir}Comprar o vender</button><button class="chipb" type="button" data-acc="transferencia" data-destino="${p.cc.id}">${IC.transferir}Aportar</button><button class="chipb" type="button" data-acc="transferencia" data-cuenta="${p.cc.id}" data-destino="banco">${IC.transferir}Retirar</button></div>
  ${card(`<h2>Activos</h2>${distBar(p.ps)}<div class="list">${p.ps.map((x, i) => { const r = valorPos(x) - x.costo; return `<a class="row" href="#activo-${x.id}"><span class="sq" style="background:${PAL[i % PAL.length]}"></span><span class="rt"><b>${esc(x.ticker)}</b><small>${esc(x.nombre)} · ${pct(vArs(x) / tot, 0)}</small></span><span class="rv"><b>${money(valorPos(x), x.moneda)}</b><small class="${r >= 0 ? 'pos' : 'neg'}">${pct(x.costo ? r / x.costo : 0, 1, true)}</small></span>${IC.flecha}</a>`; }).join('') || '<p class="muted">Sin activos.</p>'}</div>`)}`;
}
function vActivo(v, id) {
  const p = pos(id); if (!p) return nf(v);
  const val = valorPos(p), r = val - p.costo, ms = S.movs.filter(m => m.pos === id).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const fci = p.clase === 'FCI', ppc = p.cant ? p.costo / p.cant : 0, deIol = p.origen === 'IOL' && plat(p.plat)?.vinc, cat = catDe(p);
  const dato = (k, val2, cls = '') => `<div class="fd-r"><span>${k}</span><b class="${cls}">${val2}</b></div>`;
  const fuente = p.precioFuente === 'precio de compra' ? '<span class="warn">sin precio actual: se usa el de compra</span>' : esc((p.precioFuente || 'manual') + (p.precioHora ? ' · ' + p.precioHora : ''));
  v.innerHTML = `<section class="hero inv sm"><div class="hero-top"><span>${esc(p.ticker)} · ${esc(plat(p.plat).nombre)}</span></div><div class="hero-amt">${money(val, p.moneda)}</div><div class="hero-var ip-res"><span><b class="${r >= 0 ? 'up' : 'dn'}">${money(r, p.moneda, true)} (${pct(p.costo ? r / p.costo : 0, 1, true)})</b>${p.moneda !== 'ARS' ? ' · ≈ ' + money(vArs(p)) : ''}</span></div></section>
  ${card(`<h2>${esc(p.nombre)}</h2><div class="fd">
    ${dato('Plataforma', esc(plat(p.plat).nombre))}${dato('Tipo', esc(p.clase) + ' · ' + CAT_N[cat])}${dato('Moneda', p.moneda === 'USD' ? 'Dólares' : 'Pesos')}
    <h3>Compra</h3>${fci ? '' : dato('Unidades', nfq.format(p.cant)) + dato('Precio promedio de compra', money(ppc, p.moneda))}${dato('Capital invertido', money(p.costo, p.moneda))}${p.fechaCompra ? dato('Fecha de compra', fd(String(p.fechaCompra).slice(0, 10))) : ''}
    <h3>Hoy</h3>${fci ? '' : dato('Precio actual', money(p.precio, p.moneda))}${dato('Valor actual', money(val, p.moneda))}${dato('Ganancia o pérdida', money(r, p.moneda, true), r >= 0 ? 'pos' : 'neg')}${dato('Rendimiento', pct(p.costo ? r / p.costo : 0, 2, true), r >= 0 ? 'pos' : 'neg')}${dato('Precio', fuente)}
  </div>`)}
  ${fci && fciSinVinculo(p) ? `<div class="nstrip w fv-strip">${IC.info}<span>Este fondo <b>no se actualiza solo</b>: no está vinculado a su cuotaparte. Vinculalo una vez y desde ahí suma lo que rinde cada día.</span></div><div class="quick"><button class="chipb on2" type="button" id="aVin">${IC.reloj}Vincular con su cuotaparte</button></div>` : ''}
  ${fci && p.fondo && p.origen !== 'IOL' ? `<p class="muted small fv-nota">Cuotaparte ${money(p.precio, p.moneda)} al ${esc(p.precioHora || '')} · ${esc(p.fondo)} · CAFCI vía ArgentinaDatos. Se publica con uno o dos días hábiles de demora.${p.fondoAuto ? ' Vinculado automáticamente por su código: si no coincide con tu plataforma, tocá «Vincular de nuevo».' : ''} <button type="button" class="link" id="aVin">Vincular de nuevo</button></p>` : ''}
  <div class="quick">${!fci && !deIol ? `<button class="chipb" type="button" id="aPr">${IC.reloj}Precio de hoy</button>` : ''}${!deIol ? `<button class="chipb" type="button" id="aEd">${IC.editar || IC.plus}Corregir compra</button>` : ''}<button class="chipb" type="button" id="aCat">${IC.info}Clasificación</button></div>
  ${!deIol ? `<div class="quick"><button class="chipb" type="button" data-acc="inversion" data-plat="${p.plat}" data-pos="${p.id}" data-op="compra">${IC.invertir}Comprar más</button><button class="chipb" type="button" data-acc="inversion" data-plat="${p.plat}" data-pos="${p.id}" data-op="venta">${IC.transferir}Vender o rescatar</button></div>` : '<p class="muted small" style="padding:0 4px">Las compras, ventas y precios de este activo vienen de IOL al actualizar.</p>'}
  ${card(`<h2>Historial de operaciones</h2><div class="list">${ms.map(movFila).join('') || '<p class="muted">Sin operaciones registradas.</p>'}</div>`)}`;
  $('#aPr', v)?.addEventListener('click', () => fPrecioManual(p.id));
  $('#aEd', v)?.addEventListener('click', () => fEditarCompra(p.id));
  $('#aCat', v).addEventListener('click', () => fClasificar(p.id));
  $('#aVin', v)?.addEventListener('click', () => fVincularFondo(p.id));
}
function fEditarCompra(id) {
  const x = pos(id); if (!x) return; const fci = x.clase === 'FCI', ppc = x.cant ? x.costo / x.cant : 0, coma = (n) => String(Math.round(n * 1e4) / 1e4).replace('.', ',');
  form({ titulo: 'Corregir compra de ' + x.ticker, sub: 'Datos de adquisición', fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>${fci ? 'Cambiá lo que pusiste en total en este fondo. El valor de hoy no cambia.' : 'Cambiá unidades y precio promedio de compra. El precio de hoy no cambia.'}</span></div>
      ${fci ? `<label>Capital invertido (${x.moneda === 'USD' ? 'US$' : '$'})<input name="ci" inputmode="decimal" value="${coma(x.costo)}"></label>` : `<div class="two"><label>Unidades<input name="cant" inputmode="decimal" value="${coma(x.cant)}"></label><label>Precio promedio de compra<input name="ppc" inputmode="decimal" value="${coma(ppc)}"></label></div><label>Comisiones <span class="opc">(opcional)</span><input name="com" inputmode="decimal" placeholder="0"></label>`}`,
    validar: (d) => fci ? (num(d.ci) > 0 ? [] : [{ t: 'Ingresá el capital invertido.' }]) : (num(d.cant) > 0 && num(d.ppc) > 0 ? [] : [{ t: 'Ingresá unidades y precio promedio.' }]),
    efecto: (d) => { const c2 = fci ? num(d.ci) : num(d.cant) * num(d.ppc) + (num(d.com) || 0), v2 = fci ? valorPos(x) : num(d.cant) * x.precio; return `capital invertido <b>${money(c2, x.moneda)}</b> · valor hoy ${money(v2, x.moneda)} · resultado <b>${money(v2 - c2, x.moneda, true)}</b>`; },
    aplicar: (d) => { if (fci) x.costo = num(d.ci); else { x.cant = num(d.cant); x.costo = x.cant * num(d.ppc) + (num(d.com) || 0); } return { titulo: 'Compra corregida' }; } });
}
function fClasificar(id) {
  const x = pos(id); if (!x) return; const auto = (() => { const c0 = x.cat; delete x.cat; const r = catDe(x); if (c0) x.cat = c0; return r; })();
  form({ titulo: 'Clasificación de ' + x.ticker, sub: 'Renta fija, mixta o variable', fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>${auto !== 'otros' ? `Según ${x.clase === 'FCI' ? 'la categoría oficial del fondo' : 'el tipo de instrumento'}: <b>${CAT_N[auto]}</b>.` : 'No hay un dato que confirme su categoría. Elegila si la conocés (figura en el reglamento o la ficha del fondo).'}</span></div>
      <label>Clasificación<select name="c"><option value="">Automática (${CAT_N[auto]})</option>${CAT_ORD.filter(k => k !== 'liquidez').map(k => `<option value="${k}" ${x.cat === k ? 'selected' : ''}>${CAT_N[k]}</option>`).join('')}</select></label>`,
    validar: () => [], efecto: (d) => `${esc(x.ticker)} pasa a <b>${CAT_N[d.c || auto]}</b>`,
    aplicar: (d) => { if (d.c) x.cat = d.c; else delete x.cat; return { titulo: 'Clasificación guardada' }; } });
}
function vOperaciones(v) {
  const ms = S.movs.filter(m => (['compra', 'venta'].includes(m.tipo) || m.aporte || m.retiro) && (!UI.opPlat || (m.plat || (cuenta(m.destino)?.plataforma) || (cuenta(m.cuenta)?.plataforma)) === UI.opPlat)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  v.innerHTML = card(`<div class="seg">${[['', 'Todas'], ...S.plataformas.map(p => [p.id, p.nombre])].map(([k, t]) => `<button type="button" data-op="${k}" aria-pressed="${UI.opPlat === k}">${t}</button>`).join('')}</div><div class="list" style="margin-top:10px">${ms.map(movFila).join('') || '<p class="muted">Sin operaciones.</p>'}</div>`);
  $$('[data-op]', v).forEach(b => b.addEventListener('click', () => { UI.opPlat = b.dataset.op; render(); }));
}

/* ================= ANÁLISIS ================= */
const tabsAnalisis = (k) => `<div class="tabs2" role="tablist"><a role="tab" href="#analisis-gastos" aria-selected="${k === 'gastos'}">${IC.gasto}Gastos</a><a role="tab" href="#analisis-cartera" aria-selected="${k === 'cartera'}">${IC.inversiones}Cartera</a></div>`;
/* ================= METAS ================= */
function vMetas(v, c) {
  const ms = metasOrden(), hechas = S.metas.filter(m => m.estado === 'realizada');
  const grupo = (e, t) => { const xs = ms.filter(m => avanceMeta(m).estado === e); return xs.length ? `<h3 class="gh">${t} <span>${xs.length}</span></h3>${xs.map(metaCard).join('')}` : ''; };
  v.innerHTML = `${card(`<h2>Con qué dinero se miden</h2><div class="fuentes"><div><i class="dot" style="background:#477DC4"></i><small>Disponible del mes</small><b>${money(Math.max(0, c.disponible))}</b></div><div><i class="dot" style="background:#8068C7"></i><small>Inversiones</small><b>${money(c.invertido)}</b></div><div><i class="dot" style="background:#263B5A"></i><small>Capital inicial</small><b>propio de cada meta</b></div></div>
    <p class="muted small">Todas las metas miden su avance contra el mismo dinero, según las fuentes que elegiste para cada una. Cuando usás una meta, marcala como <b>realizada</b>: se registra el gasto y deja de contarse.</p>`)}
  <div class="quick"><button class="chipb" type="button" data-acc="meta">${IC.plus}Nueva meta</button></div>
  ${grupo('alcanzada', 'Alcanzadas')}${grupo('en progreso', 'En progreso')}${grupo('pendiente', 'Pendientes')}
  ${hechas.length ? `<h3 class="gh">Realizadas <span>${hechas.length}</span></h3>${card(`<div class="list">${hechas.map(m => `<div class="row"><span class="ri f">${IC.ok}</span><span class="rt"><b>${esc(m.nombre)}</b><small>Realizada el ${fd(m.realizada.fecha)} · ${esc(nombreDe(m.realizada.cuenta))}</small></span><span class="rv"><b>${money(m.realizada.importe, m.realizada.moneda)}</b></span></div>`).join('')}</div>`)}` : ''}`;
}
function metaCard(m) {
  const a = avanceMeta(m), F = m.fuentes;
  const fu = [F.liquido && 'Disponible del mes', F.inversiones && 'Inversiones', F.inicial && 'Capital inicial'].filter(Boolean).join(' + ') || 'Sin fuentes';
  return card(`<div class="mc-head"><span class="ri v">${IC[m.icono] || IC.meta}</span><span><b><a class="mc-t" href="#meta-${m.id}">${esc(m.nombre)}</a></b><small>${esc(fu)}${m.fecha ? ' · ' + fd(m.fecha) : ''}</small></span>${chipEst(a.estado)}</div>
    <div class="mc-amt"><b>${money(a.acum, m.moneda)}</b><span>de ${money(m.objetivo, m.moneda)}</span><em>${pct(a.pct, 0)}</em></div>
    <span class="mbar">${a.partes.map(x => `<i style="width:${Math.min(100, x.v / m.objetivo * 100).toFixed(1)}%;background:${x.c}" title="${esc(x.k)}"></i>`).join('')}</span>
    <div class="mparts">${a.partes.map(x => `<span><i class="dot" style="background:${x.c}"></i>${esc(x.k)} ${money(x.v, m.moneda)}</span>`).join('')}</div>
    <div class="mc-foot"><span>${a.estado === 'alcanzada' ? 'Objetivo cubierto' : 'Falta ' + money(a.falta, m.moneda)}</span><span class="mc-act">${F.inicial ? `<button class="link" type="button" data-acc="aportemeta" data-meta="${m.id}">${IC.plus} Capital</button>` : ''}<button class="link" type="button" data-acc="meta" data-meta="${m.id}">Editar</button><button class="btn sm ${a.estado === 'alcanzada' ? 'primary' : ''}" type="button" data-acc="realizada" data-meta="${m.id}">Realizado</button></span></div>`, 'mc');
}

/* ================= OPORTUNIDADES (consultor) ================= */
function vOportunidades(v, c) {
  const tot = c.valPos || 1, top = S.posiciones.slice().sort((a, b) => vArs(b) - vArs(a))[0];
  const pesos = S.posiciones.filter(p => p.expo === 'Pesos').reduce((s, p) => s + vArs(p), 0) / tot;
  const metasUsd = S.metas.filter(m => m.moneda === 'USD' && avanceMeta(m).estado !== 'alcanzada').length;
  const real = rend6m() - S.benchmarks.find(b => b.k === 'Inflación').v;
  const est = { nueva: 'nueva', seguimiento: 'en seguimiento', descartada: 'descartada', registrada: 'registrada' };
  const diag = [
    [pct(vArs(top) / tot, 0), 'en ' + top.ticker, 'Concentración', vArs(top) / tot > 0.25 ? 'r' : 'f', 'oportunidad-o1'],
    [pct(pesos, 0), 'en pesos', `Moneda · ${metasUsd} metas en dólares`, pesos > 0.5 ? 'w' : 'f', 'oportunidad-o4'],
    [String(new Set(S.posiciones.map(p => p.clase)).size), 'tipos de activo', 'Diversificación', 'f', 'cartera-diversificacion'],
    [pct(real, 1, true), 'vs inflación', 'Rendimiento real 6 m', real < 0 ? 'r' : 'f', 'analisis-cartera']];
  v.innerHTML = `<div class="cons"><span class="ri v">${IC.oportunidades}</span><span><b>Consultor de inversiones</b><small>Analiza tu cartera, explica y fundamenta. No ejecuta operaciones. Ejemplos simulados.</small></span></div>
  ${card(`<h2>Diagnóstico de tu cartera</h2><div class="diag">${diag.map(d => `<a href="#${d[4]}" class="dg ${d[3]}"><b>${esc(d[0])}</b><span>${esc(d[1])}</span><small>${esc(d[2])}</small></a>`).join('')}</div>`)}
  ${card(`<div class="ch"><h2>Recomendaciones</h2><span class="tag">simuladas</span></div><div class="list">${S.oportunidades.map(o => `<a class="row op-${o.tipo.toLowerCase()}" href="#oportunidad-${o.id}"><span class="ri ${o.tipo === 'Riesgo' ? 'g' : o.tipo === 'Revisión' ? 'n' : 'v'}">${o.tipo === 'Riesgo' ? IC.alerta : IC.oportunidades}</span><span class="rt"><b>${esc(o.titulo)}</b><small>${esc(o.tipo)} · ${esc(pos(o.pos)?.ticker || '')}</small></span>${chipEst(est[o.estado])}${IC.flecha}</a>`).join('')}</div>`)}
  ${card(`<div class="ch"><h2>Mercado</h2><span class="tag">DEMO</span></div><div class="mkt">${S.mercado.map(m => `<div><small>${esc(m.k)}</small><b>${esc(m.v)}</b><span class="${m.d.startsWith('−') ? 'neg' : 'pos'}">${esc(m.d)}</span><em>${esc(m.t)}</em></div>`).join('')}</div>`)}
  ${card(`<h2>Activos en seguimiento</h2><div class="list">${S.seguimiento.filter(s => pos(s.pos)).map(s => fila('activo-' + s.pos, '', esc(pos(s.pos).ticker), esc(s.motivo), money(valorPos(pos(s.pos)), pos(s.pos).moneda), '')).join('')}</div>`)}
  ${card(`<h2>Aprendé</h2>${S.aprende.map(([t, d]) => `<details class="ap"><summary>${esc(t)}</summary><p>${esc(d)}</p></details>`).join('')}`)}`;
}
function vOportunidad(v, id, c) {
  const o = S.oportunidades.find(x => x.id === id); if (!o) return nf(v);
  const p = pos(o.pos), peso = p ? vArs(p) / (c.valPos || 1) : 0;
  const sec = (n, t, body) => `<div class="os"><span class="on">${n}</span><div><h3>${t}</h3>${body}</div></div>`;
  v.innerHTML = card(`<span class="tag">${esc(o.tipo)} · simulado</span><h2 style="margin:8px 0 12px;font-size:19px">${esc(o.titulo)}</h2>
    ${sec(1, 'Qué está sucediendo', `<p>${esc(o.sucede)}</p>`)}
    ${sec(2, 'Por qué prestarle atención', `<p>${esc(o.atencion)}</p>`)}
    ${sec(3, 'Alternativas', `<div class="scroll"><table class="alt"><thead><tr><th>Opción</th><th>Riesgo</th><th>Liquidez</th><th>Nota</th></tr></thead><tbody>${o.alternativas.map(a => `<tr>${a.map((x, i) => `<td>${i === 0 ? '<b>' + esc(x) + '</b>' : esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)}
    ${sec(4, 'Relación con tu cartera', `<p>${esc(o.cartera)}</p>${p ? `<p class="muted small">${esc(p.ticker)} pesa ${pct(peso, 1)} de tu cartera · ${money(valorPos(p), p.moneda)}.</p>` : ''}`)}
    ${sec(5, 'Riesgos', `<p>${esc(o.riesgos)}</p>`)}
    ${sec(6, 'Qué mejoraría en tu distribución', `<div class="mej">${o.mejora.map(([k, a, b]) => `<div><span>${esc(k)}</span><span class="ht"><i style="width:${a}%;background:#9AA4B5"></i></span><b>${a}%</b><span class="ht"><i style="width:${b}%;background:#8068C7"></i></span><b>${b}%</b></div>`).join('')}<small class="muted">gris: hoy · violeta: con el cambio (simulado)</small></div>`)}
    ${sec(7, 'Información que respalda', `<p>${esc(o.datos)}</p><p class="muted small"><b>Qué invalidaría este análisis:</b> ${esc(o.invalida)}</p>`)}
    <div class="aprende"><b>Aprendé · ${esc(o.aprende[0])}</b><p>${esc(o.aprende[1])}</p></div>
    <div class="actions">${o.accion ? `<button class="btn primary" type="button" data-acc="inversion" data-plat="${o.accion.plat}" ${o.accion.pos ? `data-pos="${o.accion.pos}"` : ''} ${o.accion.nuevo ? `data-nuevo="${o.accion.nuevo}"` : ''} data-op="${o.accion.op}" data-opor="${o.id}">Registrar una operación</button>` : ''}<button class="btn" type="button" data-est="seguimiento">Seguir</button><button class="btn" type="button" data-est="descartada">Descartar</button></div>
    <p class="muted small">El consultor no ejecuta nada: “Registrar una operación” abre el formulario para que decidas vos.</p>`);
  $$('[data-est]', v).forEach(b => b.addEventListener('click', () => { o.estado = b.dataset.est; guardar(); toast(b.dataset.est === 'seguimiento' ? 'Quedó en seguimiento' : 'Recomendación descartada'); location.hash = 'oportunidades'; }));
}
const nf = (v) => { v.innerHTML = card('<p>No encontrado.</p>'); };

/* ================= hoja inferior y formularios ================= */
let lastFocus = null;
function hoja(html, mount) { lastFocus = document.activeElement; const s = $('#sheet'); s.dataset.guia = ''; s.innerHTML = html; $('#overlay').hidden = false; document.body.classList.add('lock'); $$('[data-cerrar]', s).forEach(b => b.addEventListener('click', cerrarHoja)); mount && mount(s); (s.querySelector('input,select,button:not(.x)') || s).focus(); }
function cerrarHoja() { $('#overlay').hidden = true; $('#sheet').innerHTML = ''; document.body.classList.remove('lock'); lastFocus?.focus?.(); }
$('#overlay').addEventListener('click', (e) => { if (e.target.id === 'overlay') cerrarHoja(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#overlay').hidden) cerrarHoja(); });
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2800); }
const cab = (t, s) => `<div class="sh"><div><h2 id="shT">${t}</h2>${s ? `<small>${s}</small>` : ''}</div><button class="x" type="button" data-cerrar aria-label="Cerrar">${IC.x}</button></div>`;
const num = (x) => { if (x == null || x === '') return NaN; const s = String(x).trim(); return +(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); };
const optC = (c, sel) => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${esc(nombreDe(c.id))} · ${money(c.saldo, c.moneda)}</option>`;
const optsFin = (sel, f = () => true) => finCuentas().filter(f).map(c => optC(c, sel)).join('');
const optsTodas = (sel) => `<optgroup label="Finanzas">${optsFin(sel)}</optgroup><optgroup label="Inversiones (plataformas)">${S.cuentas.filter(c => c.plataforma).map(c => optC(c, sel)).join('')}</optgroup>`;
const fechaCampo = () => `<label>Fecha y hora<input type="datetime-local" name="fecha" value="${ahora()}" required></label>`;
const nuevoId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);

function centroAcciones() { hoja(cab('Acciones rápidas', '¿Qué querés hacer?') + `<div class="acc abiertas sheetacc">${ACC.map(([id, t, ic]) => `<button class="accb acc-${id}" type="button" data-acc="${id}">${ic}<span>${t}</span></button>`).join('')}</div>`); }
function abrirAccion(a, d = {}) {
  if (a === 'movimientos') { cerrarHoja(); UI.filtro = { tipo: '', cuenta: '', q: '', mes: '' }; location.hash = 'movimientos'; return; }
  ({ gasto: fGasto, ingreso: fIngreso, transferencia: fTransferencia, inversion: fInversion, prestamo: fPrestamo, pagotarjeta: fPagoTarjeta, resumen: fResumen, nuevatarjeta: fNuevaTarjeta, meta: fMeta, aportemeta: fAporteMeta, realizada: fRealizada, categoria: fCategoria, borrarcat: fBorrarCat, masinv: masInv, infoinv: infoInv, reclasif: fReclasificar })[a]?.(d);
}
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-ojo]'); if (o) { UI.oculto = !UI.oculto; render(); return; }
  if (e.target.closest('[data-mon]')) { e.preventDefault(); UI.mon = UI.mon === 'ARS' ? 'USD' : 'ARS'; render(); return; }
  if (e.target.closest('[data-reco]')) { e.preventDefault(); cerrarHoja(); fReconectar(); return; }
  const nt = e.target.closest('[data-notif]'); if (nt) { centroAvisos(nt.dataset.notif); return; }
  const b = e.target.closest('[data-acc]'); if (b && !b.disabled) { e.preventDefault(); abrirAccion(b.dataset.acc, { ...b.dataset }); return; }
  const m = e.target.closest('[data-mov]'); if (m) { detalleMov(m.dataset.mov); return; }
  const h = e.target.closest('tr[data-href]'); if (h && !e.target.closest('a')) location.hash = h.dataset.href;
});
addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; const t = e.target.closest?.('tr[data-mov],tr[data-href]'); if (!t) return; e.preventDefault(); t.dataset.mov ? detalleMov(t.dataset.mov) : (location.hash = t.dataset.href); });

function form({ titulo, sub, campos, validar, efecto, aplicar, guia, fin }) {
  hoja(cab(titulo, sub) + `<form class="frm" novalidate>${campos}<div class="msg" aria-live="polite"></div><div class="prev" hidden></div><div class="actions"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="submit">Confirmar</button></div></form>`, (s) => {
    const f = $('form', s), leer = () => Object.fromEntries(new FormData(f));
    const upd = () => { const d = leer(), err = validar(d); $('.msg', s).innerHTML = err.map(x => `<div class="${x.aviso ? 'w' : 'e'}">${x.aviso ? '⚠' : '✕'} ${esc(x.t)}</div>`).join(''); const ok = !err.some(x => !x.aviso); const p = $('.prev', s); p.hidden = !ok; if (ok) p.innerHTML = '<b>Al confirmar:</b> ' + efecto(d); return ok; };
    f.addEventListener('input', upd);
    f.addEventListener('change', (e) => { if (e.target.dataset.redraw !== undefined && f._redraw) f._redraw(leer()); upd(); });
    f.addEventListener('submit', (e) => { e.preventDefault(); if (!upd()) return; const r = aplicar(leer()); const nuevas = revisarMetas(); guardar(); if (fin) { cerrarHoja(); fin(r); } else exito(r, nuevas); });
    s._upd = upd;
  });
  $('#sheet').dataset.guia = guia || '';
  return $('#sheet form');
}
function exito(r, metasNuevas = []) {
  hoja(`<div class="done"><span class="okc">${IC.ok}</span><h2 id="shT">${esc(r.titulo)}</h2><p>${r.efecto}</p></div>
  ${metasNuevas.length ? `<div class="metaok">${IC.meta}<span><b>¡${esc(conNombre('Felicitaciones'))}! Meta alcanzada</b><small>${esc(metasNuevas.join(', '))} llegó al 100%.</small></span></div>` : ''}
  <div class="actions col">${r.simple ? '<button class="btn primary" type="button" data-cerrar>Listo</button>' : `${r.id ? '<button class="btn primary" type="button" id="bVer">Ver movimiento</button>' : ''}<button class="btn" type="button" id="bOtra">Otra operación</button><button class="btn" type="button" id="bVolver">Volver al inicio</button>`}</div>`, (s) => {
    $('#bVer', s)?.addEventListener('click', () => { cerrarHoja(); detalleMov(r.id); });
    $('#bOtra', s)?.addEventListener('click', centroAcciones);
    $('#bVolver', s)?.addEventListener('click', () => { cerrarHoja(); location.hash = 'inicio'; render(); });
  });
  render();
}

// 0.4.8: cuotas de 1 a 36, con o sin interés
function planCuotas(x) {
  const imp = num(x.importe) || 0, n = Math.max(1, +x.cuotas || 1), con = n > 1 && !!x.conint, tasa = con ? num(x.tasa) || 0 : 0, tipo = x.tipotasa === 'tna' ? 'tna' : 'recargo';
  let total = imp;
  if (con && tasa > 0) { if (tipo === 'recargo') total = imp * (1 + tasa / 100); else { const i = tasa / 100 / 12; total = n * imp * i / (1 - Math.pow(1 + i, -n)); } }
  total = Math.round(total * 100) / 100; return { imp, n, con, tasa, tipo, total, cuota: Math.round(total / n * 100) / 100, interes: Math.round((total - imp) * 100) / 100 };
}
const cuotasCampos = (v = {}) => `<label class="cuotas">Cuotas<select name="cuotas" data-redraw>${Array.from({ length: 36 }, (_, i) => i + 1).map(n => `<option value="${n}" ${(v.n || 1) === n ? 'selected' : ''}>${n === 1 ? '1 pago' : n + ' cuotas'}</option>`).join('')}</select></label>
  <div class="cint" hidden><label class="tgl"><input type="checkbox" name="conint" data-redraw ${v.con ? 'checked' : ''}><span class="tgl-ui" aria-hidden="true"></span><span class="tgl-t"><b>Con interés</b><small class="tgl-off">Apagado: la compra es sin interés</small><small class="tgl-on">Ingresá la tasa y te muestro cuánto pagás</small></span></label></div>
  <div class="cint-d" hidden><div class="two"><label>Tasa (%)<input name="tasa" inputmode="decimal" placeholder="Ej.: 25" value="${v.tasa ? String(v.tasa).replace('.', ',') : ''}"></label><label>Tipo de tasa<select name="tipotasa"><option value="recargo">Recargo total</option><option value="tna" ${v.tipo === 'tna' ? 'selected' : ''}>TNA anual</option></select></label></div></div>
  <div class="cplan" hidden></div>`;
function pintarPlan(f, esTarjeta, mo) {
  const x = Object.fromEntries(new FormData(f)), P = planCuotas(x), box = $('.cplan', f), on = esTarjeta(x);
  $('.cint', f).hidden = !on || P.n < 2; $('.cint-d', f).hidden = !on || P.n < 2 || !P.con; box.hidden = !on || P.n < 2 || !(P.imp > 0);
  if (!box.hidden) box.innerHTML = `<div class="cp-k"><span><small>${P.n} cuotas de</small><b>${money(P.cuota, mo(x))}</b></span><span><small>Total a pagar</small><b>${money(P.total, mo(x))}</b></span><span><small>${P.con ? 'Intereses' : 'Interés'}</small><b class="${P.interes > 0 ? 'neg' : 'pos'}">${P.con ? (P.tasa > 0 ? '+' + money(P.interes, mo(x)) + ' (' + pct(P.interes / P.imp, 1) + ')' : 'Ingresá la tasa') : 'Sin interés'}</b></span></div>${P.con && P.tipo === 'tna' && P.tasa > 0 ? '<small class="muted">Con TNA se calcula como un préstamo en cuotas iguales (sistema francés), sin IVA ni otros cargos.</small>' : ''}`;
}
// compra con tarjeta: ¿ya está dentro de un resumen cargado?
const compraCerrada = (m) => { const t = tarjeta(m.tarjeta); return !!(t && t.resumen && t.resumen.cierre && String(m.fecha).slice(0, 10) <= t.resumen.cierre); };
function ajustarDeudaCompra(m, delta) { const t = tarjeta(m.tarjeta); if (!t || compraCerrada(m) || !delta) return; if (m.moneda === 'USD') t.abiertoUsd = Math.round(((t.abiertoUsd || 0) + delta) * 100) / 100; else t.abierto = Math.round((t.abierto + delta) * 100) / 100; }
// 0.5.3: anular o cambiar de fecha ingresos, gastos con cuenta y ajustes
const anulable = (m) => !m.virtual && !m.reclasif && !m.rend && !!m.cuenta && !m.destino && ((m.tipo === 'ingreso') || (m.tipo === 'gasto' && !m.tarjeta) || m.tipo === 'ajuste');
const efectoSaldo = (m) => m.tipo === 'ingreso' ? m.importe : m.tipo === 'gasto' ? -m.importe : m.tipo === 'ajuste' ? (m.signoAj || 1) * m.importe : 0;
function fAnularMov(id) {
  const m = S.movs.find(x => x.id === id); if (!m || !anulable(m)) return; const c = cuenta(m.cuenta), d = efectoSaldo(m), mo = m.moneda;
  const tipoTxt = m.tipo === 'ingreso' ? 'el ingreso' : m.tipo === 'gasto' ? 'el gasto' : 'el ajuste';
  form({ titulo: 'Anular ' + tipoTxt, sub: esc(m.desc) + ' · ' + money(m.importe, mo) + ' · ' + fdt(m.fecha), fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Se borra ${tipoTxt} y se deshace su efecto: ${esc(nombreDe(m.cuenta))} ${d >= 0 ? 'baja' : 'sube'} ${money(Math.abs(d), mo)}. ${m.tipo !== 'ajuste' ? `Sale del análisis de ${esc(mesLargo(m.fecha.slice(0, 7)))}.` : ''} No se puede deshacer.</span></div>
      ${m.tipo === 'ingreso' ? `<p class="muted small" style="margin:0 0 8px">Si la plata está en tu cuenta y solo querés que cuente para otro mes, mejor usá <b>Cambiar fecha</b>.</p>` : ''}`,
    validar: () => [], efecto: () => `${esc(nombreDe(m.cuenta))}: ${money(c.saldo, mo)} → <b>${money(c.saldo - d, mo)}</b> · ${esc(m.desc)} se elimina`,
    aplicar: () => { c.saldo = Math.round((c.saldo - d) * 100) / 100; S.movs = S.movs.filter(x => x !== m); return { id: null, titulo: (m.tipo === 'ingreso' ? 'Ingreso' : m.tipo === 'gasto' ? 'Gasto' : 'Ajuste') + ' anulado' }; } });
}
function fFechaMov(id) {
  const m = S.movs.find(x => x.id === id); if (!m) return;
  form({ titulo: 'Cambiar fecha', sub: esc(m.desc) + ' · ' + money(m.importe, m.moneda), fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>El saldo de la cuenta no cambia: solo cambia en qué mes cuenta para el análisis.</span></div>
      <label>Fecha<input type="datetime-local" name="fecha" value="${esc(String(m.fecha).slice(0, 16))}" required></label>`,
    validar: (x) => x.fecha ? [] : [{ t: 'Elegí una fecha.' }],
    efecto: (x) => x.fecha ? `${esc(m.desc)} pasa de ${esc(mesLargo(m.fecha.slice(0, 7)))} a <b>${esc(mesLargo(x.fecha.slice(0, 7)) + " " + x.fecha.slice(0, 4))}</b> · tu dinero no cambia` : '',
    aplicar: (x) => { m.fecha = x.fecha; return { id: m.id, titulo: 'Fecha cambiada' }; } });
}
function fCorregirSaldo(cid) {
  const c = cuenta(cid); if (!c) return; const mo = c.moneda;
  form({ titulo: 'Corregir el valor', sub: nombreDe(cid), fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Poné lo que figura hoy en ${esc(nombreDe(cid))}. La diferencia queda registrada como <b>ajuste de saldo</b>: no cuenta como ingreso ni como gasto.</span></div>
      <p class="muted small" style="margin:0 0 8px">Ahora en Neto: <b>${money(c.saldo, mo)}</b></p>
      <label class="big">Valor real hoy${mo !== 'ARS' ? ' (' + mo + ')' : ''}<input name="v" inputmode="decimal" value="${String(c.saldo).replace('.', ',')}" required></label>
      <label>Nota (opcional)<input name="nota" placeholder="Ej.: no encontraba de dónde salía la diferencia"></label>`,
    validar: (x) => { const v = num(x.v); return v >= 0 && x.v.trim() !== '' ? [] : [{ t: 'Ingresá el valor real (puede ser 0).' }]; },
    efecto: (x) => { const d = Math.round((num(x.v) - c.saldo) * 100) / 100; return Math.abs(d) < 0.005 ? 'El valor no cambia.' : `${esc(nombreDe(cid))}: ${money(c.saldo, mo)} → <b>${money(num(x.v), mo)}</b> (${d > 0 ? '+' : '−'}${money(Math.abs(d), mo)}) · no es ingreso ni gasto`; },
    aplicar: (x) => { const v = Math.round(num(x.v) * 100) / 100, d = Math.round((v - c.saldo) * 100) / 100; if (Math.abs(d) < 0.005) return { id: null, titulo: 'Sin cambios' };
      S.movs.push({ id: nuevoId(), fecha: ahora(), tipo: 'ajuste', desc: 'Ajuste de saldo', importe: Math.abs(d), signoAj: d > 0 ? 1 : -1, antes: c.saldo, moneda: mo, cuenta: cid, nota: (x.nota || '').trim() || undefined });
      c.saldo = v; return { id: null, titulo: 'Valor corregido' }; } });
}
function fAgregarTarjeta(tid) {
  const t = tarjeta(tid) || S.tarjetas[0]; if (!t) return;
  const ops = [['nueva', IC.gasto, 'Compra nueva', 'Un pago o en cuotas, hecha hoy o hace poco'], ['previa', IC.tarjeta, 'Compra en cuotas que ya venías pagando', 'Decís en cuántas cuotas fue y cuántas pagaste: Neto arma las que faltan'], ['sub', IC.reloj, 'Suscripción o débito mensual', 'Netflix, Spotify, Claude, gimnasio… se suma sola a cada resumen']];
  hoja(cab('Agregar a ' + t.nombre, t.emisor) + `<div class="tipos tipos1">${ops.map(([k, ic, ti, su]) => `<button type="button" data-ag="${k}"><span class="ti">${ic}</span><span class="tt"><b>${ti}</b><small>${su}</small></span></button>`).join('')}</div>`, (h) => {
    $$('[data-ag]', h).forEach(b => b.addEventListener('click', () => { const k = b.dataset.ag; cerrarHoja(); setTimeout(() => k === 'nueva' ? fGasto({ cuenta: t.id }) : k === 'previa' ? fCuotasPrevias(t.id) : fSuscripcion(t.id), 60); })); });
}
function fCuotasPrevias(tid) {
  const t0 = tarjeta(tid);
  const f = form({ titulo: 'Compra en cuotas que ya venías pagando', sub: 'Se cargan solo las cuotas que faltan', fin: (r) => { toast(r.titulo); render(); },
    campos: `<label>Descripción<input name="desc" placeholder="Ej.: Gasificadora, heladera…" required></label>
      <div class="two"><label>Tarjeta<select name="tarjeta">${S.tarjetas.map(t => `<option value="${t.id}" ${t.id === tid ? 'selected' : ''}>${esc(t.nombre + ' ' + t.emisor)}</option>`).join('')}</select></label><label>Moneda<select name="moneda"><option value="ARS">Pesos</option><option value="USD">Dólares</option></select></label></div>
      <label>Categoría<select name="cat">${S.categorias.map(c => `<option value="${c.id}" ${c.id === 'compras' ? 'selected' : ''}>${esc(c.corto)}</option>`).join('')}</select></label>
      <label>¿Qué monto conocés?<select name="modo" data-redraw><option value="cuota">Valor de cada cuota</option><option value="total">Precio total</option></select></label>
      <p class="muted small" style="margin:-6px 0 10px">El valor de la cuota es el que figura en tu resumen.</p>
      <label class="big"><span class="cp-lab">Valor de cada cuota</span><input name="importe" inputmode="decimal" placeholder="$ 0" required></label>
      ${cuotasCampos({ n: 6 })}
      <label>Cuotas que ya pagaste<select name="pagadas" data-redraw>${Array.from({ length: 36 }, (_, i) => `<option value="${i}">${i === 0 ? 'Ninguna todavía' : i + (i === 1 ? ' cuota' : ' cuotas')}</option>`).join('')}</select></label>
      <div class="cprev muted small"></div>`,
    validar: (x) => { const e = [], n = +x.cuotas || 1, pg = +x.pagadas || 0; if (!x.desc.trim()) e.push({ t: 'Poné una descripción.' }); if (!(num(x.importe) > 0)) e.push({ t: 'Ingresá el monto.' }); if (n < 2) e.push({ t: 'Elegí en cuántas cuotas se financió (2 o más).' }); if (pg >= n) e.push({ t: 'Las cuotas pagadas tienen que ser menos que el total.' }); if (x.modo === 'total' && x.conint && !(num(x.tasa) > 0)) e.push({ t: 'Ingresá la tasa de interés, o apagá «Con interés».' }); return e; },
    efecto: (x) => { const P = planPrevia(x), t = tarjeta(x.tarjeta); return t ? `${esc(t.nombre)}: en el próximo resumen entra la cuota ${P.pg + 1} de ${P.n} (${money(P.cuota, x.moneda)}) · después faltan ${P.n - P.pg - 1} (${money(P.cuota * (P.n - P.pg - 1), x.moneda)}) · gasto de este mes +${money(P.cuota, x.moneda)}` : ''; },
    aplicar: (x) => { const P = planPrevia(x), m = { id: nuevoId(), fecha: ahora(), tipo: 'gasto', desc: x.desc.trim(), cat: x.cat, importe: P.total, moneda: x.moneda, consumo: P.cuota, tarjeta: x.tarjeta, cuotas: P.n, cuotasPrevias: P.pg, cuotaDin: true, previa: true, sinInteres: !P.financ };
      if (P.financ) m.financ = P.financ; S.movs.push(m); return { id: m.id, titulo: 'Compra en cuotas cargada' }; } });
  const upd = () => { const x = Object.fromEntries(new FormData(f)), n = +x.cuotas || 1;
    $('.cp-lab', f).textContent = x.modo === 'total' ? 'Precio total de la compra' : 'Valor de cada cuota';
    const sel = $('[name=pagadas]', f); [...sel.options].forEach(o => { o.hidden = +o.value >= n; }); if (+sel.value >= n) sel.value = String(Math.max(0, n - 1));
    if (x.modo === 'total') pintarPlan(f, () => true, () => x.moneda); else { $('.cint', f).hidden = true; $('.cint-d', f).hidden = true; $('.cplan', f).hidden = true; }
    const P = planPrevia(Object.fromEntries(new FormData(f))); $('.cprev', f).innerHTML = P.cuota > 0 && P.n > 1 ? `Cuota ${money(P.cuota, x.moneda)} · pagadas ${P.pg} de ${P.n} · <b>faltan ${P.n - P.pg}</b> (${money(P.cuota * (P.n - P.pg), x.moneda)}, contando la del próximo resumen)` : ''; };
  f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
}
function planPrevia(x) {
  const n = Math.max(1, +x.cuotas || 1), pg = Math.min(n - 1, +x.pagadas || 0);
  if (x.modo === 'total') { const P = planCuotas(x); return { n, pg, cuota: P.cuota, total: P.total, financ: P.con && P.interes > 0 ? { precio: P.imp, tasa: P.tasa, tipo: P.tipo, monto: P.interes } : null }; }
  const c = num(x.importe) || 0; return { n, pg, cuota: Math.round(c * 100) / 100, total: Math.round(c * n * 100) / 100, financ: null };
}
function fSuscripcion(tid, sid) {
  S.suscripciones = S.suscripciones || []; const x0 = S.suscripciones.find(y => y.id === sid);
  const f = form({ titulo: x0 ? 'Suscripción: ' + x0.nombre : 'Suscripción o débito mensual', sub: 'Se suma sola a cada resumen de la tarjeta', fin: (r) => { toast(r.titulo); render(); },
    campos: `<label>Nombre<input name="nombre" placeholder="Ej.: Netflix, Spotify, Claude" value="${esc(x0?.nombre || '')}" required></label>
      <div class="two"><label class="big">Monto por mes<input name="monto" inputmode="decimal" placeholder="0" value="${x0 ? String(x0.monto).replace('.', ',') : ''}" required></label><label>Moneda<select name="moneda"><option value="ARS">Pesos</option><option value="USD" ${x0?.moneda === 'USD' ? 'selected' : ''}>Dólares</option></select></label></div>
      <div class="two"><label>Tarjeta<select name="tarjeta">${S.tarjetas.map(t => `<option value="${t.id}" ${t.id === (x0?.tarjeta || tid) ? 'selected' : ''}>${esc(t.nombre + ' ' + t.emisor)}</option>`).join('')}</select></label><label>Categoría<select name="cat">${S.categorias.map(c => `<option value="${c.id}" ${c.id === (x0?.cat || (S.categorias.some(y => y.id === 'servicios') ? 'servicios' : '')) ? 'selected' : ''}>${esc(c.corto)}</option>`).join('')}</select></label></div>
      <p class="muted small" style="margin:0">Si el precio cambia, editala y poné el monto nuevo. Los servicios en dólares se cobran en el resumen en dólares.</p>
      ${x0 ? '<label class="tgl"><input type="checkbox" name="baja"><span class="tgl-ui" aria-hidden="true"></span><span class="tgl-t"><b>Dar de baja</b><small class="tgl-off">Deja de sumarse desde el próximo resumen</small><small class="tgl-on">No se suma más desde el próximo resumen</small></span></label>' : ''}`,
    validar: (x) => { const e = []; if (!x.baja) { if (!x.nombre.trim()) e.push({ t: 'Poné el nombre.' }); if (!(num(x.monto) > 0)) e.push({ t: 'Ingresá el monto por mes.' }); } return e; },
    efecto: (x) => x.baja ? `${esc(x0.nombre)} se da de baja: deja de sumarse a la tarjeta` : `${esc(x.nombre || 'La suscripción')} suma ${money(num(x.monto) || 0, x.moneda)} a cada resumen de ${esc(tarjeta(x.tarjeta)?.nombre || '')} y cuenta como gasto cada mes`,
    aplicar: (x) => { if (x0 && x.baja) { x0.hasta = S.hoy.slice(0, 7); return { id: null, titulo: 'Suscripción dada de baja' }; }
      const d = { nombre: x.nombre.trim(), monto: num(x.monto), moneda: x.moneda, tarjeta: x.tarjeta, cat: x.cat };
      if (x0) Object.assign(x0, d); else S.suscripciones.push({ id: 's' + uid(), desde: S.hoy.slice(0, 7), ...d }); return { id: null, titulo: x0 ? 'Suscripción actualizada' : 'Suscripción agregada' }; } });
}
function fVaciarTarjeta(tid) {
  const t = tarjeta(tid); if (!t) return; const ms = S.movs.filter(m => m.tarjeta === t.id && (m.tipo === 'gasto' || m.tipo === 'cargo-tarjeta')), subs = subsDe(t), r = resumenTarjeta(t);
  form({ titulo: 'Vaciar ' + t.nombre, sub: 'Para volver a cargar todo desde cero', fin: (x) => { toast(x.titulo); render(); },
    campos: `<div class="cfg-why">${IC.alerta || IC.info}<span>Se borran <b>${ms.length} compra${ms.length === 1 ? '' : 's'}</b> y cargos de esta tarjeta${subs.length ? `, <b>${subs.length} suscripción${subs.length === 1 ? '' : 'es'}</b>` : ''} y el resumen cargado. La tarjeta queda en $ 0 (hoy: a pagar ${money(r.aPagarTot)}, deuda total ${money(r.deudaTotal)}). Esas compras también salen del análisis de gastos. Los pagos que hiciste desde tus cuentas no se tocan. No se puede deshacer.</span></div>
      <label class="tgl"><input type="checkbox" name="ok"><span class="tgl-ui" aria-hidden="true"></span><span class="tgl-t"><b>Sí, quiero vaciar la tarjeta</b><small class="tgl-off">Activalo para confirmar</small><small class="tgl-on">Listo para confirmar</small></span></label>`,
    validar: (x) => x.ok ? [] : [{ t: 'Activá la confirmación para vaciar la tarjeta.' }],
    efecto: () => `${esc(t.nombre)} queda en $ 0 · después cargás de nuevo tus compras, cuotas y suscripciones`,
    aplicar: () => { const ids = new Set(ms.map(m => m.id)); S.movs = S.movs.filter(m => !ids.has(m.id)); S.suscripciones = (S.suscripciones || []).filter(x => x.tarjeta !== t.id); t.abierto = 0; t.abiertoUsd = 0; t.resumen = null; return { id: null, titulo: t.nombre + ' vaciada' }; } });
}
function fCorregirCompra(id) {
  const m = S.movs.find(x => x.id === id); if (!m) return; const t = tarjeta(m.tarjeta), cerr = compraCerrada(m), mo = m.moneda;
  const v = { n: m.cuotas || 1, con: !!m.financ, tasa: m.financ?.tasa, tipo: m.financ?.tipo }, precio0 = m.financ ? m.financ.precio : m.importe;
  const f = form({ titulo: 'Corregir compra', sub: esc(m.desc) + ' · ' + esc(t ? t.nombre + ' ' + t.emisor : 'tarjeta'), fin: (r) => { toast(r.titulo); render(); },
    campos: `<label class="big">Precio de la compra<input name="importe" inputmode="decimal" value="${String(precio0).replace('.', ',')}" required></label>${cuotasCampos(v)}
      ${cerr ? `<div class="cfg-why">${IC.info}<span>Esta compra ya está dentro del resumen que cargaste (cierre ${fd(t.resumen.cierre)}). Se corrige el gasto; la deuda queda como la informó el banco.</span></div>` : ''}`,
    validar: (x) => { const e = []; if (!(num(x.importe) > 0)) e.push({ t: 'Ingresá el precio de la compra.' }); if ((+x.cuotas || 1) > 1 && x.conint && !(num(x.tasa) > 0)) e.push({ t: 'Ingresá la tasa de interés, o apagá «Con interés».' }); return e; },
    efecto: (x) => { const P = planCuotas(x), d = P.total - m.importe; return `${P.n > 1 ? P.n + ' cuotas de ' + money(P.cuota, mo) + (P.con ? ' con interés' : ' sin interés') + ' · cada resumen toma solo su cuota' : '1 pago: entra completo en el próximo resumen'} · gasto del mes ${money(m.consumo, mo)} → ${money(P.cuota, mo)}${Math.abs(d) >= 0.01 ? ` · total de la compra ${d > 0 ? '+' : '−'}${money(Math.abs(d), mo)}` : ''}`; },
    aplicar: (x) => { const P = planCuotas(x);
      // lo que esta compra tenía en el período abierto como pago único sale; si queda en 1 pago, entra el nuevo total
      if (!m.cuotaDin) ajustarDeudaCompra(m, -m.importe); if (P.n === 1) ajustarDeudaCompra(m, P.total);
      m.importe = P.total; m.consumo = Math.round(P.total / P.n * 100) / 100; if (P.n > 1) { m.cuotas = P.n; m.sinInteres = !(P.con && P.interes > 0); m.cuotaDin = true; } else { delete m.cuotas; delete m.sinInteres; delete m.cuotaDin; }
      if (P.n > 1 && P.con && P.interes > 0) m.financ = { precio: P.imp, tasa: P.tasa, tipo: P.tipo, monto: P.interes }; else delete m.financ;
      m.corregido = hoyISO(); return { id: m.id, titulo: 'Compra corregida' }; } });
  const upd = () => pintarPlan(f, () => true, () => mo); f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
}
function fAnularCompra(id) {
  const m = S.movs.find(x => x.id === id); if (!m) return; const t = tarjeta(m.tarjeta), cerr = compraCerrada(m);
  form({ titulo: 'Anular compra', sub: esc(m.desc) + ' · ' + money(m.importe, m.moneda), fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.alerta || IC.info}<span>Se borra el gasto${m.cuotas > 1 ? ' y todas sus cuotas' : ''}. ${m.cuotaDin ? `Dejan de entrar las cuotas que faltan en los próximos resúmenes.${cerr ? ' Las cuotas que ya figuran en un resumen cargado quedan como las informó el banco.' : ''}` : cerr ? `Como ya está dentro del resumen cargado (cierre ${fd(t.resumen.cierre)}), la deuda de la tarjeta queda como la informó el banco.` : `La deuda de ${esc(t ? t.nombre : 'la tarjeta')} baja ${money(m.importe, m.moneda)}.`} No se puede deshacer.</span></div>`,
    validar: () => [], efecto: () => `${esc(m.desc)} se elimina${cerr ? '' : ` · deuda de ${esc(t ? t.nombre : 'la tarjeta')} −${money(m.importe, m.moneda)}`}`,
    aplicar: () => { if (!m.cuotaDin) ajustarDeudaCompra(m, -m.importe); S.movs = S.movs.filter(x => x !== m); return { id: null, titulo: 'Compra anulada' }; } });
}
const gMon = (x) => { const t = tarjeta(x.medio); if (t) return x.gmon === 'USD' ? 'USD' : 'ARS'; const c = cuenta(x.medio); return c ? c.moneda : 'ARS'; };
function fGasto(d) {
  const medio = d.cuenta || 'mp';
  const f = form({ titulo: 'Registrar gasto', sub: 'Consumo del mes',
    campos: `<label class="big">Importe<input name="importe" inputmode="decimal" placeholder="$ 0" required></label>
      <label>Descripción<input name="desc" placeholder="Ej.: supermercado" maxlength="60"></label>
      <label>Categoría<select name="cat">${S.categorias.map(x => `<option value="${x.id}">${x.corto}</option>`).join('')}</select></label>
      <label>Medio de pago<select name="medio" data-redraw><optgroup label="Cuentas">${optsFin(medio, c => c.moneda === 'ARS' || c.moneda === 'USD')}</optgroup><optgroup label="Tarjetas de crédito">${S.tarjetas.map(t => `<option value="${t.id}" ${medio === t.id ? 'selected' : ''}>${esc(t.nombre + ' ' + t.emisor)}</option>`).join('')}</optgroup></select></label>
      <label class="gmon" ${tarjeta(medio) ? '' : 'hidden'}>Moneda del consumo<select name="gmon" data-redraw><option value="ARS">Pesos</option><option value="USD">Dólares (ej.: Netflix, compras en el exterior)</option></select></label>
      <div class="cuotasw" ${tarjeta(medio) ? '' : 'hidden'}>${cuotasCampos()}</div>
      <label class="forma" ${cuenta(medio) && cuenta(medio).entidad === 'banco' ? '' : 'hidden'}>Forma de pago<select name="forma"><option>Débito</option><option>Transferencia</option></select></label>${fechaCampo()}`,
    validar: (x) => { const e = [], imp = num(x.importe); if (!(imp > 0)) e.push({ t: 'Ingresá un importe mayor a cero.' }); if (tarjeta(x.medio) && (+x.cuotas || 1) > 1 && x.conint && !(num(x.tasa) > 0)) e.push({ t: 'Ingresá la tasa de interés, o apagá «Con interés» si es sin interés.' }); const c = cuenta(x.medio); if (c && imp > c.saldo) e.push({ t: 'Supera el saldo de ' + nombreDe(c.id) + '. Podés guardarlo igual.', aviso: true }); return e; },
    efecto: (x) => { const imp = num(x.importe), t = tarjeta(x.medio), mo = gMon(x), P = planCuotas(x), cq = P.n; const us = mo === 'USD' && S.mep ? ` (≈ ${money(toArs(P.total, 'USD'))})` : ''; return t ? (cq > 1 ? `próximo resumen de ${esc(t.nombre)} +${money(P.cuota, mo)} (cuota 1 de ${cq}${P.con ? ', con interés' : ', sin interés'}) · las otras ${cq - 1} cuotas (${money(P.cuota * (cq - 1), mo)}) entran una por mes · gasto del mes +${money(P.cuota, mo)}${us} · tu dinero disponible no cambia` : `próximo resumen de ${esc(t.nombre)} +${money(P.total, mo)}${us} · gasto del mes +${money(P.total, mo)} · tu dinero disponible no cambia`) : `${esc(nombreDe(x.medio))} −${money(imp, mo)} · gasto del mes +${money(imp, mo)}${us}`; },
    aplicar: (x) => { const t = tarjeta(x.medio), P = t ? planCuotas(x) : null, imp = t ? P.total : num(x.importe), cq = t ? P.n : 1, mo = gMon(x), m = { id: nuevoId(), fecha: x.fecha, tipo: 'gasto', desc: x.desc.trim() || cat(x.cat).corto, cat: x.cat, importe: imp, moneda: mo, consumo: t ? Math.round(imp / cq * 100) / 100 : imp };
      if (t && P.con && P.interes > 0) m.financ = { precio: P.imp, tasa: P.tasa, tipo: P.tipo, monto: P.interes };
      if (t) { m.tarjeta = t.id; if (cq > 1) { m.cuotas = cq; m.sinInteres = !m.financ; m.cuotaDin = true; } else if (mo === 'USD') t.abiertoUsd = Math.round(((t.abiertoUsd || 0) + imp) * 100) / 100; else t.abierto += imp; } else { cuenta(x.medio).saldo -= imp; m.cuenta = x.medio; if (cuenta(x.medio).entidad === 'banco') m.medio = x.forma; }
      S.movs.push(m); return { id: m.id, titulo: 'Gasto registrado', efecto: `${esc(m.desc)} por ${money(imp, mo)}. ${t ? 'Se sumó a la deuda de la tarjeta; se paga con el resumen.' : 'Se descontó de ' + esc(nombreDe(m.cuenta)) + '.'}` }; } });
  const plan = () => pintarPlan(f, (x) => !!tarjeta(x.medio), gMon);
  f.addEventListener('input', plan); f.addEventListener('change', plan);
  f._redraw = (x) => { const t = tarjeta(x.medio); $('.cuotasw', f).hidden = !t; $('.gmon', f).hidden = !t; plan(); $('.forma', f).hidden = !(cuenta(x.medio) && cuenta(x.medio).entidad === 'banco');
    const mo = gMon(x), i = $('[name=importe]', f); if (i) i.placeholder = mo === 'USD' ? 'US$ 0' : '$ 0'; };
}
function fIngreso(d) {
  const f = form({ titulo: 'Registrar ingreso', sub: 'Se acredita en una cuenta de Finanzas',
    campos: `${S.modo === 'propio' ? `<button type="button" class="link rc-go" data-acc="reclasif">¿Es plata que ya tenías? Convertir capital inicial en ingreso ${IC.flecha}</button>` : ''}<label class="big">Importe<input name="importe" inputmode="decimal" placeholder="$ 0" required></label>
      <label>Tipo<select name="sub" data-redraw><option>Habitual</option><option>Extraordinario</option><option>Reintegro</option><option>Otro</option></select></label>
      <label class="rcat" hidden>Categoría reintegrada<select name="cat">${S.categorias.map(x => `<option value="${x.id}">${x.corto}</option>`).join('')}</select></label>
      <label>Descripción<input name="desc" placeholder="Ej.: sueldo, aguinaldo" maxlength="60"></label>
      <label>Cuenta<select name="cuenta">${optsFin(d.cuenta || 'banco')}</select></label>${fechaCampo()}`,
    validar: (x) => !(num(x.importe) > 0) ? [{ t: 'Ingresá un importe mayor a cero.' }] : [],
    efecto: (x) => { const c = cuenta(x.cuenta), imp = num(x.importe); return `${esc(nombreDe(c.id))} +${money(imp, c.moneda)} · ${x.sub === 'Reintegro' ? 'resta ' + money(toArs(imp, c.moneda)) + ' de ' + esc(cat(x.cat).corto) : 'ingresos del mes +' + money(toArs(imp, c.moneda))}`; },
    aplicar: (x) => { const c = cuenta(x.cuenta), imp = num(x.importe); c.saldo += imp; const m = { id: nuevoId(), fecha: x.fecha, tipo: 'ingreso', sub: x.sub, desc: x.desc.trim() || x.sub, importe: imp, moneda: c.moneda, cuenta: c.id }; if (x.sub === 'Reintegro') m.cat = x.cat; S.movs.push(m);
      return { id: m.id, titulo: 'Ingreso registrado', efecto: `${money(imp, c.moneda)} en ${esc(nombreDe(c.id))}.` }; } });
  f._redraw = (x) => { $('.rcat', f).hidden = x.sub !== 'Reintegro'; };
}
function vMovimientos(v) {
  const F = UI.filtro, meses = [...new Set(S.movs.map(m => m.fecha.slice(0, 7)))].sort().reverse(); const mes = F.mes || meses[0];
  const ent = F.ent && S.entidades.find(e => e.id === F.ent), entIds = ent ? new Set(ent.cuentas) : null, q = F.q.toLowerCase();
  const tipos = [['', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['transferencia', 'Transferencias'], ['deuda', 'Tarjetas y préstamos']];
  const ok = (m) => !['compra', 'venta'].includes(m.tipo) && m.fecha.startsWith(mes) && (!F.tipo || (F.tipo === 'gasto' ? ['gasto', 'cargo-tarjeta'].includes(m.tipo) : F.tipo === 'transferencia' ? ['transferencia', 'cambio'].includes(m.tipo) : F.tipo === 'deuda' ? /prestamo|cobro|tarjeta/.test(m.tipo) : m.tipo === F.tipo)) &&
    (!F.cuenta || [m.cuenta, m.destino, m.tarjeta].includes(F.cuenta)) && (!entIds || entIds.has(m.cuenta) || entIds.has(m.destino)) && (!q || (m.desc + ' ' + (m.cat ? cat(m.cat).corto : '') + ' ' + (m.nota || '')).toLowerCase().includes(q));
  const ms = ordenar(S.movs.filter(ok), F.orden || 'fd', (m) => toArs(m.importe || m.otros || 0, m.moneda));
  v.innerHTML = card(`<div class="filters"><div class="seg">${tipos.map(([k, t]) => `<button type="button" data-ft="${k}" aria-pressed="${F.tipo === k}">${t}</button>`).join('')}</div>
    <div class="frow4"><select id="fM" aria-label="Período">${meses.map(m => `<option value="${m}" ${m === mes ? 'selected' : ''}>${mesLargo(m)} ${m.slice(0, 4)}</option>`).join('')}</select><select id="fC" aria-label="Cuenta"><option value="">Todas las cuentas</option>${[...finCuentas(), ...S.tarjetas].map(x => `<option value="${x.id}" ${F.cuenta === x.id ? 'selected' : ''}>${esc(nombreDe(x.id))}</option>`).join('')}</select>
    <select id="fO" aria-label="Ordenar">${ORDEN.map(([k, t]) => `<option value="${k}" ${(F.orden || 'fd') === k ? 'selected' : ''}>${t}</option>`).join('')}</select><input id="fQ" type="search" placeholder="Buscar, también en comentarios" value="${esc(F.q)}" aria-label="Buscar"></div>
    ${ent ? `<div><button type="button" class="chipf" id="fEnt">${esc(ent.nombre)} ${IC.x}</button></div>` : ''}</div>
    <p class="muted small" style="margin:4px 0 0">${ms.length} ${ms.length === 1 ? 'movimiento' : 'movimientos'}</p>
    <div class="list">${ms.map(movFila).join('') || '<p class="muted">Sin resultados.</p>'}</div>`);
  $$('[data-ft]', v).forEach(b => b.addEventListener('click', () => { F.tipo = b.dataset.ft; render(); }));
  $('#fM').addEventListener('change', e => { F.mes = e.target.value; render(); }); $('#fC').addEventListener('change', e => { F.cuenta = e.target.value; render(); }); $('#fO').addEventListener('change', e => { F.orden = e.target.value; render(); });
  $('#fEnt', v)?.addEventListener('click', () => { F.ent = ''; render(); });
  $('#fQ').addEventListener('input', e => { F.q = e.target.value; clearTimeout(vMovimientos.t); vMovimientos.t = setTimeout(() => { render(); const i = $('#fQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
}
const TTIPOS = [['propia', 'Entre cuentas propias', 'Entre tus cuentas, billeteras o plataformas de inversión.'], ['retiro', 'Retiro a efectivo', 'Sacás dinero del banco o de una billetera virtual y lo pasás a efectivo.'],
  ['deposito', 'Depósito de efectivo', 'Ingresás efectivo a una cuenta o billetera virtual.'], ['reubicacion', 'Reubicación de efectivo', 'Movés efectivo entre los lugares donde lo guardás.'],
  ['billetes', 'Cambio de billetes', 'Cambiás billetes por otra denominación. Si recibís un importe distinto, la diferencia se registra.'], ['moneda', 'Cambio de moneda', 'Pesos por dólares o al revés, en cuentas o en efectivo.'],
  ['intercambio', 'Intercambio con otra persona', 'Entregás efectivo y recibís otro importe u otra moneda. Anotá con quién en el comentario.']];
const TPRE = { propia: ['banco', 'mp'], retiro: ['banco', 'efectivo'], deposito: ['efectivo', 'banco'], reubicacion: ['efectivo', 'efectivocasa'], billetes: ['efectivo', 'efectivo'], moneda: ['banco', 'bancousd'], intercambio: ['efectivo', 'efectivousd'] };
const esEf = (id) => cuenta(id)?.entidad === 'efectivo';
function leerTr(x) { const a = cuenta(x.origen), b = cuenta(x.destino), cm = a.moneda !== b.moneda, imp = num(x.importe), com = x.comision ? num(x.comision) : 0, rec = x.recibido === '' || x.recibido == null ? (cm ? NaN : imp) : num(x.recibido); return { a, b, cm, imp, com, rec, dif: cm ? 0 : rec - imp }; }
function fTransferencia(d) {
  const tt0 = d.tt && TPRE[d.tt] ? d.tt : 'propia';
  const o = d.cuenta && cuenta(d.cuenta) ? d.cuenta : TPRE[tt0][0], de = d.destino && cuenta(d.destino) && d.destino !== o ? d.destino : d.cuenta ? (o === 'banco' ? 'mp' : 'banco') : TPRE[tt0][1];
  const f = form({ titulo: 'Transferir', sub: 'Cambia dónde está tu dinero: no es gasto ni ingreso',
    campos: `<label>Tipo de transferencia<select name="tt" data-redraw>${TTIPOS.map(([k, t]) => `<option value="${k}" ${k === tt0 ? 'selected' : ''}>${t}</option>`).join('')}</select><small class="hint tth"></small></label>
      <div class="frow2"><label>Desde<select name="origen" data-redraw>${optsTodas(o)}</select></label><label>Hacia<select name="destino" data-redraw>${optsTodas(de)}</select></label></div>
      <label class="big"><span class="limp">Importe que sale</span><input name="importe" inputmode="decimal" placeholder="0" required></label>
      <label class="tcm" hidden><span class="ltcm">Cotización</span><input name="tcm" inputmode="decimal" placeholder="0"><small class="hint tcmh"></small></label>
      <label class="rec" hidden><span class="lrec">Importe que llega</span><input name="recibido" inputmode="decimal" placeholder="Igual al que sale"></label>
      <div class="frow2 bill" hidden><label>Billetes que entregás<input name="bill_da" placeholder="Ej.: 10 × $ 1.000" maxlength="40"></label><label>Billetes que recibís<input name="bill_re" placeholder="Ej.: 1 × $ 10.000" maxlength="40"></label></div>
      <label>Comisión (opcional)<input name="comision" inputmode="decimal" placeholder="0"></label>${fechaCampo()}
      <label>Comentario (opcional)<textarea name="nota" rows="3" maxlength="280" placeholder="A quién se lo entregaste, motivo, lugar o cualquier aclaración"></textarea></label>`,
    validar: (x) => { const e = [], { a, b, cm, imp, com, rec } = leerTr(x), t = x.tt;
      if (x.origen === x.destino && t !== 'billetes') e.push({ t: 'Elegí un origen y un destino distintos.' });
      if (t === 'retiro' && (!esEf(x.destino) || esEf(x.origen))) e.push({ t: 'Un retiro va de una cuenta o billetera virtual hacia efectivo.' });
      if (t === 'deposito' && (!esEf(x.origen) || esEf(x.destino))) e.push({ t: 'Un depósito va de efectivo hacia una cuenta.' });
      if (['reubicacion', 'billetes'].includes(t) && !(esEf(x.origen) && esEf(x.destino))) e.push({ t: 'Origen y destino tienen que ser efectivo.' });
      if (['reubicacion', 'billetes'].includes(t) && cm) e.push({ t: 'Tiene que ser la misma moneda. Para cambiar de moneda elegí “Cambio de moneda”.' });
      if (t === 'moneda' && !cm) e.push({ t: 'Elegí un destino en otra moneda.' });
      if (!(imp > 0)) e.push({ t: 'Ingresá un importe mayor a cero.' });
      if (cm && !(rec > 0)) e.push({ t: 'Son monedas distintas: indicá cuánto llega.' });
      if (!cm && !(rec >= 0)) e.push({ t: 'Revisá el importe que llega.' });
      if (!(com >= 0)) e.push({ t: 'Revisá la comisión.' });
      if (a.plataforma && b.plataforma && a.id !== b.id) e.push({ t: 'Entre plataformas, retirá primero a una cuenta de Finanzas.', aviso: true });
      if (imp + (com || 0) > a.saldo) e.push({ t: 'Supera el saldo registrado. Podés guardarlo igual.', aviso: true });
      if (!cm && rec >= 0 && imp > 0 && rec !== imp) e.push({ t: `Llega ${rec < imp ? 'menos' : 'más'} de lo que sale: la diferencia se registra aparte.`, aviso: true });
      return e; },
    efecto: (x) => { const { a, b, cm, imp, com, rec, dif } = leerTr(x), P = [];
      if (a.id === b.id) P.push(`${esc(nombreDe(a.id))}: entregás ${money(imp, a.moneda)} y recibís ${money(rec, a.moneda)}`);
      else P.push(`${esc(nombreDe(a.id))} −${money(imp + com, a.moneda)}`, `${esc(nombreDe(b.id))} +${money(rec, b.moneda)}`);
      if (!a.plataforma && b.plataforma) P.push('cuenta como aporte a inversiones'); else if (a.plataforma && !b.plataforma) P.push('retiro de inversiones: no es ingreso');
      if (cm) { const tc = a.moneda === 'ARS' ? imp / rec : rec / imp; P.push(`a $ ${nf2.format(tc)} por dólar`, `frente al dólar de referencia ($ ${nf0.format(S.mep)}) tu patrimonio varía ${money(toArs(rec, b.moneda) - toArs(imp, a.moneda), 'ARS', true)}`); }
      if (dif < 0) P.push(`diferencia ${money(dif, a.moneda)} como otro egreso`); if (dif > 0) P.push(`diferencia +${money(dif, a.moneda)} como ingreso`);
      if (com) P.push(`comisión ${money(com, a.moneda)} como otro egreso`);
      if (!dif && !com && !cm) P.push('patrimonio sin cambios · no es gasto ni ingreso');
      return P.join(' · '); },
    aplicar: (x) => { const { a, b, cm, imp, com, rec, dif } = leerTr(x);
      a.saldo -= imp + com; b.saldo += rec;
      const desc = { propia: !a.plataforma && b.plataforma ? 'Aporte a ' + plat(b.plataforma).nombre : a.plataforma && !b.plataforma ? 'Retiro de ' + plat(a.plataforma).nombre : 'Transferencia propia', retiro: 'Retiro de efectivo', deposito: 'Depósito de efectivo', reubicacion: 'Reubicación de efectivo', billetes: 'Cambio de billetes', moneda: `Cambio ${a.moneda} → ${b.moneda}`, intercambio: 'Intercambio de efectivo' }[x.tt];
      const m = { id: nuevoId(), fecha: x.fecha, tipo: cm ? 'cambio' : 'transferencia', subtipo: x.tt, desc, importe: imp, moneda: a.moneda, recibido: rec, cuenta: a.id, destino: b.id };
      const otros = com + (dif < 0 ? -dif : 0); if (otros) m.otros = otros; if (com) m.comision = com; if (dif) m.difCanje = dif; if (dif > 0) m.ingresoFin = dif;
      if (cm) { m.tc = a.moneda === 'ARS' ? imp / rec : rec / imp; m.difCambio = toArs(rec, b.moneda) - toArs(imp, a.moneda); }
      if (x.nota && x.nota.trim()) m.nota = x.nota.trim(); if (x.tt === 'billetes' && (x.bill_da || x.bill_re)) m.billetes = { da: x.bill_da.trim(), re: x.bill_re.trim() };
      if (!a.plataforma && b.plataforma) m.aporte = toArs(rec, b.moneda); if (a.plataforma && !b.plataforma) m.retiro = toArs(imp, a.moneda);
      S.movs.push(m); return { id: m.id, titulo: 'Transferencia registrada', efecto: `${esc(desc)}: ${money(imp, a.moneda)}${a.id === b.id ? '' : ` de ${esc(nombreDe(a.id))} a ${esc(nombreDe(b.id))}`}.${m.nota ? ' Comentario guardado.' : ''} No cuenta como gasto.` }; } });
  f._redraw = (x) => {
    if (x.tt !== f._tt) { if (f._tt !== undefined) { const [po, pd] = TPRE[x.tt]; f.elements.origen.value = po; f.elements.destino.value = pd; x = Object.fromEntries(new FormData(f)); } f._tt = x.tt; }
    const a = cuenta(x.origen), b = cuenta(x.destino), cm = a.moneda !== b.moneda;
    $('.rec', f).hidden = !(cm || ['billetes', 'intercambio'].includes(x.tt)); $('.bill', f).hidden = x.tt !== 'billetes';
    $('.limp', f).textContent = `Importe que sale · ${a.moneda === 'ARS' ? 'pesos' : 'dólares'}`; $('.lrec', f).textContent = `Importe que llega · ${b.moneda === 'ARS' ? 'pesos' : 'dólares'}`;
    $('.tth', f).textContent = TTIPOS.find(t => t[0] === x.tt)[2];
    $('.tcm', f).hidden = !cm; if (cm) { const compra = a.moneda === 'ARS', tcI = $('[name=tcm]', f), ref = tcOficial(compra ? 'venta' : 'compra');
      if (!tcI.dataset.manual && ref) tcI.value = String(ref).replace('.', ',');
      $('.ltcm', f).textContent = compra ? 'Cotización: pesos por cada dólar que comprás' : 'Cotización: pesos por cada dólar que vendés';
      $('.tcmh', f).textContent = ref ? `Sugerida: dólar oficial ${compra ? 'venta' : 'compra'} de hoy ($ ${nf2.format(ref)}, DolarApi). Si tu banco usó otra, cambiala.` : 'Poné la cotización que te aplicó el banco.'; f._calcRec(); }
  };
  f._calcRec = () => { const a = cuenta(f.elements.origen.value), b = cuenta(f.elements.destino.value), r = $('[name=recibido]', f); if (!a || !b || a.moneda === b.moneda || r.dataset.manual) return;
    const imp = num(f.elements.importe.value), tc = num(f.elements.tcm.value); if (!(imp > 0) || !(tc > 0)) return;
    const v = a.moneda === 'ARS' ? imp / tc : imp * tc; r.value = String(Math.round(v * 100) / 100).replace('.', ','); };
  f.addEventListener('input', (e) => { if (e.target.name === 'recibido') e.target.dataset.manual = '1'; if (e.target.name === 'tcm') { e.target.dataset.manual = '1'; delete $('[name=recibido]', f).dataset.manual; } if (['importe', 'tcm'].includes(e.target.name)) { f._calcRec(); $('#sheet')._upd(); } });
  f._redraw(Object.fromEntries(new FormData(f)));
}
function detalleMov(id) {
  const m = S.movs.find(x => x.id === id); if (!m) return; const e = efectoMov(m);
  const it = (k, val) => val == null || val === '' ? '' : `<dt>${k}</dt><dd>${val}</dd>`, monDest = m.destino ? (cuenta(m.destino)?.moneda || m.moneda) : m.moneda;
  hoja(cab(esc(m.desc), esc(e.etq)) + `<dl class="dl">${it('Fecha y hora', esc(fdt(m.fecha)))}${it('Importe', money(m.tipo === 'cargo-tarjeta' ? m.otros : m.importe, m.moneda))}
    ${m.recibido != null && (m.tipo === 'cambio' || m.recibido !== m.importe) ? it('Llegó', money(m.recibido, monDest)) : ''}${m.tc ? it('Tipo de cambio implícito', '$ ' + nf2.format(m.tc)) : ''}${m.difCambio ? it('Efecto en el patrimonio', money(m.difCambio, 'ARS', true)) : ''}
    ${m.difCanje ? it('Diferencia registrada', money(m.difCanje, m.moneda, true)) : ''}${m.billetes ? it('Billetes', esc(`${m.billetes.da || '—'} → ${m.billetes.re || '—'}`)) : ''}
    ${m.consumo || m.otros ? it('Medio de pago', esc(medioDe(m))) : ''}${it(m.destino ? 'Origen → destino' : 'Cuenta o tarjeta', esc(e.medio))}${m.cuotas > 1 ? it('Cuotas', m.cuotas + ' de ' + money(m.consumo, m.moneda) + (m.cuotaDin && tarjeta(m.tarjeta) ? (() => { const k = cuotaEnPeriodo(m, tarjeta(m.tarjeta)); return (m.previa ? ' · cargada con ' + m.cuotasPrevias + ' ya pagadas' : '') + (k > m.cuotas ? ' · terminada' : ' · en este resumen va la ' + k + '.ª, faltan ' + (m.cuotas - k)); })() : '')) : ''}${m.cuotas > 1 ? it('Interés', m.financ ? `${m.financ.tipo === 'tna' ? 'TNA' : 'Recargo'} ${String(m.financ.tasa).replace('.', ',')}% · precio ${money(m.financ.precio, m.moneda)} · intereses ${money(m.financ.monto, m.moneda)}` : 'Sin interés') : ''}${m.cant ? it('Cantidad', nfq.format(m.cant)) : ''}${m.comision ? it('Comisión', money(m.comision, m.moneda)) : ''}
    ${m.realizado != null ? it('Resultado realizado', money(m.realizado, m.moneda, true)) : ''}${m.aporte ? it('Aporte a inversiones', money(m.aporte)) : ''}${m.interes ? it('De eso, interés', money(m.interes)) : ''}</dl>
    ${m.nota ? `<div class="notabox">${IC.nota}<div><small>Comentario</small><p>${esc(m.nota)}</p></div></div>` : ''}
    ${m.cat ? `<div class="catsel"><label>Categoría<select id="dmCat">${S.categorias.map(x => `<option value="${x.id}" ${x.id === m.cat ? 'selected' : ''}>${esc(x.corto)}</option>`).join('')}</select></label><button class="btn sm" type="button" id="dmGuardar" disabled>Cambiar categoría</button></div>` : ''}
    ${m.tipo === 'venta' ? `<div class="cfg-why">${IC.info}<span>¿La cargaste por error? <b>Anular</b> borra esta venta y saca del disponible de ${esc(plat(m.plat)?.nombre || 'la plataforma')} la plata que había sumado.</span></div>` : ''}
    ${m.reclasif ? `<div class="cfg-why">${IC.info}<span>Reclasificación de capital inicial: cuenta como ingreso del mes pero no movió plata. Deshacerla solo la saca de los ingresos.</span></div>` : ''}
    ${m.tipo === 'gasto' && m.tarjeta ? `<div class="cfg-why">${IC.info}<span>¿Te equivocaste en las cuotas, el interés o el precio? Podés <b>corregir</b> la compra o <b>anularla</b>.</span></div>` : ''}
    <div class="actions">${m.tipo === 'gasto' && m.tarjeta ? '<button class="btn" type="button" id="dmCorr">Corregir</button><button class="btn" type="button" id="dmAnuC">Anular</button>' : ''}${m.tipo === 'venta' ? '<button class="btn" type="button" id="dmAnular">Anular esta venta</button>' : ''}${m.reclasif ? '<button class="btn" type="button" id="dmDeshacer">Deshacer</button>' : ''}${anulable(m) ? '<button class="btn" type="button" id="dmFecha">Cambiar fecha</button><button class="btn" type="button" id="dmAnuM">Anular</button>' : ''}<button class="btn primary" type="button" data-cerrar>Cerrar</button></div>`, (s) => {
    $('#dmAnuM', s)?.addEventListener('click', () => fAnularMov(m.id)); $('#dmFecha', s)?.addEventListener('click', () => fFechaMov(m.id));
    $('#dmAnular', s)?.addEventListener('click', () => fAnularVenta(m.id));
    $('#dmCorr', s)?.addEventListener('click', () => fCorregirCompra(m.id)); $('#dmAnuC', s)?.addEventListener('click', () => fAnularCompra(m.id));
    $('#dmDeshacer', s)?.addEventListener('click', () => { S.movs = S.movs.filter(x => x !== m); guardar(); cerrarHoja(); render(); toast('Reclasificación deshecha'); });
    const sel = $('#dmCat', s); if (!sel) return;
    sel.addEventListener('change', () => { $('#dmGuardar', s).disabled = sel.value === m.cat; });
    $('#dmGuardar', s).addEventListener('click', () => { m.cat = sel.value; guardar(); cerrarHoja(); render(); toast('Ahora está en ' + cat(m.cat).corto); });
  });
}
function fAnularVenta(id) {
  const m = S.movs.find(x => x.id === id); if (!m || m.tipo !== 'venta') return;
  const cc = cuenta(m.cuenta), neto = (m.importe || 0) - (m.comision || 0), tk = (m.desc || '').replace(/^Venta\s+/, ''), cs = neto - (m.realizado || 0);
  form({ titulo: 'Anular venta de ' + tk, sub: 'Corrige un registro cargado por error', fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Se borra la venta y se descuentan <b>${money(neto, m.moneda)}</b> del disponible de ${esc(plat(m.plat)?.nombre || '')}. No cuenta como pérdida ni como retiro.</span></div>
      <label>¿Las unidades vuelven a tu cartera?<select name="dev"><option value="no">No, ya las cargué de nuevo (o no las tengo)</option><option value="si">Sí, devolver ${nfq.format(m.cant || 0)} ${esc(tk)}</option></select></label>`,
    validar: () => cc ? [] : [{ t: 'No se encontró la cuenta de la plataforma.' }],
    efecto: (d) => `disponible ${money(cc.saldo, cc.moneda)} → <b>${money(cc.saldo - neto, cc.moneda)}</b>${d.dev === 'si' ? ` · vuelven ${nfq.format(m.cant || 0)} ${esc(tk)} con su costo` : ''} · se borra el registro de la venta`,
    aplicar: (d) => { cc.saldo = Math.round((cc.saldo - neto) * 100) / 100;
      if (d.dev === 'si') { let p = pos(m.pos); if (p) { p.cant += m.cant || 0; p.costo += cs; } else { const pr = m.cant ? m.importe / m.cant : 0; S.posiciones.push({ id: m.pos || 'ps' + uid(), plat: m.plat, ticker: tk, nombre: tk, clase: 'CEDEAR', expo: 'Pesos', moneda: m.moneda, cant: m.cant || 0, precio: pr, costo: cs, origen: 'manual', precioFuente: 'precio de compra', precioHora: '' }); } }
      S.movs = S.movs.filter(x => x !== m); (S.ajustes = S.ajustes || []).push({ fecha: new Date().toISOString(), tipo: 'anula-venta', desc: m.desc, importe: neto, moneda: m.moneda, plat: m.plat });
      return { titulo: 'Venta anulada' }; } });
}
function fCorregirDisponible(pid) {
  const p = plat(pid), cc = S.cuentas.find(c => c.plataforma === pid); if (!p || !cc) return;
  const vts = S.movs.filter(m => m.tipo === 'venta' && m.cuenta === cc.id).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5);
  form({ titulo: 'Corregir disponible de ' + p.nombre, sub: 'Plata sin invertir dentro de la plataforma', fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Usalo si quedó plata que en realidad no tenés (por ejemplo, por un registro cargado mal). Poné lo que figura hoy como disponible en ${esc(p.nombre)}. No cuenta como pérdida ni como retiro.</span></div>
      ${vts.length ? `<div class="cfg-why">${IC.alerta}<span>Si la plata vino de una venta mal cargada, mejor <b>anulá la venta</b>: así también se borra del historial.</span></div><div class="list">${vts.map(m => `<div class="row"><span class="rt"><b>${esc(m.desc)}</b><small>${esc(fdt(m.fecha))} · ${money((m.importe || 0) - (m.comision || 0), m.moneda)}</small></span><button type="button" class="btn xs" data-anv="${m.id}">Anular</button></div>`).join('')}</div>` : ''}
      <label>Disponible real (${cc.moneda === 'USD' ? 'US$' : '$'})<input name="v" inputmode="decimal" value="0"></label>`,
    validar: (d) => num(d.v) >= 0 && String(d.v).trim() !== '' ? [] : [{ t: 'Ingresá el disponible real (0 si no tenés nada).' }],
    efecto: (d) => `disponible ${money(cc.saldo, cc.moneda)} → <b>${money(num(d.v) || 0, cc.moneda)}</b> · se ${num(d.v) < cc.saldo ? 'quitan' : 'suman'} ${money(Math.abs(cc.saldo - (num(d.v) || 0)), cc.moneda)} sin registrarlo como movimiento`,
    aplicar: (d) => { const antes = cc.saldo; cc.saldo = num(d.v) || 0; (S.ajustes = S.ajustes || []).push({ fecha: new Date().toISOString(), tipo: 'disponible', plat: pid, antes, despues: cc.saldo }); return { titulo: 'Disponible corregido' }; } });
  const i = $('#sheet [name=v]'); if (i) { i.value = '0'; i.select?.(); }
  $$('#sheet [data-anv]').forEach(b => b.addEventListener('click', () => fAnularVenta(b.dataset.anv)));
}
const monedaInv = (x) => { const p = pos(x.pos); return p ? p.moneda : (x.plat === 'bingx' ? 'USD' : 'ARS'); };
/* autocompletar tickers: catálogo de la app + activos que ya cargaste */
function tkTodos() { const m = new Map(); (typeof CATALOGO !== 'undefined' ? CATALOGO : []).forEach(z => m.set(z[0], z)); S.posiciones.forEach(p => { if (p.ticker && !m.has(p.ticker) && !['FCI', 'USD', 'USDT'].includes(p.ticker) && CLASES.includes(p.clase)) m.set(p.ticker, [p.ticker, p.nombre || p.ticker, p.clase]); }); return [...m.values()]; }
const tkInfo = (q) => { const t = String(q || '').trim().toUpperCase(); return t ? tkTodos().find(z => z[0] === t) || null : null; };
const dist1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return d + (a.length - i) + (b.length - j) <= 1; };
function buscarTicker(q) {
  const t = String(q || '').trim().toUpperCase(), w = sinTilde(q).trim(); if (!t) return [];
  const sc = (z) => z[0] === t ? 0 : z[0].startsWith(t) ? 1 : sinTilde(z[1]).split(/[\s.,()&-]+/).some(p => w.length >= 2 && p.startsWith(w)) ? 2 : t.length >= 2 && z[0].includes(t) ? 3 : t.length >= 3 && dist1(t, z[0]) ? 4 : 9;
  return tkTodos().map(z => [sc(z), z]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1][0].length - b[1][0].length || a[1][0].localeCompare(b[1][0])).slice(0, 8).map(x => x[1]);
}
function fInversion(d) {
  const p0 = d.pos ? pos(d.pos) : null, pl = d.plat || (p0 ? p0.plat : 'balanz');
  const f = form({ titulo: d.setup ? 'Registrar una compra' : 'Registrar inversión', sub: d.setup ? (plat(pl)?.nombre || '') + ' · carga manual' : 'Dentro de Inversiones', guia: d.setup ? 'compra' : '',
    campos: `<div class="seg2" role="radiogroup"><label><input type="radio" name="op" value="compra" ${d.op !== 'venta' ? 'checked' : ''} data-redraw> Compra</label><label><input type="radio" name="op" value="venta" ${d.op === 'venta' ? 'checked' : ''} data-redraw> Venta o rescate</label></div>
      <label>Plataforma<select name="plat" data-redraw>${S.plataformas.map(p => `<option value="${p.id}" ${p.id === pl ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>
      <label>Activo<select name="pos" data-redraw></select></label><div class="two nuevo" hidden><label>Ticker<input name="nuevo" value="${esc(d.nuevo || '')}" placeholder="Ej.: IBIT, GGAL, AL30" maxlength="12" autocomplete="off" autocapitalize="characters"></label><label>Tipo<select name="clase">${CLASES.map(c => `<option>${c}</option>`).join('')}</select></label></div><div class="tk-sug nuevo"></div><div class="tk-ok nuevo" hidden></div>
      <label>Cantidad<input name="cant" inputmode="decimal" placeholder="0" required></label><label><span class="lpr">Precio de compra por unidad</span> ${S.modo === 'propio' ? '' : '<small class="muted">(DEMO)</small>'}<input name="precio" inputmode="decimal" placeholder="0"></label>
      <label class="pact" hidden>Precio actual por unidad <span class="opc">(lo que vale hoy en tu plataforma)</span><input name="pact" inputmode="decimal" placeholder="Si lo dejás vacío, se usa el de compra"></label>
      <label>Comisión (opcional)<input name="comision" inputmode="decimal" placeholder="0"></label><label class="fondeo">Con qué dinero<select name="fondeo"></select></label>${fechaCampo()}`,
    validar: (x) => { const e = [], cant = num(x.cant), pr = num(x.precio), p = pos(x.pos);
      if (x.pos === '_nuevo' && x.clase === 'FCI') e.push({ t: 'Los fondos comunes se cargan con «Agregar un fondo» (en Inversiones → Más), así quedan vinculados a su cuotaparte y se actualizan solos.' });
      if (x.pos === '_nuevo' && !x.nuevo.trim()) e.push({ t: 'Indicá el ticker del activo nuevo.' }); if (x.pos === '_nuevo' && x.nuevo.trim() && !tkInfo(x.nuevo)) e.push({ t: `“${x.nuevo.trim().toUpperCase()}” no está en la lista de tickers de la app. Revisalo antes de confirmar.`, aviso: true }); if (x.fondeo === '_ini' && x.op !== 'venta' && !(num(x.pact) > 0)) e.push({ t: 'Sin precio actual, el valor de hoy va a ser igual al de compra. Cargalo si lo sabés.', aviso: true }); if (!(cant > 0)) e.push({ t: 'Ingresá una cantidad mayor a cero.' }); if (!(pr > 0)) e.push({ t: 'Ingresá el precio por unidad.' });
      if (x.op === 'venta' && p && cant > p.cant + 1e-9) e.push({ t: 'Supera la tenencia (' + nfq.format(p.cant) + ').' });
      if (x.op === 'compra' && cant > 0 && pr > 0 && x.fondeo !== '_ini') { const src = cuenta(x.fondeo), tot = cant * pr + (num(x.comision) || 0); if (src && tot > src.saldo + 1e-9) e.push({ t: 'Supera el disponible de ' + nombreDe(src.id) + '. Elegí aportar desde una cuenta.', aviso: true }); }
      return e; },
    efecto: (x) => { const cant = num(x.cant), pr = num(x.precio), com = num(x.comision) || 0, mon = monedaInv(x), tot = cant * pr, tk = x.pos === '_nuevo' ? x.nuevo.toUpperCase() : pos(x.pos)?.ticker;
      if (x.op === 'venta') { const p = pos(x.pos); if (!p) return ''; const cs = p.costo * cant / p.cant; return `${esc(tk)} −${nfq.format(cant)} · disponible en ${esc(plat(x.plat).nombre)} +${money(tot - com, mon)} · resultado realizado ${money(tot - com - cs, mon, true)}`; }
      if (x.fondeo === '_ini') { const pa = num(x.pact), ci = cant * pr + com; return `${esc(tk || '')} · capital invertido <b>${money(ci, mon)}</b>${pa > 0 ? ` · valor hoy <b>${money(cant * pa, mon)}</b> · resultado <b class="${cant * pa - ci >= 0 ? 'pos' : 'neg'}">${money(cant * pa - ci, mon, true)} (${pct(ci ? (cant * pa - ci) / ci : 0, 1, true)})</b>` : ' · sin precio actual: se mostrará el de compra hasta que lo cargues o actualices con IOL'} · no mueve dinero`; }
      const src = cuenta(x.fondeo); return `${src && !src.plataforma ? 'aporte desde ' + esc(nombreDe(src.id)) + ' (sale de Finanzas) · ' : 'usa el disponible de la plataforma · '}${esc(tk || '')} +${money(tot, mon)}${com ? ' · comisión ' + money(com, mon) : ''}`; },
    aplicar: (x) => { const cant = num(x.cant), pr = num(x.precio), com = num(x.comision) || 0, mon = monedaInv(x), tot = cant * pr, cashP = S.cuentas.find(c => c.plataforma === x.plat); let p = pos(x.pos); const id = nuevoId();
      if (x.op === 'compra') {
        if (!p) { const tk = x.nuevo.trim().toUpperCase(); const cl = S.modo === 'propio' && x.clase ? x.clase : (x.plat === 'bingx' ? 'Cripto' : 'CEDEAR'); p = { id: 'p' + Date.now().toString(36), plat: x.plat, ticker: tk, nombre: S.modo === 'propio' ? tk : tk + ' (nuevo, DEMO)', clase: cl, expo: cl === 'CEDEAR' ? 'Dólar vía CEDEAR' : cl === 'Cripto' ? 'Cripto' : 'Pesos', moneda: mon, cant: 0, precio: pr, costo: 0, origen: 'manual', fechaCompra: x.fecha }; S.posiciones.push(p); }
        const src = cuenta(x.fondeo), ini = x.fondeo === '_ini';
        if (ini) { /* tenencia previa: suma el activo a su costo, sin mover dinero */ }
        else if (src && !src.plataforma) { src.saldo -= toArs(tot + com, mon) / (src.moneda === 'ARS' ? 1 : S.mep); S.movs.push({ id: id + 'f', fecha: x.fecha, tipo: 'transferencia', desc: 'Aporte a ' + plat(x.plat).nombre, importe: tot + com, moneda: src.moneda, cuenta: src.id, destino: cashP.id, aporte: toArs(tot + com, mon) }); }
        else cashP.saldo -= tot + com;
        const pa = num(x.pact), viejo = p.cant > 0;
        p.cant += cant; p.costo += tot + com;
        if (!ini) { p.precio = pr; p.precioFuente = 'precio de la compra'; p.precioHora = fd(x.fecha); }
        else if (pa > 0) { p.precio = pa; p.precioFuente = 'manual'; p.precioHora = ahoraTxt(); }
        else if (!viejo) { p.precio = pr; p.precioFuente = 'precio de compra'; p.precioHora = ''; }
        if (ini && x.fecha && !p.fechaCompra) p.fechaCompra = x.fecha;
        if (!ini) S.movs.push({ id, fecha: x.fecha, tipo: 'compra', desc: 'Compra ' + p.ticker, importe: tot, comision: com, moneda: mon, cuenta: cashP.id, plat: x.plat, pos: p.id, cant });
        if (ini) { UI.nuevos = new Set([x.plat]); return { id: null, simple: !!d.setup, titulo: 'Activo cargado', efecto: `${nfq.format(cant)} ${esc(p.ticker)} a ${money(pr, mon)} de precio promedio (capital ${money(tot + com, mon)}). ${pa > 0 ? `Valor de hoy: ${money(p.cant * p.precio, mon)}.` : 'Todavía sin precio actual: tocá “Actualizar con IOL” o cargalo en su ficha.'} No movió dinero.` }; }
        if (d.opor) { const o = S.oportunidades.find(y => y.id === d.opor); if (o) o.estado = 'registrada'; }
        UI.nuevos = new Set([x.plat]); return { id, simple: !!d.setup, titulo: 'Compra registrada', efecto: `${nfq.format(cant)} ${esc(p.ticker)} a ${money(pr, mon)}${com ? ' + comisión ' + money(com, mon) : ''} = costo ${money(tot + com, mon)}. ${d.setup ? (cuenta(x.fondeo)?.plataforma ? 'Se usó el disponible de la plataforma' : 'El dinero salió de ' + esc(nomCta(x.fondeo))) + ' y pasó a estar invertido: el patrimonio solo baja por la comisión.' : 'El dinero pasó a estar invertido; el patrimonio no se duplica.'}` };
      }
      const cs = p.costo * cant / p.cant; p.cant -= cant; p.costo -= cs; p.precio = pr; cashP.saldo += tot - com;
      if (p.cant <= 1e-9) S.posiciones = S.posiciones.filter(y => y !== p);
      S.movs.push({ id, fecha: x.fecha, tipo: 'venta', desc: 'Venta ' + p.ticker, importe: tot, comision: com, moneda: mon, cuenta: cashP.id, plat: x.plat, pos: p.id, cant, realizado: tot - com - cs });
      if (d.opor) { const o = S.oportunidades.find(y => y.id === d.opor); if (o) o.estado = 'registrada'; }
      return { id, titulo: 'Venta registrada', efecto: `${money(tot - com, mon)} quedan disponibles en ${esc(plat(x.plat).nombre)}. Resultado realizado: ${money(tot - com - cs, mon, true)}. Para usarlo en Finanzas, retiralo con Transferir.` }; } });
  f._redraw = (x) => {
    const ps = S.posiciones.filter(p => p.plat === x.plat), sel = $('[name=pos]', f), prev = x.pos || d.pos || (d.nuevo !== undefined ? '_nuevo' : '');
    sel.innerHTML = ps.map(p => `<option value="${p.id}" ${p.id === prev ? 'selected' : ''}>${esc(p.ticker)} · ${nfq.format(p.cant)}</option>`).join('') + (x.op !== 'venta' ? `<option value="_nuevo" ${prev === '_nuevo' ? 'selected' : ''}>+ Activo nuevo</option>` : '');
    if (![...sel.options].some(o => o.selected) && sel.options[0]) sel.options[0].selected = true;
    $$('.nuevo', f).forEach(z => { z.hidden = sel.value !== '_nuevo'; }); if (sel.value === '_nuevo') f._tk?.();
    const p = pos(sel.value), pr = $('[name=precio]', f); if (p && (!pr.value || pr.dataset.auto)) { pr.value = String(p.precio).replace('.', ','); pr.dataset.auto = '1'; }
    $('.fondeo', f).hidden = x.op === 'venta';
    const ini0 = x.op !== 'venta' && ($('[name=fondeo]', f).value === '_ini' || (!$('[name=fondeo]', f).value && d.setup));
    $('.pact', f).hidden = !ini0; $('.lpr', f).textContent = ini0 ? 'Precio promedio de compra' : 'Precio de compra por unidad';
    const mon = monedaInv({ ...x, pos: sel.value }), cashP = S.cuentas.find(c => c.plataforma === x.plat), fs = $('[name=fondeo]', f), fp = fs.value;
    fs.innerHTML = (x.op !== 'venta' ? `<option value="_ini" ${fp === '_ini' || (!fp && d.setup) ? 'selected' : ''}>Ya lo tenía: carga inicial, no mueve dinero</option>` : '') + `<option value="${cashP.id}" ${fp === cashP.id ? 'selected' : ''}>Disponible en ${esc(plat(x.plat).nombre)} · ${money(cashP.saldo, cashP.moneda)}</option>` + finCuentas().filter(c => c.moneda === (mon === 'USD' ? 'USD' : 'ARS')).map(c => `<option value="${c.id}" ${c.id === fp ? 'selected' : ''}>Aportar ahora desde ${esc(nomCta(c.id))} · ${money(c.saldo, c.moneda)}</option>`).join('');
  };
  f._redraw({ op: d.op === 'venta' ? 'venta' : 'compra', plat: pl, pos: d.pos || (d.nuevo ? '_nuevo' : '') });
  $('[name=precio]', f).addEventListener('input', (e) => { delete e.target.dataset.auto; });
  const tkI = $('[name=nuevo]', f), tkS = $('.tk-sug', f), tkOk = $('.tk-ok', f);
  f._tk = () => { const q = tkI.value.trim(), inf = tkInfo(q);
    tkOk.hidden = !inf; if (inf) tkOk.innerHTML = `<b>${esc(inf[0])}</b> · ${esc(inf[1])} · ${esc(inf[2])}`;
    const r = inf ? [] : buscarTicker(q); tkS.innerHTML = r.map(z => `<button type="button" class="tk-op" data-t="${esc(z[0])}"><b>${esc(z[0])}</b><span>${esc(z[1])}</span><em>${esc(z[2])}</em></button>`).join(''); };
  tkI.addEventListener('input', () => { tkI.value = tkI.value.toUpperCase(); f._tk(); const inf = tkInfo(tkI.value); if (inf) $('[name=clase]', f).value = inf[2]; });
  tkS.addEventListener('click', (e) => { const b = e.target.closest('.tk-op'); if (!b) return; tkI.value = b.dataset.t; const inf = tkInfo(b.dataset.t); if (inf) $('[name=clase]', f).value = inf[2]; f._tk(); $('#sheet')._upd(); });
  f._tk();
  $('#sheet')._upd();
}
function fPrestamo(d) {
  const p0 = d.prestamo ? S.prestamos.find(p => p.id === d.prestamo) : null, s0 = p0 ? (p0.sentido === 'dado' ? 'cobro' : 'pago') : 'dado';
  const f = form({ titulo: 'Préstamo', sub: 'Lo que te deben y lo que debés',
    campos: `<label>¿Qué pasó?<select name="sent" data-redraw><option value="dado" ${s0 === 'dado' ? 'selected' : ''}>Presté dinero</option><option value="recibido">Me prestaron</option><option value="cobro" ${s0 === 'cobro' ? 'selected' : ''}>Me devolvieron</option><option value="pago" ${s0 === 'pago' ? 'selected' : ''}>Devolví</option></select></label>
      <label class="np">Persona o entidad<input name="persona" maxlength="40"></label><label class="ab" hidden>Préstamo<select name="pid"></select></label>
      <label class="big">Importe<input name="importe" inputmode="decimal" placeholder="$ 0" required></label><label class="ab" hidden>De eso, interés (opcional)<input name="interes" inputmode="decimal" placeholder="0"></label>
      <label>Cuenta<select name="cuenta">${optsFin('banco', c => c.moneda === 'ARS')}</select></label><label class="np">Vencimiento<input type="date" name="vence" value="2027-03-13"></label>${fechaCampo()}`,
    validar: (x) => { const e = [], imp = num(x.importe); if (!(imp > 0)) e.push({ t: 'Ingresá un importe mayor a cero.' }); if (['dado', 'recibido'].includes(x.sent) && !x.persona.trim()) e.push({ t: 'Indicá la persona o entidad.' });
      if (['cobro', 'pago'].includes(x.sent)) { const p = S.prestamos.find(y => y.id === x.pid); if (!p) e.push({ t: 'No hay préstamos abiertos de ese tipo.' }); else if (imp - (num(x.interes) || 0) > p.saldo + 0.004) e.push({ t: 'El capital supera el saldo pendiente (' + money(p.saldo) + ').' }); } return e; },
    efecto: (x) => { const imp = num(x.importe), it = num(x.interes) || 0, n = esc(nombreDe(x.cuenta)); return { dado: `${n} −${money(imp)} · créditos por cobrar +${money(imp)} · patrimonio sin cambio`, recibido: `${n} +${money(imp)} · deudas +${money(imp)} · patrimonio sin cambio`, cobro: `${n} +${money(imp)} · crédito −${money(imp - it)}${it ? ' · interés +' + money(it) + ' como ingreso' : ''}`, pago: `${n} −${money(imp)} · deuda −${money(imp - it)}${it ? ' · interés ' + money(it) + ' como otro egreso' : ''}` }[x.sent]; },
    aplicar: (x) => { const imp = num(x.importe), it = num(x.interes) || 0, c = cuenta(x.cuenta), id = nuevoId();
      if (x.sent === 'dado' || x.sent === 'recibido') { const p = { id: 'p' + Date.now().toString(36), sentido: x.sent, persona: x.persona.trim(), moneda: 'ARS', capital: imp, saldo: imp, vence: x.vence || S.hoy }; S.prestamos.push(p); c.saldo += x.sent === 'dado' ? -imp : imp;
        S.movs.push({ id, fecha: x.fecha, tipo: 'prestamo-' + x.sent, desc: (x.sent === 'dado' ? 'Préstamo a ' : 'Préstamo de ') + p.persona, importe: imp, moneda: 'ARS', cuenta: c.id, prestamo: p.id });
        return { id, titulo: 'Préstamo registrado', efecto: x.sent === 'dado' ? `Crédito por cobrar de ${money(imp)}. El patrimonio no cambia.` : `Deuda de ${money(imp)}. El patrimonio no cambia.` }; }
      const p = S.prestamos.find(y => y.id === x.pid); p.saldo -= (imp - it); c.saldo += x.sent === 'cobro' ? imp : -imp;
      S.movs.push({ id, fecha: x.fecha, tipo: x.sent === 'cobro' ? 'cobro' : 'pago-prestamo', desc: (x.sent === 'cobro' ? 'Cobro de ' : 'Pago a ') + p.persona, importe: imp, moneda: 'ARS', cuenta: c.id, prestamo: p.id, otros: x.sent === 'pago' ? it : 0, ingresoFin: x.sent === 'cobro' ? it : 0, interes: it });
      return { id, titulo: x.sent === 'cobro' ? 'Cobro registrado' : 'Pago registrado', efecto: `Saldo pendiente con ${esc(p.persona)}: ${money(Math.max(0, p.saldo))}.${p.saldo <= 0.004 ? ' Préstamo cancelado.' : ''}` }; } });
  f._redraw = (x) => { const ab = ['cobro', 'pago'].includes(x.sent); $$('.ab', f).forEach(e => e.hidden = !ab); $$('.np', f).forEach(e => e.hidden = ab);
    $('[name=pid]', f).innerHTML = S.prestamos.filter(p => p.saldo > 0.004 && p.sentido === (x.sent === 'cobro' ? 'dado' : 'recibido')).map(p => `<option value="${p.id}" ${p0 && p0.id === p.id ? 'selected' : ''}>${esc(p.persona)} · ${money(p.saldo)}</option>`).join(''); };
  f._redraw({ sent: s0 }); $('#sheet')._upd();
}
const tcOficial = (lado) => { const o = S.dolar && S.dolar.v && S.dolar.v.oficial; return o && o[lado] ? o[lado] : (S.mep || 0); };
function fPagoTarjeta(d) {
  const t0 = tarjeta(d.tarjeta) || S.tarjetas.find(t => resumenTarjeta(t).deudaTotal > 0) || S.tarjetas[0];
  const sug = (t, mo) => { const r = resumenTarjeta(t), v = mo === 'USD' ? (r.saldoResUsd > 0 ? r.saldoResUsd : (t.abiertoUsd || 0)) : (r.saldoRes > 0 ? r.saldoRes : t.abierto); return String(Math.round(v * 100) / 100).replace('.', ','); };
  const mo0 = resumenTarjeta(t0).deuda > 0.004 || !(resumenTarjeta(t0).deudaUsd > 0.004) ? 'ARS' : 'USD';
  const f = form({ titulo: 'Pagar tarjeta', sub: 'Cancela deuda: no es un gasto nuevo',
    campos: `<label>Tarjeta<select name="tj" data-redraw>${S.tarjetas.map(t => `<option value="${t.id}" ${t.id === t0.id ? 'selected' : ''}>${esc(t.nombre + ' ' + t.emisor)} · ${deudaTxt(resumenTarjeta(t))}</option>`).join('')}</select></label>
      <label class="pmon">Qué parte pagás<select name="pmon" data-redraw><option value="ARS" ${mo0 === 'ARS' ? 'selected' : ''}>Deuda en pesos</option><option value="USD" ${mo0 === 'USD' ? 'selected' : ''}>Deuda en dólares</option></select></label>
      <div class="pills"></div><label class="big"><span class="limp">Importe</span><input name="importe" inputmode="decimal" value="${sug(t0, mo0)}" required></label>
      <label>Desde<select name="cuenta" data-redraw>${optsFin('banco', c => c.moneda === 'ARS' || c.moneda === 'USD')}</select></label>
      <label class="pars" hidden><span>Pesos que te debitan <span class="opc">(dólar tarjeta del banco)</span></span><input name="pars" inputmode="decimal" placeholder="$ 0"><small class="hint parsh"></small></label>${fechaCampo()}`,
    validar: (x) => { const e = [], imp = num(x.importe), t = tarjeta(x.tj), r = resumenTarjeta(t), mo = x.pmon, c = cuenta(x.cuenta);
      if (!(imp > 0)) e.push({ t: 'Ingresá un importe mayor a cero.' });
      const tope = mo === 'USD' ? r.deudaUsd : r.deuda; if (imp > tope + 0.004) e.push({ t: 'Supera la deuda en ' + (mo === 'USD' ? 'dólares' : 'pesos') + ' (' + money(tope, mo) + ').' });
      if (c && c.moneda === 'USD' && mo === 'ARS') e.push({ t: 'La deuda en pesos se paga desde una cuenta en pesos.' });
      if (c && c.moneda === 'ARS' && mo === 'USD' && !(num(x.pars) > 0)) e.push({ t: 'Indicá cuántos pesos te debitan por esos dólares.' });
      const sale = c && c.moneda === 'ARS' && mo === 'USD' ? num(x.pars) : imp; if (c && sale > c.saldo) e.push({ t: 'Supera el saldo de ' + nombreDe(c.id) + '.', aviso: true }); return e; },
    efecto: (x) => { const t = tarjeta(x.tj), imp = num(x.importe), mo = x.pmon, c = cuenta(x.cuenta), conv = c && c.moneda === 'ARS' && mo === 'USD';
      return `${esc(nombreDe(x.cuenta))} −${conv ? money(num(x.pars) || 0) : money(imp, c ? c.moneda : mo)} · deuda en ${mo === 'USD' ? 'dólares' : 'pesos'} −${money(imp, mo)}${conv && num(x.pars) > 0 ? ` · a $ ${nf2.format(num(x.pars) / imp)} por dólar` : ''} · el gasto ya se contó al comprar`; },
    aplicar: (x) => { const t = tarjeta(x.tj), r = resumenTarjeta(t), c = cuenta(x.cuenta), imp = num(x.importe), mo = x.pmon, id = nuevoId(), conv = c.moneda === 'ARS' && mo === 'USD', sale = conv ? num(x.pars) : imp;
      c.saldo -= sale;
      if (mo === 'USD') { const aRes = Math.min(imp, r.saldoResUsd); if (t.resumen) t.resumen.pagadoUsd = (t.resumen.pagadoUsd || 0) + aRes; t.abiertoUsd = Math.max(0, (t.abiertoUsd || 0) - (imp - aRes)); }
      else { const aRes = Math.min(imp, r.saldoRes); if (t.resumen) t.resumen.pagado += aRes; t.abierto = Math.max(0, t.abierto - (imp - aRes)); }
      const m = { id, fecha: x.fecha, tipo: 'pago-tarjeta', desc: 'Pago ' + t.nombre + ' ' + t.emisor + (mo === 'USD' ? ' (dólares)' : ''), importe: sale, moneda: c.moneda, cuenta: c.id, destino: t.id };
      if (conv) { m.cancelaUsd = imp; m.tc = sale / imp; } S.movs.push(m);
      return { id, titulo: 'Pago registrado', efecto: `Estado del resumen: ${resumenTarjeta(t).estado}. Deuda restante: ${deudaTxt(resumenTarjeta(t))}.` }; } });
  f._redraw = (x) => { const t = tarjeta(x.tj), R = t.resumen, r = resumenTarjeta(t), mo = x.pmon || 'ARS', c = cuenta(x.cuenta);
    $('.pmon', f).hidden = !(r.deudaUsd > 0.004);
    const res = mo === 'USD' ? r.saldoResUsd : r.saldoRes, mini = mo === 'ARS' && R ? Math.max(0, R.minimo - R.pagado) : 0;
    $('.pills', f).innerHTML = R && res > 0 ? `<button type="button" class="pill" data-v="${String(Math.round(res * 100) / 100).replace('.', ',')}">Total ${money(res, mo)}</button>${mini ? `<button type="button" class="pill" data-v="${mini}">Mínimo ${money(mini)}</button>` : ''}` : `<span class="muted small">${R ? 'Resumen pagado' : 'Sin resumen cargado'}: podés adelantar pagos sobre ${money(mo === 'USD' ? t.abiertoUsd || 0 : t.abierto, mo)} de consumos.</span>`;
    $$('.pill', f).forEach(b => b.addEventListener('click', () => { $('[name=importe]', f).value = b.dataset.v; f._calc(); $('#sheet')._upd(); }));
    $('.limp', f).textContent = mo === 'USD' ? 'Dólares que cancelás' : 'Importe en pesos';
    const conv = c && c.moneda === 'ARS' && mo === 'USD'; $('.pars', f).hidden = !conv;
    if (x._cambio) $('[name=importe]', f).value = sug(t, mo); f._calc(); };
  f._calc = () => { const p = $('[name=pars]', f), imp = num($('[name=importe]', f).value), tc = tcOficial('venta'); if (p && !p.dataset.manual && imp > 0 && tc) p.value = String(Math.round(imp * tc * 100) / 100).replace('.', ',');
    const h = $('.parsh', f); if (h) h.textContent = tc ? `Sugerido con el dólar oficial de venta ($ ${nf2.format(tc)}). Corregilo con lo que te cobró el banco: puede sumar impuestos o percepciones.` : 'Poné lo que te debitó el banco.'; };
  f.addEventListener('input', (e) => { if (e.target.name === 'pars') e.target.dataset.manual = '1'; if (e.target.name === 'importe') f._calc(); });
  f.addEventListener('change', (e) => { if (e.target.name === 'tj' || e.target.name === 'pmon') { f._redraw({ ...Object.fromEntries(new FormData(f)), _cambio: true }); $('#sheet')._upd(); } });
  f._redraw({ tj: t0.id, pmon: mo0, cuenta: f.elements.cuenta.value });
}
function fResumen(d) {
  const t = tarjeta(d.tarjeta); if (!t) return;
  form({ titulo: 'Cargar resumen', sub: `${t.nombre} · ${t.emisor} · cerró el ${fd(t.cierre)}`,
    campos: `<label>Período<input name="periodo" value="${MESL[+t.cierre.slice(5, 7) - 1].replace(/^./, c => c.toUpperCase())} ${t.cierre.slice(0, 4)}"></label>
      <div class="two"><label class="big">Total en pesos<input name="total" inputmode="decimal" placeholder="$ 0" required></label><label class="big">Total en dólares<input name="totalUsd" inputmode="decimal" placeholder="US$ 0"></label></div><label>Pago mínimo <span class="opc">(en pesos)</span><input name="minimo" inputmode="decimal" placeholder="$ 0"></label>
      <label>Vencimiento<input type="date" name="vence" value="${t.vence}" required></label><input type="hidden" name="origen" value="Carga manual">
      <p class="muted small">Registrado para este período: <b>${money(t.abierto + cuotasTarjeta(t).per)}${usdTxt((t.abiertoUsd || 0) + cuotasTarjeta(t).perUsd)}</b>${(() => { const q = cuotasTarjeta(t), z = []; if (q.activas.length) z.push(q.activas.length + ' cuota' + (q.activas.length > 1 ? 's' : '') + ' de compras en cuotas'); if (q.subs.length) z.push(q.subs.length + ' suscripción' + (q.subs.length > 1 ? 'es' : '')); return z.length ? ' (incluye ' + z.join(' y ') + ')' : ''; })()}.</p>`,
    validar: (x) => { const e = [], tot = num(x.total), mi = num(x.minimo); if (!(tot >= 0) || x.total === '') e.push({ t: 'Ingresá el total del resumen.' }); if (mi > tot) e.push({ t: 'El mínimo no puede superar el total.' }); if (t.resumen && t.resumen.pagado < t.resumen.total - 0.004) e.push({ t: 'El resumen anterior tiene saldo impago: quedará sumado a la deuda.', aviso: true }); return e; },
    efecto: (x) => { const q = cuotasTarjeta(t), tot = num(x.total), dif = tot - t.abierto - q.per, tu = num(x.totalUsd) || 0, du = tu - (t.abiertoUsd || 0) - q.perUsd; return `deuda a pagar ${money(tot)}${usdTxt(tu)} · ${du > 0.004 ? `en dólares, ${money(du, 'USD')} más que lo registrado (se toma como otros egresos) · ` : du < -0.004 ? `en dólares, ${money(-du, 'USD')} menos que lo registrado (bonificación) · ` : ''}${Math.abs(dif) < 0.5 ? 'coincide con tus consumos registrados' : dif > 0 ? `${money(dif)} más que lo registrado: se toma como otros egresos (intereses, impuestos o consumos sin cargar)` : `${money(-dif)} menos que lo registrado: se toma como bonificación`} · tus consumos no se cuentan dos veces`; },
    aplicar: (x) => { const q = cuotasTarjeta(t), tot = num(x.total), dif = tot - t.abierto - q.per, previo = t.resumen ? Math.max(0, t.resumen.total - t.resumen.pagado) : 0, id = nuevoId();
      if (Math.abs(dif) >= 0.5) S.movs.push({ id, fecha: ahora(), tipo: 'cargo-tarjeta', desc: dif > 0 ? 'Cargos del resumen ' + t.nombre : 'Bonificación resumen ' + t.nombre, importe: Math.abs(dif), otros: dif, moneda: 'ARS', tarjeta: t.id });
      const tu = num(x.totalUsd) || 0, du = tu - (t.abiertoUsd || 0) - q.perUsd, previoUsd = t.resumen ? Math.max(0, (t.resumen.totalUsd || 0) - (t.resumen.pagadoUsd || 0)) : 0;
      if (Math.abs(du) >= 0.005) S.movs.push({ id: nuevoId(), fecha: ahora(), tipo: 'cargo-tarjeta', desc: (du > 0 ? 'Cargos en dólares del resumen ' : 'Bonificación en dólares resumen ') + t.nombre, importe: Math.abs(du), otros: du, moneda: 'USD', tarjeta: t.id });
      t.resumen = { periodo: x.periodo, cierre: t.cierre, vence: x.vence, total: tot + previo, totalUsd: tu + previoUsd, minimo: num(x.minimo) || 0, pagado: 0, pagadoUsd: 0, origen: x.origen }; t.abierto = 0; t.abiertoUsd = 0; t.cierre = masMes(t.cierre); t.vence = masMes(t.vence);
      return { id: Math.abs(dif) >= 0.5 ? id : null, titulo: 'Resumen cargado', efecto: `A pagar ${money(t.resumen.total)}${usdTxt(t.resumen.totalUsd)} hasta el ${fd(t.resumen.vence)}. Te vamos a avisar antes del vencimiento.` }; } });
  const f = $('#sheet form');
}
function fNuevaTarjeta() {
  form({ titulo: 'Agregar tarjeta', sub: 'Tarjeta de crédito',
    campos: `<label>Nombre<input name="nombre" placeholder="Ej.: Visa Signature" maxlength="30" required></label><label>Entidad emisora<input name="emisor" placeholder="Ej.: Banco Demo" maxlength="30"></label>
      <label>Red<select name="red"><option>Visa</option><option>Mastercard</option><option>Amex</option><option>Otra</option></select></label>
      <label>Próximo cierre<input type="date" name="cierre" value="2026-12-28" required></label><label>Próximo vencimiento<input type="date" name="vence" value="2027-01-08" required></label>`,
    validar: (x) => { const e = []; if (!x.nombre.trim()) e.push({ t: 'Poné un nombre.' }); if (x.vence <= x.cierre) e.push({ t: 'El vencimiento tiene que ser posterior al cierre.' }); return e; },
    efecto: (x) => `se agrega ${esc(x.nombre)} sin deuda · te vamos a recordar cargar el resumen después del ${fd(x.cierre)}`,
    aplicar: (x) => { S.tarjetas.push({ id: 't' + Date.now().toString(36), nombre: x.nombre.trim(), emisor: x.emisor.trim() || '—', red: x.red, cierre: x.cierre, vence: x.vence, abierto: 0, resumen: null }); return { id: null, titulo: 'Tarjeta agregada', efecto: 'Ya podés usarla como medio de pago en tus gastos.' }; } });
}
function fMeta(d) {
  const m0 = d.meta ? S.metas.find(x => x.id === d.meta) : null, F0 = m0 ? m0.fuentes : { liquido: true, inversiones: false, inicial: true };
  form({ titulo: m0 ? 'Editar meta' : 'Nueva meta', sub: m0 ? m0.nombre : 'Objetivo financiero', guia: d.guia, fin: d.fin,
    campos: `<label>Nombre<input name="nombre" value="${esc(m0 ? m0.nombre : d.nombre || '')}" placeholder="Ej.: Notebook" maxlength="40" required></label>
      <div class="two"><label class="big">Importe objetivo<input name="objetivo" inputmode="decimal" value="${m0 ? m0.objetivo : ''}" placeholder="0" required></label><label>Moneda<select name="moneda"><option ${(m0 ? m0.moneda : d.moneda) === 'ARS' ? 'selected' : ''}>ARS</option><option value="USD" ${(m0 ? m0.moneda : d.moneda) === 'USD' ? 'selected' : ''}>USD</option></select></label></div>
      <label>Fecha estimada (opcional)<input type="month" name="fecha" value="${esc(m0 ? m0.fecha : '')}"></label>
      <fieldset class="asig"><legend>¿De dónde puede salir el dinero?</legend>
        <label class="ck"><input type="checkbox" name="f_liquido" ${F0.liquido ? 'checked' : ''}><span><b>Disponible del mes</b><small>Ingresos menos egresos del mes</small></span></label>
        <label class="ck"><input type="checkbox" name="f_inversiones" ${F0.inversiones ? 'checked' : ''}><span><b>Inversiones</b><small>Todo lo invertido en tus plataformas</small></span></label>
        <label class="ck"><input type="checkbox" name="f_inicial" ${F0.inicial ? 'checked' : ''} data-redraw><span><b>Capital inicial</b><small>Un importe que cargás vos</small></span></label></fieldset>
      <label class="ini">Capital inicial<input name="inicial" inputmode="decimal" value="${m0 ? m0.inicial || '' : ''}" placeholder="0"></label>`,
    validar: (x) => { const e = []; if (!x.nombre.trim()) e.push({ t: 'Poné un nombre.' }); if (!(num(x.objetivo) > 0)) e.push({ t: 'Ingresá un importe objetivo.' }); if (!x.f_liquido && !x.f_inversiones && !x.f_inicial) e.push({ t: 'Elegí al menos una fuente de dinero.' }); return e; },
    efecto: (x) => { const tmp = { objetivo: num(x.objetivo), moneda: x.moneda, inicial: num(x.inicial) || 0, fuentes: { liquido: !!x.f_liquido, inversiones: !!x.f_inversiones, inicial: !!x.f_inicial }, estado: 'activa' }; const a = avanceMeta(tmp); return `avance ${pct(a.pct, 0)} con las fuentes elegidas (${a.estado}) · el mismo dinero puede medir varias metas a la vez`; },
    aplicar: (x) => { const datos = { nombre: x.nombre.trim(), objetivo: num(x.objetivo), moneda: x.moneda, fecha: x.fecha || '', inicial: x.f_inicial ? num(x.inicial) || 0 : 0, fuentes: { liquido: !!x.f_liquido, inversiones: !!x.f_inversiones, inicial: !!x.f_inicial } };
      if (m0) Object.assign(m0, datos); else S.metas.push({ id: 'mt' + Date.now().toString(36), icono: 'meta', estado: 'activa', ...datos });
      const m = m0 || S.metas[S.metas.length - 1], a = avanceMeta(m); return { id: null, ids: [m.id], titulo: m0 ? 'Meta actualizada' : 'Meta creada', efecto: `${esc(m.nombre)}: ${pct(a.pct, 0)} de avance.` }; } });
  const f = $('#sheet form'); f._redraw = (x) => { $('.ini', f).hidden = !x.f_inicial; }; f._redraw({ f_inicial: F0.inicial });
}
function fRealizada(d) {
  const m = S.metas.find(x => x.id === d.meta); if (!m) return; const a = avanceMeta(m);
  const def = m.moneda === 'ARS' ? m.objetivo : m.objetivo;
  form({ titulo: 'Marcar como realizada', sub: m.nombre,
    campos: `<p class="muted small" style="margin:0">Registra el gasto con el que usaste la meta. Ese dinero sale de tu cuenta una sola vez y la meta pasa a “Realizadas”.</p>
      <label class="big">Importe usado<input name="importe" inputmode="decimal" value="${def}" required></label>
      <label>Pagado desde<select name="cuenta">${optsFin(m.moneda === 'USD' ? 'bancousd' : 'banco', c => c.moneda === (m.moneda === 'USD' ? 'USD' : 'ARS'))}</select></label>
      <label>Categoría<select name="cat">${S.categorias.map(x => `<option value="${x.id}" ${x.id === 'Otros' ? 'selected' : ''}>${x.corto}</option>`).join('')}</select></label>${fechaCampo()}
      ${m.fuentes.inversiones ? '<p class="muted small">Si el dinero está en una plataforma, primero retiralo a una cuenta con Transferir.</p>' : ''}`,
    validar: (x) => { const e = [], imp = num(x.importe), c = cuenta(x.cuenta); if (!(imp > 0)) e.push({ t: 'Ingresá el importe usado.' }); if (c && imp > c.saldo) e.push({ t: 'Supera el saldo de ' + nombreDe(c.id) + '.', aviso: true }); if (a.estado !== 'alcanzada') e.push({ t: 'La meta todavía no llegó al 100%. Podés marcarla igual.', aviso: true }); return e; },
    efecto: (x) => `${esc(nombreDe(x.cuenta))} −${money(num(x.importe), cuenta(x.cuenta).moneda)} · gasto en ${esc(cat(x.cat).corto)} · la meta deja de medirse`,
    aplicar: (x) => { const c = cuenta(x.cuenta), imp = num(x.importe), id = nuevoId(); c.saldo -= imp;
      S.movs.push({ id, fecha: x.fecha, tipo: 'gasto', desc: 'Meta realizada: ' + m.nombre, cat: x.cat, importe: imp, moneda: c.moneda, cuenta: c.id, consumo: imp, medio: c.entidad === 'banco' || c.entidad === 'dolares' ? 'Transferencia' : undefined });
      m.estado = 'realizada'; m.realizada = { fecha: x.fecha.slice(0, 10), importe: imp, moneda: c.moneda, cuenta: c.id };
      return { id, titulo: 'Meta realizada', efecto: `Se registró el gasto de ${money(imp, c.moneda)}. ${esc(m.nombre)} pasó a Realizadas.` }; } });
}
function fAporteMeta(d) {
  const m = S.metas.find(x => x.id === d.meta); if (!m) return;
  form({ titulo: 'Sumar apartado', sub: m.nombre + ' · ' + m.moneda,
    campos: `<label class="big">Importe a sumar al capital inicial<input name="importe" inputmode="decimal" placeholder="0" required></label><p class="muted small">Registra dinero que separaste para esta meta. No mueve saldos ni cambia el patrimonio.</p>`,
    validar: (x) => !(num(x.importe) > 0) ? [{ t: 'Ingresá un importe mayor a cero.' }] : [],
    efecto: (x) => { const a = avanceMeta(m), n = Math.min(1, (a.acum + num(x.importe)) / m.objetivo); return `avance ${pct(a.pct, 0)} → ${pct(n, 0)}`; },
    aplicar: (x) => { m.inicial = (m.inicial || 0) + num(x.importe); return { id: null, titulo: 'Apartado sumado', efecto: `${esc(m.nombre)}: ${pct(avanceMeta(m).pct, 0)} de avance.` }; } });
}
/* ================= AJUSTES ================= */
function vAjustes(v) {
  const P = S.prefs.notif, prog = correosProgramados();
  const fila2 = (k, t, sub, conDias, opciones) => `<div class="nrow"><span class="rt"><b>${t}</b><small>${sub}</small></span>
    <label class="sw"><input type="checkbox" data-pref="${k}.app" ${P[k].app ? 'checked' : ''}><span>App</span></label><label class="sw"><input type="checkbox" data-pref="${k}.mail" ${P[k].mail ? 'checked' : ''}><span>Correo</span></label>
    ${conDias ? `<select data-pref="${k}.dias" aria-label="Anticipación">${opciones.map(n => `<option value="${n}" ${P[k].dias === n ? 'selected' : ''}>${n} días antes</option>`).join('')}</select>` : '<span></span>'}</div>`;
  v.innerHTML = `${card(`<div class="perfil"><span class="avatar lg">${avatarInner()}</span><span><b>${nombreUsr() ? esc(nombreUsr()) : 'Tu perfil'}</b><small>${esc(sesion.email)}</small></span><button class="btn sm" type="button" id="bImg">${IC.camara} Cambiar imagen</button></div>
    <div class="list"><div class="row"><span class="ri n">${IC.persona}</span><span class="rt"><b>Nombre</b><small>${nombreUsr() ? esc(nombreUsr()) + ' · se usa para saludarte y en los mensajes' : 'Todavía no lo cargaste. Mientras tanto, el saludo es neutral.'}</small></span><button class="btn sm" type="button" id="bNom">${nombreUsr() ? 'Editar' : 'Agregar'}</button></div></div>
    <div class="ap-row"><span class="rt"><b>Apariencia</b><small>Automático sigue el modo de tu celular</small></span><div class="seg2 ap-seg" role="group">${[['auto', 'Auto', IC.reloj], ['light', 'Claro', IC.sol], ['dark', 'Oscuro', IC.luna]].map(([k, t2, ic]) => `<button type="button" data-tema="${k}" aria-pressed="${temaPref() === k}">${ic}${t2}</button>`).join('')}</div></div>
    <p class="simul">${IC.candado} Tus datos quedan guardados solo en este celular. No hay servidor ni nube: si desinstalás la app o borrás sus datos, se pierden.</p>`)}
  ${card(`<h2>Seguridad</h2><div class="list"><div class="row"><span class="ri n">${IC.candado}</span><span class="rt"><b>PIN de acceso</b><small>${leerCred(sesion.email) ? '6 números · guardado cifrado en este celular' : 'Sin PIN definido'}</small></span><button class="btn sm" type="button" id="bPin">${leerCred(sesion.email) ? 'Cambiar PIN' : 'Definir PIN'}</button></div></div>
    `)}
  ${S.modo === 'propio' ? card(`<h2>Dólar de referencia</h2><p class="sub">Con este dólar se pasan tus dólares a pesos en toda la app.</p><select id="selRef">${CASAS.map(([k, n]) => `<option value="${k}" ${refDolar() === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`) : ''}
  ${card(`<h2>Cómo se muestran los avisos</h2><div class="seg2">${[['A', 'Franja debajo del recuadro principal'], ['B', 'Indicador dentro del recuadro principal']].map(([k, t]) => `<label><input type="radio" name="aviso" value="${k}" ${S.prefs.aviso === k ? 'checked' : ''}> ${t}</label>`).join('')}</div><p class="muted small">Vale para Inicio, Finanzas e Inversiones. Sólo aparecen cuando hay algo que atender.</p>`)}
  ${card(`<h2>Notificaciones</h2><p class="sub">Elegí qué ver en la app y qué recibir por correo en ${esc(sesion.email)}.</p>
    ${fila2('tarjeta', 'Vencimiento de tarjetas', 'Total, mínimo y fecha límite', true, [1, 3, 5, 7])}${fila2('resumen', 'Resumen pendiente de carga', 'Después de cada cierre', false)}${fila2('meta', 'Metas alcanzadas', 'Al llegar al 100%', false)}${fila2('prestamo', 'Vencimiento de préstamos', 'Cobros y pagos', true, [3, 7, 15, 30])}`)}
  ${card(`<div class="ch"><h2>Correos</h2><span class="tag">simulados · no se envían</span></div>
    <h3>Programados</h3><div class="list">${prog.map(c => `<div class="row mail"><span class="ri n">${IC.doc}</span><span class="rt"><b>${esc(c.asunto)}</b><small>${esc(c.cuerpo)}</small></span><span class="rv"><small>${fd(c.fecha)}</small></span></div>`).join('') || '<p class="muted small">Nada programado.</p>'}</div>
    <h3>Enviados</h3><div class="list">${S.correos.map(c => `<div class="row mail"><span class="ri f">${IC.ok}</span><span class="rt"><b>${esc(c.asunto)}</b><small>${esc(c.cuerpo)}</small></span><span class="rv"><small>${fd(c.fecha)}</small></span></div>`).join('') || '<p class="muted small">Todavía ninguno.</p>'}</div>
    <p class="muted small">Integración futura con un servicio de correo, respetando estas preferencias.</p>`)}
  ${card(`<h2>Datos</h2><dl class="dl"><dt>Almacenamiento</dt><dd>Este navegador (simulado)</dd><dt>Previsto</dt><dd>Base en la nube por usuario</dd><dt>Movimientos</dt><dd>${S.movs.length}</dd><dt>Meses con historial</dt><dd>${new Set(S.movs.map(m => m.fecha.slice(0, 7))).size}</dd></dl>
    <div class="actions left"><button class="btn sm" type="button" id="bReset">${IC.reset} Borrar todos mis datos</button><button class="btn sm" type="button" id="bSalir">Cerrar sesión</button></div>`)}`;
  $$('[data-pref]', v).forEach(el => el.addEventListener('change', () => { const [k, f] = el.dataset.pref.split('.'); P[k][f] = el.type === 'checkbox' ? el.checked : +el.value; guardar(); render(); }));
  $('#selRef', v)?.addEventListener('change', (e) => { S.prefs.dolarRef = e.target.value; S.mepOk = null; elegirMep(); guardar(); toast('Dólar de referencia: ' + e.target.selectedOptions[0].text); });
  $$('input[name=aviso]', v).forEach(el => el.addEventListener('change', () => { S.prefs.aviso = el.value; guardar(); toast(el.value === 'A' ? 'Avisos como franja' : 'Avisos dentro del recuadro principal'); }));
  $('#bReset').addEventListener('click', () => hoja(cab('Borrar todos mis datos') + '<p>Se borra todo lo que cargaste en este celular y la app vuelve a empezar vacía. No se puede deshacer.</p><div class="actions"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="button" id="bR">Borrar todo</button></div>', (sh) => $('#bR', sh).addEventListener('click', () => { S = VACIO_INICIAL(S.usuario); guardar(); cerrarHoja(); location.hash = 'inicio'; render(); })));
  $$('[data-tema]', v).forEach(b => b.addEventListener('click', () => { aplicarTema(b.dataset.tema); render(); }));
  $('#bNom').addEventListener('click', fNombre); $('#bImg').addEventListener('click', fPerfilImg); $('#bPin').addEventListener('click', fCambiarPin);
  $('#bSalir').addEventListener('click', () => { ls.del(SES); sesion = null; S = null; history.replaceState(null, '', location.pathname); acceso(); });
}

/* ================= ACCESO (simulado) ================= */
function iniciar() {
  coachInit();
  const sp = $('#splash');
  // el PIN se pide siempre al abrir: el correo queda precargado
  setTimeout(() => { bloquear(); sp.classList.add('fuera'); setTimeout(() => { sp.hidden = true; }, 500); }, 1700);
  let oculta = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) oculta = Date.now(); else if (sesion && oculta && Date.now() - oculta > 60e3) bloquear(); });
}
function bloquear() {
  const mail = (sesion && sesion.email) || ls.get(RKEY) || '';
  if (mail) ls.set(RKEY, mail);
  if (sesion && S) { try { guardar(); } catch (_) {} }
  sesion = null; S = null; IOLS = null; ls.del(SES); cerrarHoja?.();
  history.replaceState(null, '', location.pathname); acceso('entrar', mail);
}

/* ================= v4: helpers comunes ================= */
const catsDe = (porCat) => Object.entries(porCat).filter(([, x]) => x > 0).sort((a, b) => b[1] - a[1]).map(([k, x], i) => { const C = cat(k); return { id: C.id, k: C.corto, ic: C.ic, v: x, c: C.col || PAL[i % PAL.length] }; });
const catLista = (cats, tot, mes) => `<div class="catl">${cats.map(x => `<a href="#cat-${x.id}-${mes}"><span class="ci" style="color:${x.c}">${IC[x.ic]}</span><span>${esc(x.k)}</span><b>${money(x.v)}</b><em>${pct(x.v / (tot || 1), 0)}</em></a>`).join('')}</div>`;
const verTodos = (href, txt = 'Ver todos los movimientos') => `<a class="vertodos" href="#${href}">${txt} ${IC.flecha}</a>`;
const ORDEN = [['fd', 'Más recientes'], ['fa', 'Más antiguos'], ['id', 'Mayor importe'], ['ia', 'Menor importe']];
const ordenar = (xs, o, imp) => xs.slice().sort(o === 'fa' ? (a, b) => a.fecha.localeCompare(b.fecha) : o === 'id' ? (a, b) => imp(b) - imp(a) : o === 'ia' ? (a, b) => imp(a) - imp(b) : (a, b) => b.fecha.localeCompare(a.fecha));
const impGasto = (m) => toArs(m.consumo || m.otros || 0, m.moneda);
const nMovsCat = (id) => S.movs.filter(m => m.cat === id).length;
const TSUB = { retiro: 'Retiro a efectivo', deposito: 'Depósito de efectivo', reubicacion: 'Reubicación de efectivo', billetes: 'Cambio de billetes', moneda: 'Cambio de moneda', intercambio: 'Intercambio con otra persona' };
const totCard = (mes, s, total, varM, actual) => `<a class="card g-res tot" href="#medios-${mes}"><div><small>Total gastado en ${mesLargo(mes)}${actual ? '' : ' ' + mes.slice(0, 4)}</small><b class="g-big">${money(total)}</b><span>${pct(total / (s.ingresos || 1), 0)} de ${actual ? 'tus' : 'los'} ingresos · <u>ver por medio de pago</u></span></div>
  <div class="g-var ${varM == null ? '' : varM > 0 ? 'up' : 'down'}">${varM == null ? '—' : (varM > 0 ? '▲ ' : '▼ ') + pct(Math.abs(varM), 1)}<small>vs ${mesLargo(mesAnt(mes))}</small></div></a>`;
const mesesHasta = (ym) => { const [y, mo] = ym.split('-').map(Number), [hy, hm] = S.hoy.split('-').map(Number); return (y - hy) * 12 + (mo - hm); };

/* ---------- avatares ---------- */
const AVATARES = [
  { id: 'a1', n: 'Ola', g: ['#2E5EA8', '#477DC4'], p: '<path d="M2 14c2.5-3 5 3 7.5 0s5 3 7.5 0 3 1 5 0"/><path d="M2 9c2.5-3 5 3 7.5 0s5 3 7.5 0 3 1 5 0" opacity=".55"/>' },
  { id: 'a2', n: 'Montaña', g: ['#5B47A8', '#8068C7'], p: '<path d="M2 19l7-11 4 6 2.5-3.5L22 19z"/>' },
  { id: 'a3', n: 'Órbita', g: ['#2B7F93', '#48A8BD'], p: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5"/>' },
  { id: 'a4', n: 'Rombo', g: ['#263B5A', '#477DC4'], p: '<path d="M12 2l9 10-9 10-9-10z"/><path d="M12 7.5l4.5 4.5-4.5 4.5L7.5 12z"/>' },
  { id: 'a5', n: 'Sol', g: ['#B7791F', '#C9733A'], p: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>' },
  { id: 'a6', n: 'Hoja', g: ['#2F7D63', '#3E9B7A'], p: '<path d="M4 20c0-9 5-15 16-16-1 10-7 15-16 16z"/><path d="M4 20l8-8"/>' },
  { id: 'a7', n: 'Barras', g: ['#477DC4', '#8068C7'], p: '<path d="M5 20v-6M12 20V6M19 20v-9"/>' },
  { id: 'a8', n: 'Estrella', g: ['#6A4FB8', '#A18BD8'], p: '<path d="M12 2.5l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3 1.2-6.4-4.7-4.4 6.4-.8z"/>' },
  { id: 'a9', n: 'Luna', g: ['#1B2A44', '#263B5A'], p: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"/>' },
  { id: 'a10', n: 'Anillos', g: ['#2E5EA8', '#48A8BD'], p: '<circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/>' },
  { id: 'a11', n: 'Tendencia', g: ['#2F7D63', '#477DC4'], p: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>' },
  { id: 'a12', n: 'Brújula', g: ['#8068C7', '#C2577A'], p: '<circle cx="12" cy="12" r="9.5"/><path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3z"/>' }];
const avatarSVG = (a) => `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="ag-${a.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a.g[0]}"/><stop offset="1" stop-color="${a.g[1]}"/></linearGradient></defs><circle cx="20" cy="20" r="20" fill="url(#ag-${a.id})"/><g transform="translate(8 8)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${a.p}</g></svg>`;
function avatarInner() { const P = S.perfil || {}; if (P.tipo === 'foto' && P.foto) return `<img src="${P.foto}" alt="">`; const a = P.tipo === 'avatar' && AVATARES.find(x => x.id === P.avatar); return a ? avatarSVG(a) : nombreUsr() ? esc(nombreUsr()[0].toUpperCase()) : IC.persona; }

/* ---------- PIN (simulado: hash con sal en este navegador) ---------- */
const ckey = (e) => 'cfp-cred:' + e.toLowerCase();
const leerCred = (e) => { try { return JSON.parse(ls.get(ckey(e))); } catch (_) { return null; } };
const b64 = (u8) => btoa(String.fromCharCode(...u8));
async function hashPin(pin, saltB64, it = 150000) {
  const salt = saltB64 ? Uint8Array.from(atob(saltB64), c => c.charCodeAt(0)) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: it, hash: 'SHA-256' }, key, 256);
  return { salt: b64(salt), hash: b64(new Uint8Array(bits)), it };
}
async function guardarPin(email, pin) { ls.set(ckey(email), JSON.stringify({ ...(await hashPin(pin)), intentos: 0, bloqueo: 0 })); }
async function verificarPin(email, pin) { const c = leerCred(email); if (!c) return false; return (await hashPin(pin, c.salt, c.it)).hash === c.hash; }
const pinDebil = (p) => /^(\d)\1{5}$/.test(p) || '01234567890'.includes(p) || '09876543210'.includes(p);
const pinCampo = (name, label, ac) => `<div class="pinw"><label for="pin-${name}">${label}</label><span class="pinf"><input id="pin-${name}" name="${name}" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="${ac}" required><button type="button" class="pineye" data-pineye aria-label="Mostrar PIN" aria-pressed="false">${IC.ojo}</button></span><span class="pindots" aria-hidden="true">${'<i></i>'.repeat(6)}</span></div>`;
function montarPins(root, aviso) {
  $$('.pinw input', root).forEach(i => i.addEventListener('input', () => {
    const limpio = i.value.replace(/\D/g, '').slice(0, 6);
    if (limpio !== i.value) { i.value = limpio; aviso && aviso('El PIN sólo admite números.'); }
    $$('.pindots i', i.closest('.pinw')).forEach((d, k) => d.classList.toggle('on', k < limpio.length));
  }));
  $$('[data-pineye]', root).forEach(b => b.addEventListener('click', () => { const i = b.previousElementSibling, ver = i.type === 'password'; i.type = ver ? 'text' : 'password'; b.setAttribute('aria-pressed', ver); b.setAttribute('aria-label', ver ? 'Ocultar PIN' : 'Mostrar PIN'); b.innerHTML = ver ? IC.ojoNo : IC.ojo; i.focus(); }));
}
const msgHTML = (xs, cls = 'e') => (Array.isArray(xs) ? xs : [xs]).map(x => `<div class="${cls}">${cls === 'e' ? '✕' : cls === 'ok' ? '✓' : '⚠'} ${x}</div>`).join('');

const RKEY = 'cfp-correo-recordado';
function acceso(modo = 'entrar', email0 = '') {
  const a = $('#acceso'); a.hidden = false; document.body.classList.add('lock'); document.body.dataset.uni = 'home';
  const reg = modo === 'crear', rec = modo === 'recuperar', guardado = ls.get(RKEY) || '';
  if (!email0 && !reg) email0 = guardado;
  a.innerHTML = `<div class="auth"><div class="logo"><i></i><b>Neto</b><small>Que tu plata rinda y tus cuentas cierren</small></div>
    ${rec ? `<div class="auth-h"><button type="button" class="link" data-m="entrar">${IC.atras} Volver</button><h2>Restablecer PIN</h2><p class="muted small">Tus datos están solo en este celular y no hay forma de verificar quién sos sin un servidor. Por seguridad, <b>definir un PIN nuevo borra los datos de esta cuenta</b> en este celular (podrás recuperarlos desde tu copia de respaldo cuando esté disponible).</p></div>`
      : `<div class="tabs2 auth-tabs" role="tablist"><button type="button" role="tab" aria-selected="${!reg}" data-m="entrar">Iniciar sesión</button><button type="button" role="tab" aria-selected="${reg}" data-m="crear">Crear cuenta</button></div>`}
    <form class="frm" id="fAuth" novalidate>${reg ? '<label><span>Nombre <span class="opc">(opcional)</span></span><input name="nombre" autocomplete="given-name" maxlength="40" placeholder="Cómo querés que te llamemos"></label>' : ''}
      <label>Correo electrónico<input name="email" type="email" autocomplete="email" value="${esc(email0)}" required></label>
      ${rec ? '' : `<label class="chk"><input type="checkbox" name="recordar" ${guardado ? 'checked' : ''}><span>Recordar mi correo electrónico</span></label>`}
      ${pinCampo('pin', rec ? 'PIN nuevo' : reg ? 'Elegí un PIN de 6 números' : 'PIN de 6 números', reg || rec ? 'new-password' : 'current-password')}
      ${reg || rec ? pinCampo('pin2', 'Repetí el PIN', 'new-password') : '<button type="button" class="link olv" data-m="recuperar">¿Olvidaste tu PIN?</button>'}
      <div class="msg" aria-live="polite"></div><button class="btn primary" type="submit">${reg ? 'Crear cuenta' : rec ? 'Guardar PIN nuevo' : 'Ingresar'}</button>
      </form>
    <p class="simul">${IC.candado}<span>Todo queda guardado solo en este celular. El PIN se guarda cifrado. No uses el PIN de tu banco ni de tus tarjetas.</span></p></div>`;
  const msg = (xs, cls) => { $('.msg', a).innerHTML = msgHTML(xs, cls); };
  montarPins(a, (t) => msg(t, 'w'));
  $$('[data-m]', a).forEach(b => b.addEventListener('click', () => acceso(b.dataset.m, ($('[name=email]', a)?.value || '').trim())));
  $('#fAuth', a).addEventListener('submit', async (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), err = [], email = (d.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) err.push('Ingresá un correo válido.');
    if (!/^\d{6}$/.test(d.pin || '')) err.push('El PIN tiene que tener exactamente 6 números.');
    else if ((reg || rec) && pinDebil(d.pin)) err.push('Ese PIN es fácil de adivinar: evitá números repetidos o consecutivos.');
    if ((reg || rec) && /^\d{6}$/.test(d.pin || '') && d.pin !== d.pin2) err.push('Los dos PIN no coinciden.');
    if (err.length) return msg(err.map(esc));
    if (!window.crypto?.subtle) return msg('Este navegador no permite cifrar el PIN. Abrí el prototipo desde una conexión segura (https).');
    const recordar = () => { if (rec) return; if (d.recordar) ls.set(RKEY, email); else ls.del(RKEY); };
    const cred = leerCred(email), hayDatos = !!ls.get(dkey(email)), btn = $('button[type=submit]', a);
    btn.disabled = true;
    try {
      if (reg) { if (cred) return msg('Ya hay una cuenta con este correo en este celular. Iniciá sesión.'); await guardarPin(email, d.pin); ls.del(dkey(email)); recordar(); return entrar({ nombre: (d.nombre || '').replace(/\s+/g, ' ').trim(), email }, true); }
      if (rec) { if (!cred && !hayDatos) return msg('No hay ninguna cuenta con ese correo en este celular.'); ls.del(dkey(email)); await guardarPin(email, d.pin); toast('PIN nuevo definido · la cuenta empieza vacía'); return entrar({ email }, true); }
      if (!cred) return msg(hayDatos ? 'Esta cuenta se creó antes de usar PIN. Tocá “¿Olvidaste tu PIN?” para definir uno.' : 'No hay ninguna cuenta con ese correo en este celular. Creala en “Crear cuenta”.');
      if (cred.bloqueo > Date.now()) return msg(`Demasiados intentos. Probá de nuevo en ${Math.ceil((cred.bloqueo - Date.now()) / 60000)} min o restablecé el PIN.`);
      if (!(await verificarPin(email, d.pin))) {
        cred.intentos = (cred.intentos || 0) + 1; let t;
        if (cred.intentos >= 5) { cred.bloqueo = Date.now() + 5 * 60000; cred.intentos = 0; t = 'PIN incorrecto. Por seguridad, el acceso queda bloqueado 5 minutos.'; }
        else { const q = 5 - cred.intentos; t = `PIN incorrecto. Te ${q === 1 ? 'queda 1 intento' : 'quedan ' + q + ' intentos'} antes del bloqueo temporal.`; }
        ls.set(ckey(email), JSON.stringify(cred)); const pi = $('[name=pin]', a); pi.value = ''; pi.dispatchEvent(new Event('input')); pi.focus(); return msg(t);
      }
      cred.intentos = 0; cred.bloqueo = 0; ls.set(ckey(email), JSON.stringify(cred)); recordar(); entrar({ email }, false);
    } finally { btn.disabled = false; }
  });
  (reg ? $('[name=nombre]', a) : email0 ? $('#pin-pin', a) : $('[name=email]', a)).focus();
}
function entrar(ses, nuevo) {
  const a = $('#acceso'); let nombre = ses.nombre;
  if (!nombre) { try { nombre = (JSON.parse(ls.get(dkey(ses.email))) || {}).usuario; } catch (_) {} nombre = nombre || ''; }
  sesion = { nombre, email: ses.email }; ls.set(SES, JSON.stringify(sesion)); cargarDatos(); if (nuevo) { S = VACIO_INICIAL(nombre); guardar(); }
  a.hidden = true; a.innerHTML = ''; document.body.classList.remove('lock'); location.hash = 'inicio'; render(); refrescarFuentes();
}
function fCambiarPin() {
  const tiene = !!leerCred(sesion.email);
  hoja(cab(tiene ? 'Cambiar PIN' : 'Definir PIN', 'Usá 6 números que no sean obvios') + `<form class="frm" id="fPin" novalidate>${tiene ? pinCampo('actual', 'PIN actual', 'current-password') : ''}${pinCampo('pin', 'PIN nuevo', 'new-password')}${pinCampo('pin2', 'Repetí el PIN nuevo', 'new-password')}<div class="msg" aria-live="polite"></div><div class="actions"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>`, (s) => {
    const msg = (xs, cls) => { $('.msg', s).innerHTML = msgHTML(xs, cls); };
    montarPins(s, (t) => msg(t, 'w'));
    $('#fPin', s).addEventListener('submit', async (e) => {
      e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), err = [];
      if (tiene && !/^\d{6}$/.test(d.actual || '')) err.push('Ingresá tu PIN actual.');
      if (!/^\d{6}$/.test(d.pin || '')) err.push('El PIN nuevo tiene que tener 6 números.'); else if (pinDebil(d.pin)) err.push('Ese PIN es fácil de adivinar.');
      if (d.pin !== d.pin2) err.push('Los PIN nuevos no coinciden.');
      if (err.length) return msg(err);
      if (tiene && !(await verificarPin(sesion.email, d.actual))) return msg('El PIN actual no es correcto.');
      await guardarPin(sesion.email, d.pin); cerrarHoja(); toast('PIN actualizado'); render();
    });
  });
}

/* ---------- nombre del perfil ---------- */
function fNombre() {
  hoja(cab('Tu nombre', 'Se usa para saludarte y personalizar los mensajes') + `<form class="frm" id="fNom" novalidate><label>Nombre<input name="nombre" autocomplete="given-name" maxlength="40" value="${esc(nombreUsr())}" placeholder="Cómo querés que te llamemos"></label><p class="muted small">Si lo dejás vacío, la app usa un saludo neutral.</p><div class="actions"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>`, (s) => {
    const i = $('[name=nombre]', s); i.focus(); i.select();
    $('#fNom', s).addEventListener('submit', (e) => { e.preventDefault(); const n = i.value.replace(/\s+/g, ' ').trim(); S.usuario = n; sesion.nombre = n; ls.set(SES, JSON.stringify(sesion)); guardar(); cerrarHoja(); render(); toast(n ? 'Nombre guardado' : 'Nombre borrado · saludo neutral'); });
  });
}

/* ---------- imagen de perfil ---------- */
function fPerfilImg() {
  const P = S.perfil; let modo = P.tipo === 'foto' ? 'foto' : 'avatar', foto = P.foto || '', av = P.avatar || AVATARES[0].id, borrada = false;
  hoja(cab('Imagen de perfil', 'Se muestra en tu perfil y en el encabezado') + `<div class="tabs2 pf-tabs" role="tablist"><button type="button" role="tab" data-pf="avatar">Avatar</button><button type="button" role="tab" data-pf="foto">Foto</button></div><div class="pf-body"></div>
    <div class="actions"><button class="btn" type="button" id="pfIni">Usar mi inicial</button><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="button" id="pfOk">Guardar</button></div>`, (s) => {
    const pintar = () => {
      $$('[data-pf]', s).forEach(b => b.setAttribute('aria-selected', b.dataset.pf === modo));
      const body = $('.pf-body', s);
      body.innerHTML = modo === 'foto'
        ? `<div class="pf-foto"><span class="avatar xl">${foto ? '<img src="' + foto + '" alt="Vista previa de tu foto">' : IC.camara}</span><div><div class="actions left"><label class="btn sm"><input type="file" accept="image/*" id="pfFile" hidden>${foto ? 'Reemplazar foto' : 'Elegir foto'}</label>${foto ? '<button class="btn sm" type="button" id="pfDel">' + IC.basura + ' Eliminar</button>' : ''}</div><p class="muted small">JPG, PNG o WebP. Se recorta en círculo y se guarda reducida sólo en este celular.</p><div class="msg"></div></div></div>`
        : `<div class="avgrid" role="radiogroup" aria-label="Avatares">${AVATARES.map(x => `<button type="button" role="radio" aria-checked="${av === x.id}" data-av="${x.id}" aria-label="${x.n}" title="${x.n}">${avatarSVG(x)}</button>`).join('')}</div>`;
      $$('[data-av]', body).forEach(b => b.addEventListener('click', () => { av = b.dataset.av; pintar(); }));
      $('#pfDel', body)?.addEventListener('click', () => { foto = ''; borrada = true; pintar(); });
      $('#pfFile', body)?.addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return; const msg = $('.msg', body);
        if (!/^image\//.test(f.type)) { msg.innerHTML = msgHTML('Elegí un archivo de imagen.'); return; }
        if (f.size > 12e6) { msg.innerHTML = msgHTML('La imagen supera 12 MB.'); return; }
        const fr = new FileReader(); fr.onload = () => { const img = new Image(); img.onload = () => { const cv = document.createElement('canvas'), k = Math.min(img.width, img.height); cv.width = cv.height = 192; cv.getContext('2d').drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, 192, 192); foto = cv.toDataURL('image/jpeg', 0.85); borrada = false; pintar(); }; img.onerror = () => { msg.innerHTML = msgHTML('No se pudo leer la imagen.'); }; img.src = fr.result; }; fr.readAsDataURL(f);
      });
    };
    $$('[data-pf]', s).forEach(b => b.addEventListener('click', () => { modo = b.dataset.pf; pintar(); }));
    $('#pfIni', s).addEventListener('click', () => { P.tipo = 'inicial'; if (borrada) P.foto = ''; guardar(); cerrarHoja(); render(); toast('Se muestra tu inicial'); });
    $('#pfOk', s).addEventListener('click', () => { if (borrada) P.foto = ''; if (modo === 'foto') { if (foto) { P.tipo = 'foto'; P.foto = foto; } else P.tipo = 'inicial'; } else { P.tipo = 'avatar'; P.avatar = av; } guardar(); cerrarHoja(); render(); toast('Imagen de perfil actualizada'); });
    pintar();
  });
}

/* ---------- categorías ---------- */
const CAT_IC = [['cat_cubiertos', 'Comida'], ['cat_carrito', 'Súper'], ['cat_cafe', 'Café'], ['cat_casa', 'Casa'], ['cat_enchufe', 'Servicios'], ['cat_wifi', 'Internet'], ['cat_celular', 'Celular'], ['cat_auto', 'Auto'],
  ['cat_avion', 'Viajes'], ['cat_ticket', 'Entradas'], ['cat_musica', 'Música'], ['cat_salud', 'Salud'], ['cat_pesa', 'Deporte'], ['cat_libro', 'Educación'], ['cat_bolsa', 'Compras'], ['cat_ropa', 'Ropa'],
  ['cat_regalo', 'Regalos'], ['cat_mascota', 'Mascotas'], ['cat_familia', 'Familia'], ['cat_herramienta', 'Arreglos'], ['cat_impuesto', 'Impuestos'], ['cat_ahorro', 'Ahorro'], ['cat_hoja', 'Plantas'], ['cat_otros', 'Otros']];
const COLS_CAT = ['#477DC4', '#8068C7', '#48A8BD', '#263B5A', '#A18BD8', '#668CD0', '#C9733A', '#3E9B7A', '#C2577A', '#9AA4B5'];
function vCategorias(v, c) {
  const s = c.sm;
  v.innerHTML = `${card(`<p class="sub" style="margin-top:0">Ordenan el gráfico de torta y tus análisis. Cambiá nombre, ícono y color, creá las tuyas o eliminá las que no uses.</p><div class="list">${S.categorias.map(C => { const n = nMovsCat(C.id);
    return `<div class="row catrow"><span class="cbub" style="--cc:${C.col}">${IC[C.ic] || IC.cat_otros}</span><span class="rt"><b>${esc(C.corto)}</b><small>${money(s.porCat[C.id] || 0)} en ${mesLargo(c.mes)} · ${n} ${n === 1 ? 'movimiento' : 'movimientos'} en total</small></span><span class="mc-act"><button class="link" type="button" data-acc="categoria" data-cat="${C.id}">Editar</button>${C.fija ? '<span class="tag">fija</span>' : `<button class="link danger" type="button" data-acc="borrarcat" data-cat="${C.id}">Eliminar</button>`}</span></div>`; }).join('')}</div>`)}
  <div class="quick"><button class="chipb" type="button" data-acc="categoria">${IC.plus}Nueva categoría</button></div>
  <p class="foot" style="text-align:left;margin:0">“Otros” no se puede eliminar: recibe lo que no tiene categoría. Para cambiar la categoría de un gasto, abrilo desde cualquier listado.</p>`;
}
function fCategoria(d) {
  const C = d.cat ? S.categorias.find(x => x.id === d.cat) : null, usados = new Set(S.categorias.map(x => x.col));
  const col0 = C ? C.col : COLS_CAT.find(x => !usados.has(x)) || COLS_CAT[0];
  form({ titulo: C ? 'Editar categoría' : 'Nueva categoría', sub: 'Se usa en el gráfico de torta y en tus análisis',
    campos: `<label>Nombre<input name="nombre" maxlength="24" value="${esc(C ? C.corto : '')}" placeholder="Ej.: Mascotas" required></label>
      <fieldset class="icpick"><legend>Ícono</legend><div>${CAT_IC.map(([k, t]) => `<label title="${t}"><input type="radio" name="ic" value="${k}" ${(C ? C.ic : 'cat_otros') === k ? 'checked' : ''}><span>${IC[k]}<small>${t}</small></span></label>`).join('')}</div></fieldset>
      <fieldset class="colpick"><legend>Color</legend><div>${COLS_CAT.map(k => `<label><input type="radio" name="col" value="${k}" ${col0 === k ? 'checked' : ''} aria-label="Color ${k}"><span style="background:${k}"></span></label>`).join('')}</div></fieldset>`,
    validar: (x) => { const n = (x.nombre || '').trim(), e = []; if (!n) e.push({ t: 'Poné un nombre.' }); else if (S.categorias.some(y => y.id !== C?.id && y.corto.toLowerCase() === n.toLowerCase())) e.push({ t: 'Ya existe una categoría con ese nombre.' }); return e; },
    efecto: (x) => C ? `${esc(C.corto)} pasa a mostrarse como ${esc(x.nombre.trim())}; sus ${nMovsCat(C.id)} movimientos y los gráficos se actualizan` : 'aparece al registrar gastos; el gráfico la muestra cuando tenga movimientos',
    aplicar: (x) => { const n = x.nombre.trim(); if (C) Object.assign(C, { corto: n, ic: x.ic, col: x.col }); else { const i = S.categorias.findIndex(y => y.fija); S.categorias.splice(i < 0 ? S.categorias.length : i, 0, { id: 'c' + Date.now().toString(36), corto: n, ic: x.ic, col: x.col }); }
      return { simple: true, titulo: C ? 'Categoría actualizada' : 'Categoría creada', efecto: esc(n) }; } });
}
function fBorrarCat(d) {
  const C = S.categorias.find(x => x.id === d.cat); if (!C || C.fija) return;
  const n = nMovsCat(C.id), otras = S.categorias.filter(x => x.id !== C.id);
  form({ titulo: 'Eliminar ' + esc(C.corto), sub: n ? `${n} movimientos la usan` : 'No tiene movimientos',
    campos: n ? `<label>Pasar sus movimientos a<select name="dest">${otras.map(x => `<option value="${x.id}" ${x.fija ? 'selected' : ''}>${esc(x.corto)}</option>`).join('')}</select></label>` : '<p class="muted small">Se quita de la lista. No cambia ningún importe.</p>',
    validar: () => [], efecto: (x) => n ? `${n} movimientos pasan a ${esc(cat(x.dest).corto)} · los totales no cambian, sólo cómo se reparten` : 'la categoría deja de aparecer',
    aplicar: (x) => { if (n) S.movs.forEach(m => { if (m.cat === C.id) m.cat = x.dest; }); S.categorias = S.categorias.filter(y => y.id !== C.id); return { simple: true, titulo: 'Categoría eliminada', efecto: esc(C.corto) + (n ? ' · movimientos reasignados' : '') }; } });
}

/* ---------- análisis de gastos ---------- */
function mesesTabla(hasta) {
  const ms = [...new Set(S.movs.map(m => m.fecha.slice(0, 7)))].filter(m => m < hasta).sort();
  if (!ms.length) return '<p class="muted">Todavía no hay meses anteriores.</p>';
  const tot = ms.map(m => { const x = statsMes(m); return x.consumo + x.otros; }), mx = Math.max(...tot), mn = Math.min(...tot);
  const vr = ms.map((m, i) => { const p = i ? tot[i - 1] : (() => { const x = statsMes(mesAnt(m)); return x ? x.consumo + x.otros : null; })(); return p ? tot[i] / p - 1 : null; });
  const k = (t) => UI.oculto ? '••' : '$' + Math.round(t / 1e3) + 'k';
  const cel = (i, html, cls = '') => `<td data-col="${i}" class="${cls}"><a href="#mes-${ms[i]}" tabindex="-1">${html}</a></td>`;
  return `<div class="mtab" id="mtab" style="--n:${ms.length}"><table><caption class="sr">Total gastado por mes y variación respecto del mes anterior</caption>
    <thead><tr><th scope="row">Mes</th>${ms.map((m, i) => `<th scope="col" data-col="${i}"><a href="#mes-${m}" aria-label="Ver ${mesLargo(m)} ${m.slice(0, 4)}">${mesCorto(m)}<small>${m.slice(0, 4)}</small></a></th>`).join('')}</tr></thead>
    <tbody><tr><th scope="row">Gastado</th>${tot.map((t, i) => cel(i, `<b>${k(t)}</b>`)).join('')}</tr>
    <tr><th scope="row">Variación</th>${vr.map((x, i) => cel(i, x == null ? '—' : `${x > 0 ? '▲' : '▼'}${pct(Math.abs(x), 0)}`, x == null ? '' : x > 0.0005 ? 'neg' : 'pos')).join('')}</tr>
    <tr class="evo"><th scope="row">Evolución</th>${tot.map((t, i) => cel(i, `<span class="mtb"><i style="height:${(22 + 78 * (mx > mn ? (t - mn) / (mx - mn) : 1)).toFixed(0)}%"></i></span>`, t === mx ? 'max' : t === mn ? 'min' : '')).join('')}</tr></tbody></table></div>
    <p class="muted small mtab-ley">▲ gastaste más que el mes anterior · ▼ gastaste menos · la barra más alta es el mes de mayor gasto. Deslizá para ver meses anteriores y tocá uno para abrirlo.</p>`;
}
function montarTabla(v) {
  const el = $('#mtab', v); if (!el) return;
  fig(el, (e, w) => { if (!w) return; e.style.setProperty('--cw', Math.max(44, (w - (w < 420 ? 66 : 84)) / 6) + 'px'); if (!e._ini) { e._ini = 1; requestAnimationFrame(() => { e.scrollLeft = e.scrollWidth; }); } });
  el.addEventListener('mouseover', (ev) => { const c = ev.target.closest('[data-col]'); $$('.hov', el).forEach(x => x.classList.remove('hov')); if (c) $$(`[data-col="${c.dataset.col}"]`, el).forEach(x => x.classList.add('hov')); });
  el.addEventListener('mouseleave', () => $$('.hov', el).forEach(x => x.classList.remove('hov')));
  $$('[data-mt]', v).forEach(b => b.addEventListener('click', () => el.scrollBy({ left: +b.dataset.mt * el.clientWidth * 0.8, behavior: 'smooth' })));
}
const navTabla = () => `<span class="mtnav"><button type="button" class="ib" data-mt="-1" aria-label="Ver meses más antiguos">${IC.atras}</button><button type="button" class="ib" data-mt="1" aria-label="Ver meses más recientes">${IC.flecha}</button></span>`;

function vGastos(v, c) {
  const s = statsMes(c.mes), sa = statsMes(mesAnt(c.mes)), total = s.consumo + s.otros, totAnt = sa ? sa.consumo + sa.otros : null, varM = totAnt ? total / totAnt - 1 : null;
  const cats = catsDe(s.porCat);
  v.innerHTML = `${tabsAnalisis('gastos')}
  ${totCard(c.mes, s, total, varM, true)}
  ${card(`<div class="ch"><h2>Por categoría</h2><a class="link" href="#categorias">Editar categorías ${IC.flecha}</a></div><div class="g-cat"><div class="fig dn2" id="fG"></div>${catLista(cats, s.consumo, c.mes)}</div>`)}
  ${card(`<div class="ch"><h2>Meses anteriores</h2>${navTabla()}</div>${mesesTabla(c.mes)}`)}
  ${card(`<div class="ch"><h2>Gastos de ${mesLargo(c.mes)}</h2><span class="muted small">${s.gastos.length} registros</span></div><div class="list">${s.gastos.slice(0, 3).map(movFila).join('') || '<p class="muted">Sin gastos registrados.</p>'}</div>${s.gastos.length ? verTodos('gastos-' + c.mes) : ''}`)}`;
  donut($('#fG'), cats, [mesLargo(c.mes), mill(s.consumo)]);
  montarTabla(v);
}
function vMes(v, mes) {
  const s = statsMes(mes); if (!s) return nf(v);
  const sa = statsMes(mesAnt(mes)), total = s.consumo + s.otros, totAnt = sa ? sa.consumo + sa.otros : null, varM = totAnt ? total / totAnt - 1 : null;
  const cats = catsDe(s.porCat), mx = cats.length ? cats[0].v : 1;
  v.innerHTML = `${totCard(mes, s, total, varM, false)}
  ${card(`<h2>Por categoría</h2><div class="g-cat"><div class="fig dn2" id="fG"></div>${catLista(cats, s.consumo, mes)}</div>`)}
  ${card(`<h2>Comparación entre categorías</h2><div class="cbars">${cats.map(x => { const a = sa && sa.porCat[x.id] || 0, d = a ? x.v / a - 1 : null; return `<a href="#cat-${x.id}-${mes}"><span class="ci" style="color:${x.c}">${IC[x.ic]}</span><span>${esc(x.k)}</span><span class="ht"><i style="width:${(x.v / mx * 100).toFixed(1)}%;background:${x.c}"></i></span><b>${money(x.v)}</b><em class="${d > 0.005 ? 'neg' : d < -0.005 ? 'pos' : ''}">${d == null ? '—' : pct(d, 0, true)}</em></a>`; }).join('')}</div><p class="muted small">La última columna compara con ${mesLargo(mesAnt(mes))}.</p>`)}
  ${card(`<div class="ch"><h2>Movimientos</h2><span class="muted small">${s.gastos.length} registros</span></div><div class="list">${s.gastos.slice(0, 3).map(movFila).join('') || '<p class="muted">Sin gastos.</p>'}</div>${s.gastos.length ? verTodos('gastos-' + mes) : ''}`)}`;
  donut($('#fG'), cats, [mesLargo(mes), mill(s.consumo)]);
}
function vMedios(v, mes) {
  const s = statsMes(mes); if (!s) return nf(v);
  const g = s.gastos, por = {};
  for (const m of g) { const k = medioDe(m); const o = por[k] = por[k] || { k, v: 0, n: 0 }; o.v += impGasto(m); o.n++; }
  const rows = Object.values(por).sort((a, b) => b.v - a.v).map(r => ({ ...r, c: MEDIOS_COL[r.k] || '#9AA4B5' })), tot = rows.reduce((a, r) => a + r.v, 0) || 1;
  const sel = rows.some(r => r.k === UI.medioSel) ? UI.medioSel : '';
  const lista = g.filter(m => !sel || medioDe(m) === sel);
  v.innerHTML = `${card(`<small class="muted" style="font-weight:700">Gasto de ${mesLargo(mes)} por medio de pago</small><b class="g-big" style="display:block">${money(tot)}</b>
    <div class="g-cat"><div class="fig dn2" id="fM"></div><div class="mlist">${rows.map(r => `<button type="button" data-medio="${esc(r.k)}" aria-pressed="${sel === r.k}"><i class="dot" style="background:${r.c}"></i><span>${esc(r.k)}<small>${r.n} ${r.n === 1 ? 'operación' : 'operaciones'}</small></span><b>${money(r.v)}</b><em>${pct(r.v / tot, 0)}</em></button>`).join('')}</div></div>
    <p class="muted small">Muestra cómo pagaste los gastos ya registrados. Los pagos de resúmenes de tarjeta no se suman: el consumo ya se contó al comprar.</p>`)}
  ${card(`<div class="ch"><h2>${sel ? esc(sel) : 'Todos los medios'}</h2>${sel ? '<button class="link" type="button" data-medio="">Quitar filtro</button>' : `<span class="muted small">${lista.length} registros</span>`}</div><div class="list">${lista.slice(0, 3).map(movFila).join('') || '<p class="muted">Sin gastos.</p>'}</div>${lista.length ? verTodos(`gastos-${mes}${sel ? '?medio=' + encodeURIComponent(sel) : ''}`) : ''}`)}`;
  donut($('#fM'), rows, sel ? [sel, pct((rows.find(r => r.k === sel) || {}).v / tot, 0)] : ['Total', mill(tot)]);
  $$('[data-medio]', v).forEach(b => b.addEventListener('click', () => { UI.medioSel = UI.medioSel === b.dataset.medio ? '' : b.dataset.medio; render(); }));
}
const tablaMovs = (xs) => `<div class="dtw"><table class="tbl"><thead><tr><th scope="col">Fecha</th><th scope="col">Descripción</th><th scope="col">Categoría</th><th scope="col">Medio de pago</th><th scope="col" class="r">Importe</th></tr></thead><tbody>${xs.map(m => { const C = m.cat ? cat(m.cat) : null;
  return `<tr data-mov="${esc(m.id)}" tabindex="0"><td class="f">${esc(fdt(m.fecha))}</td><td class="d"><b>${esc(m.desc)}</b>${m.cuotas > 1 ? `<small>en ${m.cuotas} cuotas · cuenta la del mes</small>` : ''}${m.nota ? `<small class="mvnota">${IC.nota}<span>${esc(m.nota)}</span></small>` : ''}</td><td class="c">${C ? `<span class="cchip" style="--cc:${C.col}">${IC[C.ic]}${esc(C.corto)}</span>` : '<span class="cchip" style="--cc:#9AA4B5">Otros egresos</span>'}</td><td class="m">${esc(medioDe(m))}${nombreDe(m.tarjeta || m.cuenta) !== medioDe(m) ? `<small>${esc(nombreDe(m.tarjeta || m.cuenta))}</small>` : ''}</td><td class="r"><b>−${money(impGasto(m))}</b></td></tr>`; }).join('')}</tbody></table></div>`;
function vGastosMes(v, mes) {
  const s = statsMes(mes); if (!s || !s.conDetalle) return nf(v);
  if (UI.gx.mes !== mes) UI.gx = { tipo: '', cat: '', medio: '', q: '', orden: 'fd', mes };
  const G = UI.gx, q = G.q.toLowerCase();
  const xs = ordenar(s.gastos.filter(m => (!G.tipo || (G.tipo === 'consumo' ? m.consumo : m.otros)) && (!G.cat || m.cat === G.cat) && (!G.medio || medioDe(m) === G.medio) && (!q || (m.desc + ' ' + (m.nota || '') + ' ' + (m.cat ? cat(m.cat).corto : '')).toLowerCase().includes(q))), G.orden, impGasto);
  const tot = xs.reduce((a, m) => a + impGasto(m), 0), catsU = [...new Set(s.gastos.map(m => m.cat).filter(Boolean))], medios = [...new Set(s.gastos.map(medioDe))];
  v.innerHTML = card(`<div class="ch"><div><small class="muted" style="font-weight:700">${xs.length} de ${s.gastos.length} registros${G.tipo || G.cat || G.medio || q ? ' · filtrado' : ''}</small><b class="g-big" style="display:block">${money(tot)}</b></div><a class="link" href="#medios-${mes}">Por medio ${IC.flecha}</a></div>
    <div class="filters"><div class="seg">${[['', 'Todos'], ['consumo', 'Consumo'], ['otros', 'Otros egresos']].map(([k, t]) => `<button type="button" data-gt="${k}" aria-pressed="${G.tipo === k}">${t}</button>`).join('')}</div>
    <div class="frow4"><select id="gC" aria-label="Categoría"><option value="">Todas las categorías</option>${catsU.map(k => `<option value="${esc(k)}" ${G.cat === k ? 'selected' : ''}>${esc(cat(k).corto)}</option>`).join('')}</select>
      <select id="gM" aria-label="Medio de pago"><option value="">Todos los medios</option>${medios.map(k => `<option ${G.medio === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
      <select id="gO" aria-label="Ordenar">${ORDEN.map(([k, t]) => `<option value="${k}" ${G.orden === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
      <input id="gQ" type="search" placeholder="Buscar" value="${esc(G.q)}" aria-label="Buscar"></div></div>
    ${xs.length ? tablaMovs(xs) : '<p class="muted">Sin resultados con estos filtros.</p>'}
    <p class="muted small">Incluye consumos y otros egresos. Las cuotas cuentan por mes; los pagos de resúmenes y las transferencias propias no son gastos. Tocá un movimiento para ver el detalle o cambiar su categoría.</p>`);
  $$('[data-gt]', v).forEach(b => b.addEventListener('click', () => { G.tipo = b.dataset.gt; render(); }));
  $('#gC').addEventListener('change', e => { G.cat = e.target.value; render(); }); $('#gM').addEventListener('change', e => { G.medio = e.target.value; render(); }); $('#gO').addEventListener('change', e => { G.orden = e.target.value; render(); });
  $('#gQ').addEventListener('input', e => { G.q = e.target.value; clearTimeout(vGastosMes.t); vGastosMes.t = setTimeout(() => { render(); const i = $('#gQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); });
}
function vCategoria(v, id, mes) {
  const C = S.categorias.find(x => x.id === id), s = statsMes(mes); if (!C || !s) return nf(v);
  const val = s.porCat[id] || 0, sa = statsMes(mesAnt(mes)), ant = sa ? sa.porCat[id] || 0 : 0, d = ant ? val / ant - 1 : null;
  const ms = [...new Set(S.movs.map(m => m.fecha.slice(0, 7)))].filter(m => m <= mes).sort().slice(-6), xs = s.gastos.filter(m => m.cat === id);
  v.innerHTML = `<section class="card cat-hero" style="--cc:${C.col}"><span class="cbub lg">${IC[C.ic]}</span><div><small>${esc(C.corto)} · ${mesLargo(mes)} ${mes.slice(0, 4)}</small><b class="g-big">${money(val)}</b><span class="muted small">${pct(val / (s.consumo || 1), 0)} de tu consumo · ${d == null ? 'sin dato del mes anterior' : Math.abs(d) < 0.005 ? 'igual que ' + mesLargo(mesAnt(mes)) : `${d > 0 ? '▲' : '▼'} ${pct(Math.abs(d), 0)} vs ${mesLargo(mesAnt(mes))}`}</span></div><button class="link" type="button" data-acc="categoria" data-cat="${C.id}">Editar</button></section>
  ${card(`<div class="ch"><h2>Últimos meses</h2><span class="muted small">Tocá una barra</span></div><div class="fig mini" id="fCB"></div>`)}
  ${card(`<div class="ch"><h2>Movimientos</h2><span class="muted small">${xs.length}</span></div><div class="list">${xs.slice(0, 3).map(movFila).join('') || '<p class="muted">Sin movimientos en esta categoría este mes.</p>'}</div>${xs.length ? verTodos(`gastos-${mes}?cat=${id}`) : ''}`)}
  ${card(`<h2>Cómo se calcula</h2><p class="small muted" style="margin-bottom:0">Suma de los consumos de ${mesLargo(mes)} asignados a esta categoría. Las compras en cuotas cuentan sólo la cuota del mes y los reintegros restan. Si cambiás la categoría de un movimiento, este total se actualiza.</p>`)}`;
  barrasV($('#fCB'), ms.map(m => mesCorto(m)), ms.map(m => statsMes(m).porCat[id] || 0), mill, ms.indexOf(mes), ms.map(m => `cat-${id}-${m}`));
}

/* ---------- desgloses: Inicio, Finanzas, Inversiones ---------- */
function vDisponible(v, c) {
  const s = c.sm, ing = S.movs.filter(m => m.fecha.startsWith(c.mes) && ((m.tipo === 'ingreso' && m.sub !== 'Reintegro') || m.ingresoFin)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const ms = [...new Set(S.movs.map(m => m.fecha.slice(0, 7)))].filter(m => m <= c.mes).sort().slice(-6).reverse();
  v.innerHTML = `<section class="hero fin sm"><div class="hero-top"><span>Disponible de ${mesLargo(c.mes)}</span>${ojo()}</div><div class="hero-amt">${money(c.disponible)}</div><div class="hero-var">Lo que te queda del mes: ingresos menos egresos</div></section>
  ${card(`<div class="ch"><h2>Cómo se calcula</h2><button type="button" class="btn xs" id="bEdDisp">Editar</button></div><span class="stack" role="img" aria-label="Reparto de los ingresos del mes">${[[s.consumo, '#C9733A', 'Consumos'], [s.otros, '#E3A574', 'Otros egresos'], [Math.max(0, c.disponible), '#1F8A5B', 'Disponible']].map(([x, col, k]) => x > 0 ? `<i style="flex:${x};background:${col}" title="${k}"></i>` : '').join('')}</span>
    <div class="sum"><span>Ingresos del mes</span><b>${money(s.ingresos)}</b><a href="#analisis-gastos">− Consumos</a><b>${money(s.consumo)}</b><span>− Otros egresos</span><b>${money(s.otros)}</b>${s.corr ? `<span>${s.corr > 0 ? '+' : '−'} Corrección manual</span><b>${money(Math.abs(s.corr))}</b>` : ''}<span>= Disponible</span><b class="big2">${money(c.disponible)}</b></div>
    <p class="small muted" style="margin-bottom:0">Los consumos con tarjeta cuentan el mes en que comprás (sólo la cuota del mes). Las transferencias propias, los aportes a inversiones y los pagos de resúmenes no restan.</p>`)}
  ${card(`<h2>Ingresos de ${mesLargo(c.mes)}</h2><div class="list">${ing.map(movFila).join('') || '<p class="muted">Sin ingresos registrados.</p>'}</div>`)}
  ${card(`<h2>Últimos meses</h2><div class="dtw"><table class="tbl num"><thead><tr><th scope="col">Mes</th><th scope="col" class="r">Ingresos</th><th scope="col" class="r">Egresos</th><th scope="col" class="r">Disponible</th></tr></thead><tbody>${ms.map(m => { const x = statsMes(m), dd = x.ingresos - x.consumo - x.otros + (x.corr || 0); return `<tr data-href="${m === c.mes ? 'analisis-gastos' : 'mes-' + m}" tabindex="0"><td>${mesLargo(m)} ${m.slice(0, 4)}</td><td class="r">${money(x.ingresos)}</td><td class="r">${money(x.consumo + x.otros)}</td><td class="r ${dd >= 0 ? 'pos' : 'neg'}">${money(dd)}</td></tr>`; }).join('')}</tbody></table></div>`)}
  ${card(`<h2>Qué no es</h2><p class="small muted" style="margin-bottom:0">No es el dinero que tenés en tus cuentas: eso es tu <a href="#liquido">dinero disponible (${money(c.liquido)})</a>. Este número mide cuánto te sobró en el mes. Las metas que usan “Disponible del mes” toman este valor.</p>`)}`;
  const be = v.querySelector('#bEdDisp'); if (be) be.addEventListener('click', () => fEditarDisponible(c.mes));
}
function fEditarDisponible(mes) {
  const s = statsMes(mes) || { ingresos: 0, consumo: 0, otros: 0, corr: 0 }, base = s.ingresos - s.consumo - s.otros, act = base + (s.corr || 0);
  form({ titulo: 'Editar el disponible', sub: mesLargo(mes) + ' ' + mes.slice(0, 4), fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Poné cuánto te queda de ${mesLargo(mes)}. Solo cambia este número del análisis: <b>no toca el saldo de tus cuentas</b> ni borra movimientos. Los gastos que cargues después lo siguen bajando.</span></div>
      <p class="muted small" style="margin:0 0 8px">Calculado con tus movimientos: <b>${money(base)}</b></p>
      <label class="big">Disponible real<input name="v" inputmode="decimal" value="${String(Math.round(act * 100) / 100).replace('.', ',')}" required></label>`,
    validar: (x) => x.v.trim() !== '' && !isNaN(num(x.v)) ? [] : [{ t: 'Ingresá el disponible (puede ser 0).' }],
    efecto: (x) => { const v = num(x.v); return Math.abs(v - act) < 0.005 ? 'El disponible no cambia.' : `Disponible de ${mesLargo(mes)}: ${money(act)} → <b>${money(v)}</b> · tus cuentas no cambian`; },
    aplicar: (x) => { const d = Math.round((num(x.v) - base) * 100) / 100; S.corrDisp = S.corrDisp || {};
      if (Math.abs(d) < 0.005) delete S.corrDisp[mes]; else S.corrDisp[mes] = d; return { id: null, titulo: 'Disponible actualizado' }; } });
}
function vLiquido(v, c) {
  const cs = finCuentas().map(x => ({ x, ars: toArs(x.saldo, x.moneda) })).sort((a, b) => b.ars - a.ars), tot = c.liquido || 1;
  const porMon = {}; cs.forEach(({ x, ars }) => { porMon[x.moneda] = (porMon[x.moneda] || 0) + ars; });
  const monRows = Object.entries(porMon).map(([k, val]) => ({ k: k === 'ARS' ? 'Pesos' : 'Dólares', v: val, c: k === 'ARS' ? '#477DC4' : '#263B5A' }));
  v.innerHTML = `<section class="hero fin sm"><div class="hero-top"><span>Dinero disponible</span>${ojo()}</div><div class="hero-amt">${money(c.liquido)}</div><div class="hero-var">Cuentas, billeteras y efectivo</div></section>
  ${card(`<h2>Por moneda</h2>${barrasH(monRows, tot)}<p class="muted small" style="margin-bottom:0">Los dólares se pasan a pesos a $ ${nf0.format(S.mep)} (tipo de cambio DEMO).</p>`)}
  ${card(`<h2>Por cuenta</h2><div class="list">${cs.map(({ x, ars }) => `<a class="row" href="#entidad-${x.entidad}"><span class="sq" style="background:${COL_ENT[x.entidad] || '#668CD0'}"></span><span class="rt"><b>${esc(x.nombre)}</b><small>${esc(S.entidades.find(e => e.id === x.entidad)?.nombre || '')} · ${x.moneda === 'ARS' ? 'pesos' : 'dólares'}</small></span><span class="rv"><b>${money(x.saldo, x.moneda)}</b><small>${pct(ars / tot, 0)}</small></span>${IC.flecha}</a>`).join('')}</div>`)}
  ${card(`<h2>Cómo se calcula</h2><p class="small muted" style="margin-bottom:0">Es la suma de los saldos de tus cuentas, billeteras y efectivo. No incluye el dinero dentro de Balanz, IOL o BingX (eso está en Inversiones) ni descuenta lo que debés: tus <a href="#deudas">compromisos a pagar suman ${money(c.deudas)}</a>.</p>`)}`;
}
function vAportes(v, c) {
  const ms = S.movs.filter(m => m.fecha.startsWith(c.mes) && (m.aporte || m.retiro)).sort((a, b) => b.fecha.localeCompare(a.fecha)), ret = ms.reduce((s, m) => s + (m.retiro || 0), 0);
  v.innerHTML = `<section class="hero inv sm"><div class="hero-top"><span>Aportado en ${mesLargo(c.mes)}</span>${ojo()}</div><div class="hero-amt">${money(c.aporteMes)}</div><div class="hero-var">Retiros ${money(ret)} · neto ${money(c.aporteMes - ret, 'ARS', true)}</div></section>
  ${card(`<h2>Por plataforma</h2><div class="list">${c.invPlat.map(p => { const r = ms.filter(m => cuenta(m.cuenta)?.plataforma === p.id).reduce((s, m) => s + (m.retiro || 0), 0); return `<a class="row" href="#plataforma-${p.id}">${platBadge(p, 'xs')}<span class="rt"><b>${esc(p.nombre)}</b><small>${r ? 'Retiros ' + money(r) : 'Sin retiros'}</small></span><span class="rv"><b>${money(p.aporteMes)}</b><small>aportado</small></span>${IC.flecha}</a>`; }).join('')}</div>`)}
  ${card(`<h2>Movimientos del mes</h2><div class="list">${ms.slice(0, 3).map(movFila).join('') || '<p class="muted">Sin aportes ni retiros este mes.</p>'}</div>${ms.length ? verTodos('operaciones', 'Ver todas las operaciones') : ''}`)}
  ${card(`<h2>Qué es un aporte</h2><p class="small muted" style="margin-bottom:0">Es dinero que pasa de tus cuentas de Finanzas a una plataforma. Aumenta lo invertido, pero no es ganancia: el rendimiento se mide aparte, comparando la valuación con lo que pagaste (<a href="#cartera-rendimiento">ver cálculo</a>). Un retiro es lo inverso y tampoco es un ingreso.</p>`)}`;
}
function vCarteraRend(v, c) {
  const xs = S.posiciones.map(p => ({ p, ap: cArs(p), val: vArs(p) })).map(x => ({ ...x, res: x.val - x.ap })).sort((a, b) => b.res - a.res), cls = c.resInv >= 0 ? 'pos' : 'neg';
  v.innerHTML = `<div class="stats4"><div><small>Capital aportado</small><b>${money(c.costoInv)}</b></div><div><small>Valuación</small><b>${money(c.valPos)}</b></div><div><small>Rendimiento</small><b class="${cls}">${money(c.resInv, 'ARS', true)}</b></div><div><small>Rendimiento %</small><b class="${cls}">${pct(c.resInv / c.costoInv, 1, true)}</b></div></div>
  ${card(`<h2>Cómo se calcula</h2><div class="sum"><span>Valuación actual</span><b>${money(c.valPos)}</b><span>− Capital aportado</span><b>${money(c.costoInv)}</b><span>= Rendimiento</span><b class="big2 ${cls}">${money(c.resInv, 'ARS', true)}</b></div>
    <p class="small muted" style="margin-bottom:0">Rendimiento % = rendimiento ÷ capital aportado. Capital aportado es lo que pagaste por los activos que tenés hoy. Los activos en dólares se pasan a pesos a $ ${nf0.format(S.mep)} (DEMO). No incluye el disponible sin invertir (${money(c.invertido - c.valPos)}) ni cuenta los aportes como ganancia. Es un rendimiento simple: no descuenta inflación ni considera cuándo entró cada peso.</p>`)}
  ${card(`<h2>Por activo</h2><div class="dtw"><table class="tbl num"><thead><tr><th scope="col">Activo</th><th scope="col">Plataforma</th><th scope="col" class="r">Aportado</th><th scope="col" class="r">Valuación</th><th scope="col" class="r">Resultado</th><th scope="col" class="r">%</th></tr></thead><tbody>${xs.map(x => { const k = x.res >= 0 ? 'pos' : 'neg'; return `<tr data-href="activo-${x.p.id}" tabindex="0"><td><b>${esc(x.p.ticker)}</b><small>${esc(x.p.clase)}</small></td><td>${esc(plat(x.p.plat).nombre)}</td><td class="r">${money(x.ap)}</td><td class="r">${money(x.val)}</td><td class="r ${k}">${money(x.res, 'ARS', true)}</td><td class="r ${k}">${pct(x.ap ? x.res / x.ap : 0, 1, true)}</td></tr>`; }).join('')}</tbody>
    <tfoot><tr><td colspan="2">Total</td><td class="r">${money(c.costoInv)}</td><td class="r">${money(c.valPos)}</td><td class="r ${cls}">${money(c.resInv, 'ARS', true)}</td><td class="r ${cls}">${pct(c.resInv / c.costoInv, 1, true)}</td></tr></tfoot></table></div>`)}`;
}
function vCarteraDiv(v, c) {
  const orden = S.posiciones.slice().sort((a, b) => vArs(b) - vArs(a)), tot = c.valPos || 1, pesos = orden.map(p => vArs(p) / tot);
  const hhi = pesos.reduce((s, w) => s + w * w, 0), nivel = hhi > 0.25 ? ['Alta', 'neg'] : hhi > 0.15 ? ['Media', 'warn'] : ['Baja', 'pos'];
  v.innerHTML = `${card(`<div class="dv4"><div><small>Activos</small><b>${orden.length}</b></div><div><small>Plataformas</small><b>${S.plataformas.length}</b></div><div><small>Mayor posición</small><b>${pct(pesos[0], 0)}</b><span>${esc(orden[0].ticker)}</span></div><div><small>3 mayores</small><b>${pct(pesos.slice(0, 3).reduce((s, x) => s + x, 0), 0)}</b></div></div>
    <div class="conc"><span>Concentración de riesgo</span><b class="${nivel[1]}">${nivel[0]}</b></div><span class="bar lg"><i style="width:${Math.min(100, hhi / 0.4 * 100).toFixed(0)}%;background:var(--${nivel[1]})"></i></span>
    <p class="small muted" style="margin-bottom:0">Equivale a tener ${nf2.format(1 / hhi)} posiciones del mismo tamaño.</p>`)}
  ${card(`<h2>Peso de cada activo</h2>${barrasH(orden.map((p, i) => ({ k: p.ticker, v: vArs(p), href: 'activo-' + p.id, c: PAL[i % PAL.length] })), tot)}`)}
  ${card(`<h2>Cómo leerlo</h2><p class="small muted" style="margin-bottom:0">La concentración suma el cuadrado del peso de cada activo (índice de Herfindahl): por debajo de 0,15 es baja, entre 0,15 y 0,25 media y por encima alta. Hoy da ${nf2.format(hhi)}. Diversificar no es sólo tener muchos activos: también importa que no se muevan igual. Por ejemplo, varios CEDEARs de empresas de EE. UU. dependen del mismo mercado.</p>`)}`;
}
function vMetaDet(v, id, c) {
  const m = S.metas.find(x => x.id === id); if (!m) return nf(v);
  if (m.estado === 'realizada') { v.innerHTML = card(`<h2>${esc(m.nombre)}</h2><p class="muted">Realizada el ${fd(m.realizada.fecha)} con ${money(m.realizada.importe, m.realizada.moneda)} desde ${esc(nombreDe(m.realizada.cuenta))}. Ya no se mide su avance.</p>`); return; }
  const a = avanceMeta(m), F = m.fuentes;
  const comparte = metasOrden().filter(o => o.id !== m.id && ((F.liquido && o.fuentes.liquido) || (F.inversiones && o.fuentes.inversiones)));
  const FX = { 'Capital inicial': ['Lo que apartaste a mano para esta meta', ''], 'Disponible del mes': [`Ingresos − egresos de ${mesLargo(c.mes)}`, 'disponible'], 'Inversiones': ['Total invertido en tus plataformas', 'inversiones'] };
  const mr = m.fecha ? mesesHasta(m.fecha) : null;
  v.innerHTML = `${metaCard(m)}
  ${card(`<h2>Cómo se calcula el avance</h2><div class="list">${a.partes.map(x => `<${FX[x.k][1] ? 'a' : 'div'} class="row" ${FX[x.k][1] ? `href="#${FX[x.k][1]}"` : ''}><span class="sq" style="background:${x.c}"></span><span class="rt"><b>${esc(x.k)}</b><small>${esc(FX[x.k][0])}</small></span><span class="rv"><b>${money(x.v, m.moneda)}</b></span>${FX[x.k][1] ? IC.flecha : ''}</${FX[x.k][1] ? 'a' : 'div'}>`).join('') || '<p class="muted">Sin fuentes elegidas.</p>'}</div>
    <div class="sum"><span>Suma de fuentes</span><b>${money(a.acum, m.moneda)}</b><span>÷ Objetivo</span><b>${money(m.objetivo, m.moneda)}</b><span>= Avance</span><b class="big2">${pct(a.pct, 0)}</b></div>
    ${m.moneda === 'USD' ? `<p class="small muted" style="margin-bottom:0">Los pesos se pasan a dólares a $ ${nf0.format(S.mep)} (DEMO).</p>` : ''}`)}
  ${card(`<h2>Ritmo</h2>${a.estado === 'alcanzada' ? '<p class="muted" style="margin:0">Objetivo cubierto. Cuando la uses, marcala como realizada.</p>' : `<dl class="dl"><dt>Falta</dt><dd>${money(a.falta, m.moneda)}</dd>${m.fecha ? `<dt>Fecha objetivo</dt><dd>${fd(m.fecha)}</dd><dt>Meses restantes</dt><dd>${mr > 0 ? mr : 'vencida'}</dd>${mr > 0 ? `<dt>Necesitarías por mes</dt><dd>${money(a.falta / mr, m.moneda)}</dd>` : ''}` : '<dt>Fecha objetivo</dt><dd>sin fecha</dd>'}</dl>${m.fecha ? '<p class="small muted" style="margin-bottom:0">Cálculo lineal, sin rendimientos ni inflación.</p>' : ''}`}`)}
  ${comparte.length ? card(`<h2>Comparte dinero con</h2><div class="list">${comparte.map(o => `<a class="row" href="#meta-${o.id}"><span class="ri v">${IC[o.icono] || IC.meta}</span><span class="rt"><b>${esc(o.nombre)}</b><small>${pct(avanceMeta(o).pct, 0)} de avance</small></span>${IC.flecha}</a>`).join('')}</div><p class="small muted" style="margin-bottom:0">El mismo dinero cuenta en todas estas metas a la vez. Si realizás una, el gasto baja tu disponible y las demás retroceden.</p>`) : ''}`;
}

/* ================= v4 · ronda 1b: Inversiones y evolución de cartera ================= */
const mI = (vArs, signo) => UI.mon === 'USD' ? money(vArs / S.mep, 'USD', signo) : money(vArs, 'ARS', signo);
const kI = (vArs) => UI.oculto ? '••' : UI.mon === 'USD' ? 'US$ ' + (vArs / S.mep / 1e3).toFixed(1).replace('.', ',') + 'k' : mill(vArs);
const monToggle = (cls = '') => `<button class="montg ${cls}" type="button" data-mon aria-label="Ver en ${UI.mon === 'ARS' ? 'dólares' : 'pesos'}">${UI.mon} ${IC.transferir}</button>`;
const finDeMes = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };
const diaMas = (iso, n) => new Date(Date.parse(iso + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
/* Serie diaria DEMO: interpola los valores de fin de mes (historia) con una oscilación determinística que vale cero en cada cierre. Los aportes entran el día 5 de cada mes (o en su fecha real para el mes en curso). */
function serieCartera() {
  const c = calc._ult || calc(), key = S.movs.length + ':' + c.invertido + ':' + c.aportadoTotal;
  if (serieCartera._k === key) return serieCartera._v;
  const an = S.historia.filter(h => h.val).map(h => ({ d: finDeMes(h.mes), val: h.val, apor: h.apor }));
  an.push({ d: S.hoy, val: c.invertido, apor: c.aportadoTotal });
  const out = []; let i = 0;
  for (let k = 0; k < an.length - 1; k++) {
    const A = an[k], B = an[k + 1], n = Math.round((Date.parse(B.d) - Date.parse(A.d)) / 864e5), ult = k === an.length - 2;
    const flujos = ult ? S.movs.filter(m => m.fecha.slice(0, 10) > A.d && (m.aporte || m.retiro)) : [];
    const dFlujo = diaMas(A.d, 5);
    for (let j = k === 0 ? 0 : 1; j <= n; j++, i++) {
      const d = diaMas(A.d, j), f = j / n;
      let apor;
      if (j === n) apor = B.apor;
      else if (ult) { const acum = flujos.filter(m => m.fecha.slice(0, 10) <= d).reduce((s, m) => s + (m.aporte || 0) - (m.retiro || 0), 0); apor = Math.min(A.apor + acum, Math.max(A.apor, B.apor)); }
      else apor = d >= dFlujo ? B.apor : A.apor;
      const rA = A.val / A.apor, rB = B.val / B.apor, ruido = 0.011 * (Math.sin(i * 1.7) + 0.6 * Math.sin(i * 0.43 + 1) + 0.4 * Math.sin(i * 3.1 + 2)) / 2 * Math.sin(Math.PI * f);
      out.push({ d, apor, val: j === n ? B.val : apor * (rA + (rB - rA) * f + ruido) });
    }
  }
  serieCartera._k = key; return (serieCartera._v = out);
}
const PER = { '1S': [7, 'Última semana'], '1M': [30, 'Último mes'], '3M': [91, 'Últimos 3 meses'], '6M': [182, 'Últimos 6 meses'], Todo: [1e9, 'Desde el inicio'] };
/* Rendimiento del período por el método de Dietz modificado: descuenta aportes y retiros y pondera cada uno por el tiempo que estuvo invertido. */
function periodo(ser, dias) {
  const i1 = ser.length - 1, i0 = Math.max(0, i1 - dias), V0 = ser[i0].val, V1 = ser[i1].val, L = i1 - i0 || 1;
  let A = 0, W = 0; for (let k = i0 + 1; k <= i1; k++) { const cf = ser[k].apor - ser[k - 1].apor; if (cf) { A += cf; W += cf * (i1 - k) / L; } }
  const g = V1 - V0 - A; return { i0, i1, V0, V1, A, g, r: g / (V0 + W), vr: V1 / V0 - 1, pts: ser.slice(i0), desde: ser[i0].d };
}
const rend6m = () => periodo(serieCartera(), 182).r;
function areaEvo(el, pts, cls) {
  const col = '#8068C7';
  fig(el, (e, W, H) => {
    const m = { t: 14, r: 12, b: 26, l: W < 420 ? 52 : 66 }, n = pts.length;
    const all = pts.flatMap(p => [p.val, p.apor]); let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.12 || hi * 0.02; lo -= pad; hi += pad;
    const x = (i) => m.l + (W - m.l - m.r) * (n === 1 ? 0.5 : i / (n - 1)), y = (v) => m.t + (H - m.t - m.b) * (1 - (v - lo) / (hi - lo));
    let h = `<defs><linearGradient id="gEvo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".32"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>`;
    for (let k = 0; k <= 3; k++) { const v = lo + (hi - lo) * k / 3; h += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${m.l - 6}" y="${y(v) + 4}" text-anchor="end" class="ax">${esc(kI(v))}</text>`; }
    let ultX = -99; pts.forEach((p, i) => { const lab = n <= 8 ? p.d.slice(8) + '/' + p.d.slice(5, 7) : n <= 31 ? (i % 7 === 0 ? p.d.slice(8) + '/' + p.d.slice(5, 7) : '') : p.d.endsWith('-01') ? MESES[+p.d.slice(5, 7) - 1] : '';
      if (lab && x(i) - ultX > 44) { h += `<text x="${x(i)}" y="${H - 7}" text-anchor="middle" class="ax">${lab}</text>`; ultX = x(i); } });
    const ln = pts.map((p, i) => `${x(i).toFixed(1)},${y(p.val).toFixed(1)}`).join(' ');
    h += `<path d="M${x(0)},${H - m.b} L${ln.replace(/ /g, ' L')} L${x(n - 1)},${H - m.b}Z" fill="url(#gEvo)"/>`;
    h += `<polyline fill="none" stroke="#9AA4B5" stroke-width="1.6" stroke-dasharray="5 4" points="${pts.map((p, i) => `${x(i).toFixed(1)},${y(p.apor).toFixed(1)}`).join(' ')}"/>`;
    h += `<polyline fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" points="${ln}"/><circle cx="${x(n - 1)}" cy="${y(pts[n - 1].val)}" r="5" fill="${col}" stroke="var(--card)" stroke-width="2"/>`;
    h += `<g class="xh" visibility="hidden"><line y1="${m.t}" y2="${H - m.b}" stroke="var(--ink2)" stroke-dasharray="3 3"/><circle r="5" fill="${col}" stroke="var(--card)" stroke-width="2"/></g><rect class="hit" x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent"/>`;
    e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Evolución de la valuación y del capital aportado">${h}</svg><div class="tip" hidden></div>`;
    const svg = $('svg', e), g = $('.xh', e), tip = $('.tip', e);
    const mostrar = (i) => { i = Math.max(0, Math.min(n - 1, i)); const p = pts[i]; e._i = i; g.setAttribute('visibility', 'visible'); $('line', g).setAttribute('x1', x(i)); $('line', g).setAttribute('x2', x(i)); $('circle', g).setAttribute('cx', x(i)); $('circle', g).setAttribute('cy', y(p.val));
      tip.hidden = false; tip.innerHTML = `<b>${fd(p.d)}/${p.d.slice(2, 4)}</b><span>Valuación ${mI(p.val)}</span><span class="muted">Aportado ${mI(p.apor)}</span>`; tip.style.left = Math.min(W - tip.offsetWidth - 4, Math.max(4, x(i) - tip.offsetWidth / 2)) + 'px'; };
    const ocultar = () => { g.setAttribute('visibility', 'hidden'); tip.hidden = true; };
    svg.addEventListener('pointermove', (ev) => { const r = svg.getBoundingClientRect(); mostrar(Math.round((ev.clientX - r.left - m.l) / (W - m.l - m.r) * (n - 1))); });
    svg.addEventListener('pointerleave', ocultar);
    e.tabIndex = 0; e.onkeydown = (ev) => { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); mostrar((e._i ?? n - 1) + (ev.key === 'ArrowLeft' ? -1 : 1)); } if (ev.key === 'Escape') ocultar(); };
    e.onblur = ocultar;
  });
}
function spark(el, vals) {
  fig(el, (e, W, H) => { const lo = Math.min(...vals), hi = Math.max(...vals) || 1, n = vals.length, x = (i) => 2 + (W - 8) * i / (n - 1), y = (v) => 4 + (H - 8) * (1 - (v - lo) / ((hi - lo) || 1));
    const ln = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="M${x(0)},${H} L${ln.replace(/ /g, ' L')} L${x(n - 1)},${H}Z" fill="rgb(255 255 255 / .14)"/><polyline fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" points="${ln}"/><circle cx="${x(n - 1)}" cy="${y(vals[n - 1])}" r="3.5" fill="#fff"/></svg>`; });
}
const tickerHTML = () => `<a class="ticker" href="#oportunidades" aria-label="Mercado, datos DEMO. Ver en Oportunidades"><span class="tk-tag">DEMO</span><span class="tk-vp"><span class="tk-run">${[...S.mercado, ...S.mercado].map((m, i) => `<span class="tk" ${i >= S.mercado.length ? 'aria-hidden="true"' : ''}><b>${esc(m.k)}</b> ${esc(m.v)} <em class="${m.d.startsWith('−') ? 'neg' : 'pos'}">${m.d.startsWith('−') ? '▼' : '▲'} ${esc(m.d)}</em></span>`).join('')}</span></span></a>`;
const ICLASE = { FCI: 'cat_ahorro', CEDEAR: 'inversiones', 'Acción': 'invertir', Bono: 'doc', Stablecoin: 'moneda', Cripto: 'moneda' };
const QCLASE = { FCI: 'Fondos comunes de inversión: reúnen el dinero de muchos inversores y lo administra una sociedad gerente. Pueden ser de liquidez inmediata (money market), de renta fija o mixtos; el riesgo depende de en qué invierten.',
  CEDEAR: 'Certificados que representan acciones o ETF del exterior y cotizan en pesos en Argentina. Siguen el precio en dólares del activo y el tipo de cambio implícito.',
  'Acción': 'Una parte de una empresa. Su precio depende de los resultados de la empresa y del mercado, y puede variar mucho en poco tiempo.',
  Bono: 'Un préstamo a un gobierno o a una empresa que paga intereses y devuelve el capital en fechas fijas. Su precio cambia con las tasas y con el riesgo de quien lo emite.',
  Stablecoin: 'Criptomoneda diseñada para seguir el valor del dólar. Depende de la solidez de quien la emite y de la plataforma donde está guardada.',
  Cripto: 'Activo digital sin un emisor que lo respalde. Su precio es muy volátil: puede subir o bajar fuerte en pocos días.' };

function vInversiones(v, c) {
  const ser = serieCartera(), p1 = periodo(ser, 30), k1 = p1.g >= 0 ? 'pos' : 'neg';
  const cash = c.invPlat.reduce((s, p) => s + p.cash, 0);
  const porClase = {}; S.posiciones.forEach(p => { porClase[p.clase] = (porClase[p.clase] || 0) + vArs(p); });
  const clases = Object.entries(porClase).sort((a, b) => b[1] - a[1]);
  const ops = S.movs.filter(m => ['compra', 'venta'].includes(m.tipo) || m.aporte || m.retiro).sort((a, b) => b.fecha.localeCompare(a.fecha));
  v.innerHTML = `${tickerHTML()}
  <section class="hero inv invh"><div class="hero-top"><span class="ht-l">Tenencia total<button class="ib-h" type="button" data-acc="infoinv" aria-label="Qué incluye la tenencia total">${IC.info}</button>${monToggle('h')}</span>${ojo()}</div>
    <a href="#analisis-cartera" class="hero-main" aria-label="Ver análisis de cartera"><span class="hero-amt">${mI(c.invertido)}</span>${IC.flecha}</a>
    <div class="invh-grid"><a class="invh-var" href="#analisis-cartera?per=1M"><span class="iv-top"><b>${p1.g >= 0 ? '▲' : '▼'} ${pct(Math.abs(p1.r), 2)}</b><small>último mes</small></span><span class="iv-amt">(${mI(p1.g, true)})</span><span class="fig spark" id="fSp"></span><small class="iv-note">rendimiento sin contar aportes</small></a>
      <div class="invh-acc"><button type="button" data-acc="transferencia" data-destino="cash-balanz">${IC.aportar}<span>Aportar</span></button><button type="button" data-acc="transferencia" data-cuenta="cash-balanz" data-destino="banco">${IC.retirar}<span>Retirar</span></button><button type="button" data-acc="inversion">${IC.invertir}<span>Operar</span></button><button type="button" data-acc="masinv">${IC.mas3}<span>Más</span></button></div></div></section>
  <div class="invsheet">
  ${card(`<div class="ch"><h2>Para invertir ahora</h2><a class="link" href="#aportes">Aportes del mes ${IC.flecha}</a></div><b class="pia">${mI(cash)}</b><p class="muted small" style="margin:2px 0 10px">Disponible sin invertir dentro de tus plataformas. Ya cuenta como Inversiones.</p>
    <div class="pinp">${c.invPlat.map(p => `<a href="#plataforma-${p.id}">${platBadge(p, 'xs')}<span>${esc(p.nombre)}</span><b>${p.cc ? money(p.cc.saldo, p.cc.moneda) : '—'}</b></a>`).join('')}</div>`)}
  <section class="expl"><h2>Explorá tu cartera</h2><div class="chips-x">${clases.map(([k, val]) => `<a class="chipx" href="#clase-${encodeURIComponent(k)}"><span class="cxi">${IC[ICLASE[k]] || IC.inversiones}</span><span><b>${esc(k)}</b><small>${pct(val / (c.valPos || 1), 0)}</small></span></a>`).join('')}</div></section>
  <h2 class="gh2">Tus plataformas</h2>
  ${c.invPlat.map(p => card(`<a class="pl" href="#plataforma-${p.id}"><span class="pl-head">${platBadge(p)}<span><b>${esc(p.nombre)}</b><small>${p.ps.length} activos${S.modo === 'propio' ? '' : ' · DEMO'}</small></span><b class="pl-total">${mI(p.total)}</b>${IC.flecha}</span>
    <span class="pl-grid"><span><small>Disponible</small><b>${mI(p.cash)}</b></span><span><small>Aportado</small><b>${mI(p.aportado)}</b></span><span><small>Rendimiento</small><b class="${p.res >= 0 ? 'pos' : 'neg'}">${pct(p.costo ? p.res / p.costo : 0, 1, true)}</b></span><span><small>Aportado en el mes</small><b>${mI(p.aporteMes)}</b></span></span>
    ${distBar(p.ps)}</a>`, 'pc')).join('')}
  ${card(`<h2>Historial de operaciones</h2><div class="list">${ops.slice(0, 3).map(movFila).join('')}</div>${verTodos('operaciones', 'Ver todas las operaciones')}`)}</div>`;
  spark($('#fSp'), p1.pts.map(p => p.val - p.apor - (p1.pts[0].val - p1.pts[0].apor)));
}
function masInv() {
  const it = (href, ic, t, s) => `<a class="row" href="#${href}" data-cerrar><span class="ri v">${IC[ic]}</span><span class="rt"><b>${t}</b><small>${s}</small></span>${IC.flecha}</a>`;
  hoja(cab('Más opciones', 'Inversiones') + `<div class="list">${it('operaciones', 'movimientos', 'Historial de operaciones', 'Compras, ventas, aportes y retiros')}${it('aportes', 'transferir', 'Aportes y retiros', 'Lo que pasó de Finanzas a tus plataformas')}${it('analisis-cartera', 'analisis', 'Análisis de cartera', 'Evolución, rendimiento y composición')}${it('cartera-diversificacion', 'inversiones', 'Diversificación', 'Concentración y peso de cada activo')}${it('oportunidades', 'oportunidades', 'Radar', 'Indicadores, cotizaciones y diagnóstico')}</div>`);
}
function infoInv() {
  const c = calc();
  hoja(cab('Tenencia total', 'Qué incluye') + `<dl class="dl"><dt>Activos valuados</dt><dd>${mI(c.valPos)}</dd><dt>Disponible sin invertir</dt><dd>${mI(c.invertido - c.valPos)}</dd><dt>Tenencia total</dt><dd>${mI(c.invertido)}</dd></dl>
    <p class="muted small">Suma lo que tenés en tus plataformas, invertido o no. Los valores en dólares se convierten a $ ${nf0.format(S.mep || 0)} ${S.modo === 'propio' ? '(dólar de referencia del día)' : '(tipo de cambio DEMO fijo)'}. El botón ${UI.mon} cambia la moneda en que se muestra, no tus activos.</p><div class="actions"><button class="btn primary" type="button" data-cerrar>Entendido</button></div>`);
}
function vClase(v, clase, c) {
  const ps = S.posiciones.filter(p => p.clase === clase); if (!ps.length) return nf(v);
  const val = ps.reduce((s, p) => s + vArs(p), 0), costo = ps.reduce((s, p) => s + cArs(p), 0), res = val - costo;
  v.innerHTML = `<section class="hero inv sm"><div class="hero-top"><span>${esc(clase)} · ${ps.length} ${ps.length === 1 ? 'activo' : 'activos'}</span>${monToggle('h')}</div><div class="hero-amt">${mI(val)}</div><div class="hero-var">${pct(val / (c.valPos || 1), 0)} de tu cartera · rendimiento <b>${mI(res, true)} (${pct(costo ? res / costo : 0, 1, true)})</b></div></section>
  ${card(`<h2>Activos</h2><div class="list">${ps.sort((a, b) => vArs(b) - vArs(a)).map(p => { const r = valorPos(p) - p.costo; return `<a class="row" href="#activo-${p.id}">${badge(plat(p.plat).sigla, COL_PLAT[p.plat], 'xs')}<span class="rt"><b>${esc(p.ticker)}</b><small>${esc(p.nombre)} · ${esc(plat(p.plat).nombre)}</small></span><span class="rv"><b>${money(valorPos(p), p.moneda)}</b><small class="${r >= 0 ? 'pos' : 'neg'}">${pct(p.costo ? r / p.costo : 0, 1, true)}</small></span>${IC.flecha}</a>`; }).join('')}</div>`)}
  ${card(`<h2>Qué es</h2><p class="small muted" style="margin-bottom:0">${esc(QCLASE[clase] || '')}</p>`)}`;
}

function vCartera(v, c) {
  const ps = S.posiciones, tot = c.valPos || 1, per = PER[UI.per] ? UI.per : '6M', pr = periodo(serieCartera(), PER[per][0]), kc = pr.g >= 0 ? 'pos' : 'neg';
  const lab = per === 'Todo' ? 'Desde el ' + fd(pr.desde) + '/' + pr.desde.slice(2, 4) : PER[per][1];
  const porClase = {}; ps.forEach(p => { porClase[p.clase] = (porClase[p.clase] || 0) + vArs(p); });
  const clRows = Object.entries(porClase).sort((a, b) => b[1] - a[1]).map(([k, x], i) => ({ k, v: x, c: PAL[i % PAL.length] }));
  const porMon = {}; ps.forEach(p => { porMon[p.expo] = (porMon[p.expo] || 0) + vArs(p); });
  const monRows = Object.entries(porMon).sort((a, b) => b[1] - a[1]).map(([k, x], i) => ({ k, v: x, c: ['#477DC4', '#8068C7', '#48A8BD', '#C9733A'][i % 4] }));
  const bms = S.benchmarks.map(b => b.tuya ? { ...b, v: rend6m() } : b), bmx = Math.max(...bms.map(b => Math.abs(b.v)), 0.001), r6 = rend6m(), infl = (bms.find(b => b.k === 'Inflación') || {}).v;
  const cls = c.resInv >= 0 ? 'pos' : 'neg';
  v.innerHTML = `${tabsAnalisis('cartera')}
  <section class="card evo-top"><div class="evo-h"><div><b class="evo-pct ${kc}">${pct(pr.r, 2, true)}</b><span class="evo-sub"><span class="evo-chip ${kc}">${pr.g >= 0 ? '▲' : '▼'} ${mI(pr.g, true)}</span><span class="muted">${esc(lab)}</span></span></div>${monToggle()}</div>
    <p class="muted small evo-lbl">Rendimiento de tus inversiones, sin contar el dinero que aportaste.</p>
    <div class="fig evo" id="fEvo"></div>
    <div class="evo-foot"><div class="persel" role="group" aria-label="Período">${Object.keys(PER).map(k => `<button type="button" data-per="${k}" aria-pressed="${k === per}">${k}</button>`).join('')}</div><div class="legend"><span><i class="dot" style="background:#8068C7"></i>Valuación</span><span><i class="dash"></i>Capital aportado</span></div></div></section>
  ${card(`<h2>¿Cómo cambió tu cartera?</h2><div class="chg"><span>${esc(lab)}</span><b class="${pr.V1 >= pr.V0 ? 'pos' : 'neg'}">${pct(pr.vr, 2, true)} (${mI(pr.V1 - pr.V0, true)})</b></div>
    <dl class="dl"><dt>Valor inicial</dt><dd>${mI(pr.V0)}</dd><dt>Valor final</dt><dd>${mI(pr.V1)}</dd></dl>
    <details class="ap"><summary>${IC.info} ¿Qué significa?</summary><p>El valor de tu cartera cambió ${pct(pr.vr, 2, true)}, pero eso incluye los ${mI(pr.A)} que aportaste en el período. El número grande de arriba (${pct(pr.r, 2, true)}) mide sólo lo que ganaron o perdieron tus inversiones: descuenta los aportes y pondera cada uno por el tiempo que estuvo invertido (método de Dietz modificado).</p></details>`)}
  ${card(`<h2>Detalle del cambio</h2>
    <details class="accd"><summary><span><b>Rendimiento</b><small>Cómo rindieron tus inversiones</small></span><b class="${kc}">${mI(pr.g, true)}</b>${IC.mas}</summary><div><p class="small muted">Ganancia o pérdida de valor de tus activos en el período: ${pct(pr.r, 2, true)} sobre el capital promedio invertido.</p><a class="link" href="#cartera-rendimiento">Ver rendimiento por activo ${IC.flecha}</a></div></details>
    <details class="accd"><summary><span><b>Aportes netos</b><small>Lo que pusiste menos lo que retiraste</small></span><b>${mI(pr.A, true)}</b>${IC.mas}</summary><div><p class="small muted">Dinero que pasó de Finanzas a tus plataformas. Aumenta el valor de la cartera, pero no es ganancia.</p><a class="link" href="#aportes">Ver aportes y retiros del mes ${IC.flecha}</a></div></details>
    <div class="sum"><span>Valor inicial</span><b>${mI(pr.V0)}</b><span>+ Aportes netos</span><b>${mI(pr.A, true)}</b><span>+ Rendimiento</span><b class="${kc}">${mI(pr.g, true)}</b><span>= Valor final</span><b class="big2">${mI(pr.V1)}</b></div>`)}
  <p class="foot" style="text-align:left;margin:0">Serie diaria simulada (DEMO) a partir de valores de fin de mes. ${UI.mon === 'USD' ? 'Dólares a $ ' + nf0.format(S.mep) + ' fijo (DEMO).' : ''} Incluye el disponible sin invertir.</p>
  <h3 class="gh">Desde que empezaste</h3>
  <div class="stats4 lnk"><a href="#cartera-rendimiento"><small>Capital aportado</small><b>${money(c.costoInv)}</b></a><a href="#cartera-rendimiento"><small>Valuación</small><b>${money(c.valPos)}</b></a><a href="#cartera-rendimiento"><small>Rendimiento</small><b class="${cls}">${money(c.resInv, 'ARS', true)}</b></a><a href="#cartera-rendimiento"><small>Rendimiento %</small><b class="${cls}">${pct(c.resInv / c.costoInv, 1, true)}</b></a></div>
  <p class="foot" style="text-align:left;margin:0">Sobre activos invertidos; no incluye el disponible sin invertir (${money(c.invertido - c.valPos)}). <a href="#cartera-rendimiento">Cómo se calcula</a></p>
  <div class="grid2">${card(`<h2>Rendimiento por plataforma</h2>${divergente(c.invPlat.map(p => ({ k: p.nombre, r: p.costo ? p.res / p.costo : 0, href: 'plataforma-' + p.id })))}<div class="list" style="margin-top:8px">${c.invPlat.map(p => `<a class="row" href="#plataforma-${p.id}">${platBadge(p, 'xs')}<span class="rt"><b>${esc(p.nombre)}</b></span><span class="rv"><b>${money(p.val)}</b><small class="${p.res >= 0 ? 'pos' : 'neg'}">${money(p.res, 'ARS', true)}</small></span>${IC.flecha}</a>`).join('')}</div>`)}
  ${card(`<div class="ch"><h2>Por moneda</h2><a class="link" href="#cartera-diversificacion">Diversificación ${IC.flecha}</a></div>${barrasH(monRows, tot)}<p class="muted small">Los CEDEARs cotizan en pesos pero siguen al dólar.</p>`)}</div>
  ${card(`<h2>Rendimiento por activo</h2>${divergente(ps.map(p => ({ k: p.ticker, r: p.costo ? (valorPos(p) - p.costo) / p.costo : 0, href: 'activo-' + p.id })).sort((a, b) => b.r - a.r))}`)}
  ${card(`<h2>Por instrumento</h2><div class="g-cat"><div class="fig dn2" id="fCl"></div><div class="catl">${clRows.map(x => `<a href="#clase-${encodeURIComponent(x.k)}"><i class="dot" style="background:${x.c};justify-self:center"></i><span>${esc(x.k)}</span><b>${money(x.v)}</b><em>${pct(x.v / tot, 0)}</em></a>`).join('')}</div></div>`)}
  ${card(`<div class="ch"><h2>Comparación de rendimientos · 6 meses</h2><span class="tag">DEMO</span></div><div class="bm">${bms.map(b => `<div class="${b.tuya ? 'tuya' : ''}"><span>${esc(b.k)}</span><span class="ht"><i style="width:${(Math.abs(b.v) / bmx * 100).toFixed(1)}%"></i></span><b>${pct(b.v, 1, true)}</b></div>`).join('')}</div>
    <p class="muted small">${infl != null && r6 < infl ? 'Tu cartera rindió menos que la inflación en el período: rendimiento real negativo (simulado).' : 'Tu cartera rindió por encima de la inflación en el período (simulado).'} El rendimiento de tu cartera se calcula con la serie de arriba.</p>`)}`;
  areaEvo($('#fEvo'), pr.pts, kc);
  donut($('#fCl'), clRows, ['Activos', String(ps.length)]);
  $$('[data-per]', v).forEach(b => b.addEventListener('click', () => { UI.per = b.dataset.per; render(); }));
}

/* ================= PRIMER INGRESO GUIADO (copia para el video; no forma parte del prototipo publicado) ================= */
const enSetup = () => S.modo === 'propio' && !S.setup.completo;
const PASOS = [['dinero', 'Dinero'], ['tarjetas', 'Tarjetas'], ['inversiones', 'Inversiones'], ['metas', 'Metas'], ['revision', 'Revisión']];
const secEst = (k) => (S.setup.secciones || {})[k] || '';
const progreso = () => PASOS.filter(([k]) => secEst(k)).length / PASOS.length;
const pasoActual = () => (PASOS.find(([k]) => !secEst(k)) || PASOS[4])[0];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const siglaDe = (n) => { const w = n.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9 ]/g, '').split(/\s+/).filter(Boolean); return (w.length > 1 ? w.slice(0, 2).map(x => x[0]).join('') : (w[0] || '?').slice(0, 2)).toUpperCase(); };
const COLT = { banco: '#477DC4', billetera: '#48A8BD', efectivo: '#3E9B7A', usd: '#263B5A', otra: '#A18BD8', custom: '#668CD0' };
const progBar = (p) => `<span class="cfg-bar"><i style="width:${Math.round(p * 100)}%"></i></span>`;

/* ---------- entidades y cuentas a partir de lo que carga el usuario ---------- */
function entidadPara(nombre, tipo, col) {
  let e = S.entidades.find(x => x.nombre.toLowerCase() === nombre.toLowerCase());
  if (!e) { e = { id: 'e' + uid(), nombre, sigla: nombre === 'Efectivo' ? '$' : siglaDe(nombre), tipo, col, cuentas: [] }; S.entidades.push(e); COL_ENT[e.id] = col; }
  return e;
}
function altaCuenta(e, datos) { const c = { id: 'c' + uid(), entidad: e.id, ...datos }; S.cuentas.push(c); e.cuentas.push(c.id); return c; }
const pideTC = (monedas) => monedas.some(m => m === 'USD') && !S.mep;
const tcCampo = () => `<label class="tc"><span>Tipo de cambio de referencia <span class="opc">(pesos por dólar)</span></span><input name="tc" inputmode="decimal" placeholder="Ej.: el dólar MEP de hoy"></label>`;

/* ---------- elección del tipo de cuenta ---------- */
const TIPOS = [['banco', 'Cuenta bancaria', 'Caja de ahorro o cuenta corriente', IC.finanzas], ['mp', 'Mercado Pago', 'Billetera virtual', IC.moneda], ['nx', 'Naranja X', 'Billetera virtual', IC.moneda],
  ['billetera', 'Otra billetera', 'Ualá, Brubank, Personal Pay…', IC.celular || IC.moneda], ['efectivo', 'Efectivo', 'Pesos o dólares en mano', IC.cat_ahorro], ['usdfis', 'Dólares físicos', 'Billetes guardados', IC.cat_ahorro],
  ['usdcta', 'Cuenta en dólares', 'Caja de ahorro en US$', IC.finanzas], ['otra', 'Otra moneda', 'Euros, reales…', IC.moneda], ['custom', 'Personalizado', 'Cualquier otro lugar', IC.plus]];
function fTipoCuenta() {
  const icT = { mp: marca('Mercado Pago', 'MP', 'sm'), nx: marca('Naranja X', 'NX', 'sm'), efectivo: moneda1('ARS', 'sm'), usdfis: moneda1('USD', 'sm'), otra: `<span class="sig logo mon sm"><img src="logos/euro.png" alt="Euros"></span>` };
  hoja(cab('Agregar cuenta', '¿Dónde tenés ese dinero?') + `<div class="tipos">${TIPOS.map(([k, t, s, ic]) => `<button type="button" data-tipo="${k}"><span class="ti">${icT[k] || ic}</span><b>${t}</b><small>${s}</small></button>`).join('')}</div>`,
    (s) => $$('[data-tipo]', s).forEach(b => b.addEventListener('click', () => fCuentaNueva(b.dataset.tipo))));
  $('#sheet').dataset.guia = 'tipos';
}
const filaEf = (i, lugar = '', mon = 'ARS') => `<div class="efrow" data-i="${i}"><label>Dónde<input name="lugar_${i}" value="${esc(lugar)}" placeholder="Ej.: billetera" maxlength="30"></label><label>Moneda<select name="mon_${i}" data-redraw><option ${mon === 'ARS' ? 'selected' : ''}>ARS</option><option ${mon === 'USD' ? 'selected' : ''}>USD</option></select></label><label>Importe<input name="imp_${i}" inputmode="decimal" placeholder="0"></label></div>`;
function fCuentaNueva(tipo) {
  const wallet = { mp: 'Mercado Pago', nx: 'Naranja X', billetera: '' }[tipo], efec = tipo === 'efectivo' || tipo === 'usdfis';
  const grupo = wallet !== undefined ? 'billetera' : tipo;
  const T = { banco: 'Cuenta bancaria', usdcta: 'Cuenta en dólares', otra: 'Otra moneda', custom: 'Cuenta personalizada', efectivo: 'Efectivo', usdfis: 'Dólares físicos' }[tipo] || wallet || 'Billetera virtual';
  let campos;
  if (tipo === 'banco' || tipo === 'usdcta') campos = `<label>Entidad<input name="entidad" placeholder="Ej.: Banco Nación" maxlength="40" required></label>
    <div class="two"><label>Tipo de cuenta<select name="tc_tipo"><option>Caja de ahorro</option><option>Cuenta corriente</option><option>Cuenta sueldo</option></select></label><label>Moneda<select name="moneda" data-redraw>${tipo === 'usdcta' ? '<option>USD</option>' : '<option>ARS</option><option>USD</option>'}</select></label></div>
    <label class="big">Saldo disponible hoy<input name="saldo" inputmode="decimal" placeholder="0" required></label>${pideTC(['USD']) ? tcCampo() : ''}
    <label>Comentario <span class="opc">(opcional)</span><input name="nota" maxlength="80" placeholder="Ej.: cuenta donde cobro el sueldo"></label>`;
  else if (efec) campos = `<p class="muted small" style="margin:0">Cargá por separado cada lugar o moneda: así sabés cuánto hay en cada uno.</p><div class="efrows">${tipo === 'usdfis' ? filaEf(0, 'Dólares en casa', 'USD') : filaEf(0, 'Billetera')}</div>
    <button type="button" class="btn sm addrow">${IC.plus} Agregar otro importe</button><div class="tcw"></div>`;
  else if (tipo === 'otra') campos = `<label>Nombre<input name="nombre" placeholder="Ej.: Euros de viaje" maxlength="40" required></label><div class="two"><label>Moneda<select name="moneda"><option>EUR</option><option>BRL</option><option>UYU</option><option>CLP</option></select></label><label>Pesos por unidad<input name="tcx" inputmode="decimal" placeholder="0" required></label></div><label class="big">Saldo<input name="saldo" inputmode="decimal" placeholder="0" required></label>`;
  else campos = `<label>Nombre<input name="nombre" value="${esc(wallet || '')}" placeholder="${tipo === 'custom' ? 'Ej.: Fondo del club' : 'Ej.: Ualá'}" maxlength="40" required></label>
    <div class="two"><label>Tipo<input name="tipo" value="${tipo === 'custom' ? '' : 'Billetera virtual'}" maxlength="30" placeholder="Ej.: ahorro"></label><label>Moneda<select name="moneda" data-redraw><option>ARS</option><option>USD</option></select></label></div>
    <label class="big">Saldo disponible hoy<input name="saldo" inputmode="decimal" placeholder="0" required></label><label>Comentario <span class="opc">(opcional)</span><input name="nota" maxlength="80"></label>`;
  const filas = (x) => Object.keys(x).filter(k => k.startsWith('imp_')).map(k => k.slice(4)).map(i => ({ lugar: (x['lugar_' + i] || '').trim(), mon: x['mon_' + i], imp: num(x['imp_' + i]) })).filter(r => r.imp > 0);
  const monedas = (x) => efec ? filas(x).map(r => r.mon) : [x.moneda || 'ARS'];
  const tcOk = (x) => !pideTC(monedas(x)) || num(x.tc) > 0;
  const enArs = (x) => { const tc = S.mep || num(x.tc) || 0; return efec ? filas(x).reduce((s, r) => s + (r.mon === 'USD' ? r.imp * tc : r.imp), 0) : tipo === 'otra' ? num(x.saldo) * num(x.tcx) : (x.moneda === 'USD' ? num(x.saldo) * tc : num(x.saldo)); };
  form({ titulo: T, sub: 'Saldo real que tenés hoy', guia: grupo, fin: finAlta,
    campos,
    validar: (x) => { const e = []; if ((tipo === 'banco' || tipo === 'usdcta') && !x.entidad.trim()) e.push({ t: 'Escribí la entidad.' }); if ('nombre' in x && !x.nombre.trim()) e.push({ t: 'Poné un nombre.' });
      if (efec ? !filas(x).length : !(num(x.saldo) >= 0) || x.saldo === '') e.push({ t: 'Ingresá el saldo que tenés hoy (puede ser 0).' }); if (!tcOk(x)) e.push({ t: 'Indicá a qué tipo de cambio querés valuar tus dólares.' }); if (tipo === 'otra' && !(num(x.tcx) > 0)) e.push({ t: 'Indicá cuántos pesos vale cada unidad.' }); return e; },
    efecto: (x) => `tu patrimonio suma <b>${money(enArs(x))}</b>${pideTC(monedas(x)) && num(x.tc) > 0 ? ` · los dólares se valúan a $ ${nf0.format(num(x.tc))}` : ''}`,
    aplicar: (x) => {
      if (num(x.tc) > 0 && !S.mep) S.mep = num(x.tc);
      const ids = [];
      if (tipo === 'banco' || tipo === 'usdcta') { const e = entidadPara(x.entidad.trim(), 'Cuenta bancaria', COLT.banco); ids.push(altaCuenta(e, { nombre: `${x.tc_tipo} en ${x.moneda === 'USD' ? 'dólares' : 'pesos'}`, detalle: e.nombre + (x.nota ? ' · ' + x.nota.trim() : ''), moneda: x.moneda, saldo: num(x.saldo), nota: x.nota || '' }).id); }
      else if (efec) { const e = entidadPara('Efectivo', 'Efectivo', COLT.efectivo); filas(x).forEach(r => ids.push(altaCuenta(e, { nombre: r.lugar || (r.mon === 'USD' ? 'Dólares' : 'Pesos'), detalle: r.mon === 'USD' ? 'Billetes en dólares' : 'Efectivo en pesos', moneda: r.mon, saldo: r.imp }).id)); }
      else if (tipo === 'otra') { S.tc = S.tc || {}; S.tc[x.moneda] = num(x.tcx); const e = entidadPara(x.nombre.trim(), 'Otra moneda', COLT.otra); ids.push(altaCuenta(e, { nombre: x.nombre.trim(), detalle: x.moneda + ' · $ ' + nf0.format(num(x.tcx)) + ' por unidad', moneda: x.moneda, saldo: num(x.saldo) }).id); }
      else { const e = entidadPara(x.nombre.trim(), x.tipo.trim() || 'Billetera virtual', tipo === 'custom' ? COLT.custom : COLT.billetera); ids.push(altaCuenta(e, { nombre: x.nombre.trim(), detalle: (x.tipo.trim() || 'Billetera virtual') + (x.nota ? ' · ' + x.nota.trim() : ''), moneda: x.moneda, saldo: num(x.saldo) }).id); }
      return { ids, titulo: 'Cuenta agregada', toast: ids.length > 1 ? ids.length + ' importes agregados' : 'Cuenta agregada' }; } });
  const f = $('#sheet form');
  if (efec) {
    const add = $('.addrow', f); let n = 1;
    add.addEventListener('click', () => { $('.efrows', f).insertAdjacentHTML('beforeend', filaEf(n, tipo === 'usdfis' ? '' : 'Dólares en casa', tipo === 'usdfis' ? 'USD' : 'USD')); n++; f._redraw(Object.fromEntries(new FormData(f))); $('#sheet')._upd(); $(`[name=imp_${n - 1}]`, f).focus(); });
  }
  f._redraw = (x) => { const w = $('.tcw', f); if (w) { const need = pideTC(monedas(x).concat(efec ? Object.keys(x).filter(k => k.startsWith('mon_')).map(k => x[k]) : [])); if (need && !$('[name=tc]', w)) w.innerHTML = tcCampo(); if (!need) w.innerHTML = ''; } };
}
function finAlta(r) { UI.selOpen = false; UI.selMas = false; UI.selQ = ''; UI.nuevos = new Set(r.ids || []); toast(r.toast || r.titulo); render(); }

/* ---------- tarjetas ---------- */
function fCredito() {
  form({ titulo: 'Tarjeta de crédito', sub: 'Los datos de tu último resumen', guia: 'credito', fin: finAlta,
    campos: `<div class="two"><label>Entidad emisora<input name="emisor" placeholder="Ej.: Banco Nación" maxlength="30" required></label><label>Nombre de la tarjeta<input name="nombre" placeholder="Ej.: Visa" maxlength="30" required></label></div>
      <div class="two"><label>Red<select name="red"><option>Visa</option><option>Mastercard</option><option>American Express</option><option>Cabal</option><option>Otra</option></select></label><label>Límite <span class="opc">(opcional)</span><input name="limite" inputmode="decimal" placeholder="0"></label></div>
      <div class="two"><label>Próximo cierre<input type="date" name="cierre" required></label><label>Próximo vencimiento<input type="date" name="vence" required></label></div>
      <div class="two"><label class="big">Consumos pendientes en pesos <span class="opc">(período actual)</span><input name="abierto" inputmode="decimal" placeholder="$ 0"></label><label class="big">En dólares <span class="opc">(ej.: Netflix)</span><input name="abiertoUsd" inputmode="decimal" placeholder="US$ 0"></label></div>
      <label>Cuenta para pagarla<select name="ctapago"><option value="">La elijo al pagar</option>${finCuentas().filter(z => z.moneda === 'ARS').map(z => `<option value="${z.id}">${esc(nomCta(z.id))}</option>`).join('')}</select></label>
      <label class="ck"><input type="checkbox" name="conres" data-redraw><span><b>Tengo un resumen cerrado sin pagar</b><small>Cargá su total y su pago mínimo</small></span></label>
      <div class="two res" hidden><label>Total del resumen en pesos<input name="rtotal" inputmode="decimal" placeholder="$ 0"></label><label>Total en dólares<input name="rtotalUsd" inputmode="decimal" placeholder="US$ 0"></label></div><div class="two res" hidden><label>Pago mínimo <span class="opc">(en pesos)</span><input name="rmin" inputmode="decimal" placeholder="$ 0"></label></div>`,
    validar: (x) => { const e = []; if (!x.emisor.trim() || !x.nombre.trim()) e.push({ t: 'Completá la entidad y el nombre.' }); if (!x.cierre || !x.vence) e.push({ t: 'Cargá las fechas de cierre y vencimiento.' }); else if (x.vence <= x.cierre) e.push({ t: 'El vencimiento tiene que ser posterior al cierre.' }); return e; },
    efecto: (x) => { const d = (num(x.abierto) || 0) + (x.conres ? num(x.rtotal) || 0 : 0), du = (num(x.abiertoUsd) || 0) + (x.conres ? num(x.rtotalUsd) || 0 : 0); return d || du ? `deuda registrada <b>${d ? money(d) : ''}${d && du ? ' + ' : ''}${du ? money(du, 'USD') : ''}</b> · tu patrimonio baja en ese importe` : 'sin deuda por ahora'; },
    aplicar: (x) => { const t = { id: 't' + uid(), nombre: x.nombre.trim(), emisor: x.emisor.trim(), red: x.red, limite: num(x.limite) || null, cierre: x.cierre, vence: x.vence, abierto: num(x.abierto) || 0, abiertoUsd: num(x.abiertoUsd) || 0,
      ctaPago: x.ctapago || null, resumen: x.conres && (num(x.rtotal) > 0 || num(x.rtotalUsd) > 0) ? { periodo: 'Resumen vigente', cierre: '', vence: x.vence, total: num(x.rtotal) || 0, totalUsd: num(x.rtotalUsd) || 0, minimo: num(x.rmin) || 0, pagado: 0, pagadoUsd: 0, origen: 'Carga inicial' } : null };
      S.tarjetas.push(t); return { ids: [t.id], titulo: 'Tarjeta agregada' }; } });
  const f = $('#sheet form'); f._redraw = (x) => { $$('.res', f).forEach(z => { z.hidden = !x.conres; }); };
}
function fDebito() {
  const cs = finCuentas().filter(c => $('#sheet') && c.entidad && (S.entidades.find(e => e.id === c.entidad) || {}).tipo === 'Cuenta bancaria');
  form({ titulo: 'Tarjeta de débito', sub: 'Asociada a una cuenta bancaria', guia: 'debito', fin: finAlta,
    campos: `<label>Entidad emisora<input name="emisor" placeholder="Ej.: Banco Nación" maxlength="30" required></label>
      <label>Cuenta asociada<select name="cuenta">${cs.map(c => `<option value="${c.id}">${esc(nombreDe(c.id))} · ${c.moneda}</option>`).join('')}<option value="">Ninguna cargada</option></select></label>
      <label>Identificación<input name="ident" placeholder="Ej.: terminada en 4821" maxlength="30"></label>`,
    validar: (x) => x.emisor.trim() ? [] : [{ t: 'Escribí la entidad emisora.' }],
    efecto: () => 'no cambia tu patrimonio: los gastos con débito salen directo de la cuenta',
    aplicar: (x) => { const c = cuenta(x.cuenta); const d = { id: 'd' + uid(), emisor: x.emisor.trim(), cuenta: x.cuenta, moneda: c ? c.moneda : 'ARS', ident: x.ident.trim() }; (S.debito = S.debito || []).push(d); return { ids: [d.id], titulo: 'Tarjeta de débito agregada' }; } });
}

/* ---------- inversiones ---------- */
const PLATS = [['balanz', 'Balanz', 'ARS'], ['iol', 'IOL', 'ARS'], ['bingx', 'BingX', 'USD'], ['otra', 'Otra plataforma', 'ARS']];
const CLASES = ['CEDEAR', 'Acción', 'Bono', 'ON', 'FCI', 'Cripto', 'Stablecoin', 'Otro'];
const filaAct = (i) => `<div class="actrow" data-i="${i}"><label>Activo<input name="tk_${i}" placeholder="Ej.: SPY" maxlength="16"></label><label>Tipo<select name="cl_${i}">${CLASES.map(c => `<option>${c}</option>`).join('')}</select></label><label>Unidades <span class="opc">(opc.)</span><input name="un_${i}" inputmode="decimal" placeholder="0"></label><label>Capital invertido<input name="ci_${i}" inputmode="decimal" placeholder="0"></label><label>Valuación hoy <span class="opc">(opc.)</span><input name="va_${i}" inputmode="decimal" placeholder="—"></label></div>`;
function fPlataforma(pid) {
  const P0 = PLATS.find(p => p[0] === pid) || PLATS[3];
  form({ titulo: P0[0] === 'otra' ? 'Otra plataforma' : P0[1], sub: 'Cargá lo que tenés hoy en la plataforma', guia: 'plataforma', fin: finAlta,
    campos: `<div class="two"><label>Nombre<input name="nombre" value="${P0[0] === 'otra' ? '' : P0[1]}" maxlength="30" required></label><label>Moneda de referencia<select name="moneda" data-redraw><option ${P0[2] === 'ARS' ? 'selected' : ''}>ARS</option><option ${P0[2] === 'USD' ? 'selected' : ''}>USD</option></select></label></div>
      <label class="big">Saldo disponible <span class="opc">(sin invertir)</span><input name="cash" inputmode="decimal" placeholder="0"></label>
      <fieldset class="acts"><legend>Posiciones que ya tenés</legend><div class="actrows">${filaAct(0)}</div><button type="button" class="btn sm addact">${IC.plus} Agregar otro activo</button></fieldset><div class="tcw"></div>`,
    validar: (x) => { const e = []; if (!x.nombre.trim()) e.push({ t: 'Poné el nombre de la plataforma.' }); if (pideTC([x.moneda]) && !(num(x.tc) > 0)) e.push({ t: 'Indicá el tipo de cambio para valuar en pesos.' }); return e; },
    efecto: (x) => { const r = acts(x), m = x.moneda, ci = r.reduce((s, a) => s + a.ci, 0), va = r.reduce((s, a) => s + (a.va > 0 ? a.va : a.ci), 0), cash = num(x.cash) || 0;
      return `disponible <b>${money(cash, m)}</b> · capital invertido <b>${money(ci, m)}</b> · valuación <b>${money(va, m)}</b>${r.some(a => !(a.va > 0)) && r.length ? ' (sin valuación: se toma el capital y no se calcula rendimiento)' : ''}`; },
    aplicar: (x) => { if (num(x.tc) > 0 && !S.mep) S.mep = num(x.tc);
      const id = 'pl' + uid(), m = x.moneda; S.plataformas.push({ id, nombre: x.nombre.trim(), sigla: siglaDe(x.nombre.trim()), moneda: m }); COL_PLAT[id] = '#8068C7';
      S.cuentas.push({ id: 'cash-' + id, nombre: 'Disponible en ' + x.nombre.trim(), plataforma: id, moneda: m, saldo: num(x.cash) || 0 });
      acts(x).forEach(a => { const cant = a.un > 0 ? a.un : 1, val = a.va > 0 ? a.va : a.ci; S.posiciones.push({ id: 'ps' + uid(), plat: id, ticker: a.tk.toUpperCase(), nombre: a.tk.toUpperCase(), clase: a.cl, expo: a.cl === 'CEDEAR' ? 'Dólar vía CEDEAR' : m === 'USD' ? 'Dólar' : 'Pesos', moneda: m, cant, precio: val / cant, costo: a.ci, sinVal: !(a.va > 0), sinUnidades: !(a.un > 0) }); });
      return { ids: [id], titulo: 'Plataforma agregada' }; } });
  const f = $('#sheet form'); let n = 1;
  $('.addact', f).addEventListener('click', () => { $('.actrows', f).insertAdjacentHTML('beforeend', filaAct(n++)); $('#sheet')._upd(); });
  f._redraw = (x) => { const w = $('.tcw', f); const need = pideTC([x.moneda]); if (need && !$('[name=tc]', w)) w.innerHTML = tcCampo(); if (!need) w.innerHTML = ''; };
  f._redraw({ moneda: P0[2] });
}
const acts = (x) => Object.keys(x).filter(k => k.startsWith('tk_')).map(k => k.slice(3)).map(i => ({ tk: (x['tk_' + i] || '').trim(), cl: x['cl_' + i], un: num(x['un_' + i]), ci: num(x['ci_' + i]) || 0, va: num(x['va_' + i]) })).filter(a => a.tk);

/* ---------- centro de configuración ---------- */
function vConfigurar(v, c) {
  const k = UI.cfg || pasoActual(), P = progreso(), nuevos = UI.nuevos || new Set(); UI.nuevos = null;
  const cs = finCuentas(), cls = (id) => nuevos.has(id) ? 'nuevo' : '';
  const stepper = PASOS.map(([id, t], i) => `<button type="button" data-cfgpaso="${id}" class="st ${secEst(id) || ''} ${id === k ? 'act' : ''}"><i>${secEst(id) === 'hecho' ? IC.ok : i + 1}</i><span>${t}</span></button>`).join('');
  const filaCta = (x) => { const e = S.entidades.find(z => z.id === x.entidad) || {}; return `<div class="row ${cls(x.id)}">${entBadge(e, 'sm', x.moneda)}<span class="rt"><b>${esc(e.nombre === x.nombre ? x.nombre : (e.nombre === 'Efectivo' ? x.nombre : e.nombre + ' · ' + x.nombre))}</b><small>${esc(x.detalle || '')}</small></span><span class="rv"><b>${money(x.saldo, x.moneda)}</b>${x.moneda !== 'ARS' ? `<small>≈ ${money(toArs(x.saldo, x.moneda))}</small>` : ''}</span></div>`; };
  const vacio = (t) => `<p class="cfg-vacio">${t}</p>`;
  const pie = (omit) => `<div class="cfg-pie"><button type="button" class="link" id="cfgOmit">${omit}</button><button type="button" class="btn primary" id="cfgSig">Continuar ${IC.flecha}</button></div>`;
  let panel = '';
  if (k === 'dinero') panel = `<h2>¿Dónde tenés tu dinero hoy?</h2><p class="sub">Bancos, billeteras virtuales, efectivo o dólares. Cargá el saldo real de cada uno: la app no lo conoce hasta que se lo contás.</p>
    <div class="list cfg-lista">${cs.map(filaCta).join('') || vacio('Todavía no agregaste ninguna cuenta.')}</div><button type="button" class="btn addbig" id="cfgAddCuenta">${IC.plus} Agregar cuenta</button>${pie('Lo cargo después')}`;
  if (k === 'tarjetas') panel = `<h2>¿Usás tarjetas?</h2><p class="sub">Cargá sólo las que tenés. Si no usás, seguí sin cargar nada.</p>
    <div class="cfg-why">${IC.info}<span><b>¿Por qué pedimos las fechas?</b> Con el <b>cierre</b> sabemos qué consumos entran en cada resumen; con el <b>vencimiento</b> te avisamos antes de que tengas que pagar.</span></div>
    <div class="list cfg-lista">${S.tarjetas.map(t => { const r = resumenTarjeta(t); return `<div class="row ${cls(t.id)}">${badge(SIG_RED[t.red] || 'TC', COL_RED[t.red] || '#668CD0', 'sm')}<span class="rt"><b>${esc(t.nombre)} · ${esc(t.emisor)}</b><small>Crédito · cierra ${fd(t.cierre)} · vence ${fd(t.vence)}${t.limite ? ' · límite ' + money(t.limite) : ''}${t.resumen ? ' · mínimo ' + money(t.resumen.minimo) : ''}${t.ctaPago ? ' · se paga desde ' + esc(nomCta(t.ctaPago)) : ''}</small></span><span class="rv"><b>${money(r.deuda)}</b><small>deuda</small></span></div>`; }).join('')}
      ${(S.debito || []).map(d => `<div class="row ${cls(d.id)}">${badge('DB', '#3E9B7A', 'sm')}<span class="rt"><b>Débito · ${esc(d.emisor)}</b><small>${d.cuenta ? esc(nombreDe(d.cuenta)) : 'Sin cuenta asociada'} ${d.ident ? '· ' + esc(d.ident) : ''}</small></span></div>`).join('') || (S.tarjetas.length ? '' : vacio('Sin tarjetas cargadas.'))}</div>
    <div class="two"><button type="button" class="btn addbig" id="cfgAddCred">${IC.tarjeta} Tarjeta de crédito</button><button type="button" class="btn addbig" id="cfgAddDeb">${IC.tarjeta} Tarjeta de débito</button></div>${pie('No uso tarjetas')}`;
  if (k === 'inversiones') panel = S.setup.usaInv == null ? `<div class="cfg-q"><h2>¿Utilizás plataformas de inversión?</h2><p class="sub">Brokers, billeteras de inversión o exchanges. Si no usás, podés seguir y cargarlas más adelante.</p><div class="two"><button type="button" class="btn primary" id="cfgInvSi">Sí, uso</button><button type="button" class="btn" id="cfgInvNo">No, por ahora no</button></div></div>`
    : `<h2>Tus plataformas de inversión</h2><p class="sub">Registrá dónde invertís. Cada una indica cómo se puede incorporar.</p>
    ${!S.plataformas.length || UI.selOpen ? selectorHTML() : ''}
    <div class="list cfg-lista">${c.invPlat.map(p => { const usd = (p.moneda === 'USD' || p.tipoCat === 'bingx') && S.mep, r = p.res;
      return `<div class="cfgp ${cls(p.id)}"><div class="cfgp-h">${platBadge(p, 'sm')}<span class="cfgp-n"><b>${esc(p.nombre)}</b><small>${p.vinc ? `<i class="nv nv-v">Vinculada ${esc(p.vinc.hora || '')}</i>` : 'Carga manual'}</small></span><span class="cfgp-v"><b>${usd ? money(p.total / S.mep, 'USD') : money(p.total)}</b>${usd ? `<small>≈ ${money(p.total)}</small>` : ''}${p.ps.length ? `<small class="${r >= 0 ? 'st-ok' : 'st-neg'}">${money(r, 'ARS', true)}</small>` : ''}</span></div>
        <div class="cfgp-f"><small>${p.ps.length} ${p.ps.length === 1 ? 'activo' : 'activos'} · invertido ${money(p.costo)}${Math.abs(p.cash) > 0.5 ? ' · disponible ' + money(p.cash) : ''}</small>${!p.vinc ? `<button type="button" class="btn xs cmp" data-compra="${p.id}">${IC.plus} Compra</button>` : ''}</div></div>`; }).join('') || ''}</div>${S.plataformas.length && !UI.selOpen ? `<button type="button" class="btn addbig" id="cfgAddPlat">${IC.plus} Agregar plataforma</button>` : ''}${pie('Más adelante')}`;
  if (k === 'metas') panel = `<h2>¿Querés crear un objetivo?</h2><p class="sub">Es opcional: lo podés hacer ahora o cuando quieras.</p>
    <div class="cfg-why">${IC.meta}<span>El dinero de una meta puede salir del <b>excedente líquido</b> de cada mes, de tus <b>inversiones</b> o de una <b>combinación</b>, según lo que elijas.</span></div>
    <div class="chipsx">${[['Comprar un automóvil', 'USD'], ['Comprar una notebook', 'ARS'], ['Ahorrar para una vivienda', 'USD'], ['Crear una reserva', 'ARS']].map(([t, m]) => `<button type="button" data-metaej="${esc(t)}" data-mmon="${m}" class="chipm">${t}</button>`).join('')}</div>
    <div class="list cfg-lista">${S.metas.map(m => `<div class="row ${cls(m.id)}"><span class="ri v">${IC.meta}</span><span class="rt"><b>${esc(m.nombre)}</b><small>${money(m.objetivo, m.moneda)} · ${[m.fuentes.liquido && 'excedente', m.fuentes.inversiones && 'inversiones', m.fuentes.inicial && 'capital inicial'].filter(Boolean).join(' + ')}</small></span><span class="rv"><b>${pct(avanceMeta(m).pct, 0)}</b><small>avance</small></span></div>`).join('') || ''}</div>
    <button type="button" class="btn addbig" id="cfgAddMeta">${IC.plus} Crear otra meta</button>${pie('Más adelante')}`;
  if (k === 'revision') { const sec = (id, t, cuerpo) => `<div class="rev"><div class="rev-h"><b>${t}</b><button type="button" class="link" data-cfgpaso="${id}">Editar</button></div>${cuerpo}</div>`;
    const li = (a, b) => `<div class="rl"><span>${a}</span><b>${b}</b></div>`, nada = '<p class="muted small">No cargaste nada. Lo podés completar más adelante.</p>';
    panel = `<h2>Revisá tu configuración</h2><p class="sub">Así va a quedar Neto. Podés corregir cualquier dato antes de confirmar.</p>
    ${sec('dinero', 'Dinero', cs.map(x => li(esc(nombreDe(x.id)) + (x.moneda !== 'ARS' ? ' (' + x.moneda + ')' : ''), money(x.saldo, x.moneda))).join('') || nada)}
    ${sec('tarjetas', 'Tarjetas', S.tarjetas.map(t => li(esc(t.nombre + ' · ' + t.emisor), '−' + money(resumenTarjeta(t).deuda))).join('') + (S.debito || []).map(d => li('Débito · ' + esc(d.emisor), '—')).join('') || nada)}
    ${sec('inversiones', 'Inversiones', c.invPlat.map(p => li(esc(p.nombre) + ` <small>${p.ps.map(x => esc(x.ticker)).join(', ')}</small>`, money(p.total))).join('') || nada)}
    ${sec('metas', 'Metas', S.metas.map(m => li(esc(m.nombre), money(m.objetivo, m.moneda))).join('') || nada)}
    ${S.mep ? `<p class="muted small">Dólares valuados a $ ${nf0.format(S.mep)} por US$ (el valor que cargaste). Lo podés cambiar en Ajustes.</p>` : ''}
    <button type="button" class="btn primary big" id="cfgFin">Confirmar y empezar</button>`; }
  v.innerHTML = `<section class="card cfg-prog"><div class="ch"><h2>Configuración inicial</h2><b class="cfg-pct">${Math.round(P * 100)}%</b></div>${progBar(P)}<div class="stepper">${stepper}</div></section>
  <section class="card cfg-pat"><div><small>Tu patrimonio en construcción</small><b id="cfgPat">${money(c.neto)}</b><span class="muted small">Se calcula sólo con lo que cargás</span></div>
    <div class="cfg-mini"><span><small>Líquido</small><b>${money(c.liquido)}</b></span><span><small>Invertido</small><b>${money(c.invertido)}</b></span><span><small>Deudas</small><b>${c.deudas ? '−' : ''}${money(c.deudas)}</b></span></div></section>
  <section class="card cfg-panel" data-k="${k}">${panel}</section>${S.setup.guia.activa ? '' : `<button type="button" class="btn guia-in" id="guiaOn">${IC.info} Reanudar guía</button>`}`;
  // cifra animada
  const prev = UI.patPrev; if (prev != null && prev !== c.neto && !UI.oculto) { const el = $('#cfgPat'), t0 = performance.now(); el.classList.add('flash'); const step = (t) => { const f = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - f, 3); el.textContent = money(prev + (c.neto - prev) * e); if (f < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  UI.patPrev = c.neto;
  const ir = (id) => { UI.cfg = id; render(); scrollTo(0, 0); };
  $$('[data-cfgpaso]', v).forEach(b => b.addEventListener('click', () => ir(b.dataset.cfgpaso)));
  $('#cfgAddCuenta', v)?.addEventListener('click', fTipoCuenta);
  $('#cfgAddCred', v)?.addEventListener('click', fCredito); $('#cfgAddDeb', v)?.addEventListener('click', fDebito);
  $('#cfgInvSi', v)?.addEventListener('click', () => { S.setup.usaInv = true; guardar(); render(); });
  $('#cfgInvNo', v)?.addEventListener('click', () => { S.setup.usaInv = false; S.setup.secciones.inversiones = 'omitido'; guardar(); ir(pasoActual()); });
  bindSelector(v, render); $('#cfgAddPlat', v)?.addEventListener('click', () => { UI.selOpen = true; UI.selMas = false; render(); });
  $$('[data-compra]', v).forEach(b => b.addEventListener('click', () => fInversion({ plat: b.dataset.compra, nuevo: '', op: 'compra', setup: true })));
  $$('[data-metaej]', v).forEach(b => b.addEventListener('click', () => fMeta({ nombre: b.dataset.metaej, moneda: b.dataset.mmon, fin: finAlta, guia: 'meta' })));
  $('#cfgAddMeta', v)?.addEventListener('click', () => fMeta({ fin: finAlta, guia: 'meta' }));
  const vacioSec = { dinero: !cs.length, tarjetas: !S.tarjetas.length && !(S.debito || []).length, inversiones: !S.plataformas.length, metas: !S.metas.length }[k];
  $('#cfgSig', v)?.addEventListener('click', () => { S.setup.secciones[k] = vacioSec ? 'omitido' : 'hecho'; guardar(); ir(pasoActual()); });
  $('#cfgOmit', v)?.addEventListener('click', () => { S.setup.secciones[k] = vacioSec ? 'omitido' : 'hecho'; guardar(); ir(pasoActual()); });
  $('#cfgFin', v)?.addEventListener('click', () => { S.setup.secciones.revision = 'hecho'; S.setup.completo = true; guardar(); UI.cfg = null; toast('¡Listo! Neto ya está configurado'); location.hash = 'inicio'; });
  $('#guiaOn', v)?.addEventListener('click', () => { S.setup.guia.activa = true; guardar(); render(); });
}

/* ---------- Inicio: bienvenida y primer patrimonio real ---------- */
function vBienvenida(v) {
  const P = progreso(), n = nombreUsr();
  v.innerHTML = `<section class="wel"><span class="wel-logo"></span><h2>¡Te damos la bienvenida${n ? ', ' + esc(n) : ''}!</h2><p class="wel-lead">Vamos a configurar Neto.</p>
    <p>Antes de comenzar, necesitamos conocer cómo administrás tu dinero y qué plataformas utilizás. No hay datos de ejemplo: todo lo que veas lo vas a cargar vos.</p>
    <div class="wel-prog"><span>${P ? 'Configuración ' + Math.round(P * 100) + '% completa' : 'Configuración sin empezar'}</span>${progBar(P)}</div>
    <ol class="wel-list">${PASOS.map(([id, t], i) => `<li class="${secEst(id)}"><i>${secEst(id) === 'hecho' ? IC.ok : i + 1}</i><span><b>${t}</b><small>${{ dinero: 'Cuentas, billeteras y efectivo', tarjetas: 'Crédito y débito · opcional', inversiones: 'Plataformas y posiciones · opcional', metas: 'Objetivos · opcional', revision: 'Confirmás y empezás' }[id]}</small></span></li>`).join('')}</ol>
    <button type="button" class="btn primary big" id="wEmpezar">${P ? 'Continuar configuración' : 'Empezar configuración'} ${IC.flecha}</button></section>`;
  $('#wEmpezar').addEventListener('click', () => { location.hash = 'configurar'; });
}
function vInicioPropio(v, c) {
  const omit = PASOS.filter(([id]) => secEst(id) === 'omitido');
  v.innerHTML = `<div class="hello"><small>${esc(conNombre(saludo()))}</small><b>¿Qué necesitás hacer hoy?</b></div>
  <section class="hero"><div class="hero-top"><span>Patrimonio total</span><span class="hero-tools">${ojo()}</span></div><a href="#patrimonio" class="hero-main" aria-label="Ver el desglose del patrimonio"><span class="hero-amt">${money(c.neto)}</span>${IC.flecha}</a></section>
  ${dolarCard()}
  ${card(`<div class="ch"><h2>Acciones rápidas</h2></div><div class="acc">${ACC.slice(0, 4).map(([id, t, ic]) => `<button class="accb acc-${id}" type="button" data-acc="${id}">${ic}<span>${t}</span></button>`).join('')}</div>`, 'h-acc')}
  ${c.egresos || c.sm.ingresos ? card(`<div class="ch"><h2>Resumen de ${mesLargo(c.mes)}</h2><a class="link" href="#analisis-gastos">Ver gastos ${IC.flecha}</a></div><div class="duo"><a class="kpi eg" href="#medios-${c.mes}"><small>Egresos</small><b>${money(c.egresos)}</b></a><a class="kpi dsp" href="#disponible"><small>Disponible</small><b>${money(c.disponible)}</b></a></div>`) : card(`<div class="ch"><h2>Resumen de ${mesLargo(c.mes)}</h2></div><div class="estvac">${IC.movimientos}<span><b>Todavía no registraste movimientos este mes</b><small>Cuando cargues tu primer gasto o ingreso, acá vas a ver egresos, disponible y categorías.</small></span><button type="button" class="btn sm" data-acc="gasto">Registrar gasto</button></div>`)}
  <div class="grid2 hgrid">${card(`<div class="ch"><h2>Tu dinero</h2><b>${money(c.liquido)}</b></div><div class="list">${finCuentas().map(x => { const e = S.entidades.find(z => z.id === x.entidad) || {}; return `<div class="row">${entBadge(e, 'sm', x.moneda)}<span class="rt"><b>${esc(e.nombre === 'Efectivo' || e.nombre === x.nombre ? x.nombre : e.nombre)}</b><small>${esc(x.detalle || '')}</small></span><span class="rv"><b>${money(x.saldo, x.moneda)}</b></span></div>`; }).join('') || '<p class="muted small">Sin cuentas.</p>'}</div>`)}
  ${card(`<div class="ch"><h2>Tarjetas</h2><b>${c.deudaTarj ? '−' + money(c.deudaTarj) : ''}</b></div><div class="list">${S.tarjetas.map(t => `<div class="row">${badge(SIG_RED[t.red] || 'TC', COL_RED[t.red] || '#668CD0', 'sm')}<span class="rt"><b>${esc(t.nombre + ' · ' + t.emisor)}</b><small>Cierra ${fd(t.cierre)} · vence ${fd(t.vence)}</small></span><span class="rv"><b>${money(resumenTarjeta(t).deuda)}</b></span></div>`).join('') || '<p class="muted small">Sin tarjetas cargadas.</p>'}</div>`)}
  ${card(`<div class="ch"><h2>Inversiones</h2><b>${money(c.invertido)}</b></div><div class="list">${c.invPlat.map(p => `<div class="row">${platBadge(p, 'sm')}<span class="rt"><b>${esc(p.nombre)} ${p.vinc ? `<i class="nv nv-v">Vinculada ${p.vinc.hora}</i>` : ''}</b><small>${p.ps.map(x => esc(x.ticker)).join(', ') || 'Sin activos'} · disponible ${money(p.cash)}</small></span><span class="rv"><b>${money(p.total)}</b></span></div>`).join('') || '<p class="muted small">Sin plataformas cargadas.</p>'}</div>`)}
  ${card(`<div class="ch"><h2>Tus metas</h2></div>${S.metas.map(metaFila).join('') || '<p class="muted small">Sin metas.</p>'}`)}</div>
  ${omit.length ? card(`<div class="estvac">${IC.alerta}<span><b>Te queda por configurar: ${omit.map(x => x[1]).join(', ')}</b><small>Lo podés completar cuando quieras.</small></span><a class="btn sm" href="#configurar">Configurar</a></div>`) : ''}
  <p class="foot">Datos cargados por vos · guardados solo en este celular.</p>`;
}

/* ---------- guía con enfoque visual ---------- */
const SHEETG = () => !$('#overlay').hidden && $('#sheet').dataset.guia;
const enCfg = (k) => () => ruta() === 'configurar' && $('#overlay').hidden && $('.cfg-panel')?.dataset.k === k;
const enForm = (g) => () => SHEETG() === g;
const TOUR = [
  { id: 'w1', g: 'Bienvenida', en: () => ruta() === 'inicio' && enSetup() && $('#overlay').hidden, sel: '#wEmpezar', tipo: 'click', t: 'Empecemos', x: 'Te acompañamos paso a paso. Podés salir de la guía cuando quieras y retomarla después.' },
  { id: 'h1', g: 'Dinero', en: enCfg('dinero'), sel: '.cfg-prog', tipo: 'info', t: 'Tu progreso', x: 'Son 5 pasos. Los que no uses (tarjetas, inversiones, metas) los podés saltear.' },
  { id: 'h2', g: 'Dinero', en: enCfg('dinero'), sel: '.cfg-pat', tipo: 'info', t: 'Patrimonio en construcción', x: 'Empieza en $ 0 porque todavía no sabemos nada de tu dinero. Crece con cada dato que cargues.' },
  { id: 'h3', g: 'Dinero', en: enCfg('dinero'), sel: '#cfgAddCuenta', tipo: 'click', t: 'Agregá dónde tenés dinero', x: 'Agregá los lugares donde actualmente tenés dinero: bancos, billeteras virtuales, efectivo u otros medios.' },
  { id: 'tp', g: 'Dinero', en: enForm('tipos'), sel: '#sheet .tipos', tipo: 'click', t: 'Elegí el tipo', x: 'Cada tipo pide sólo los datos que necesita. Si no está en la lista, usá «Personalizado».' },
  { id: 'b1', g: 'Cuenta bancaria', en: enForm('banco'), sel: '#sheet label:has([name=entidad])', f: 'entidad', tipo: 'campo', t: 'Entidad', x: 'El banco donde tenés la cuenta. Sirve para agrupar tus cuentas y reconocerla rápido.' },
  { id: 'b2', g: 'Cuenta bancaria', en: enForm('banco'), sel: '#sheet .two:has([name=tc_tipo])', f: 'tc_tipo', tipo: 'campo', opc: true, t: 'Tipo y moneda', x: 'Si tenés pesos y dólares en el mismo banco, cargalas como dos cuentas separadas.' },
  { id: 'b3', g: 'Cuenta bancaria', en: enForm('banco'), sel: '#sheet label:has([name=saldo])', f: 'saldo', tipo: 'campo', t: 'Saldo disponible hoy', x: 'El dinero que realmente tenés ahora en esa cuenta. Revisalo en tu home banking: la app no lo calcula ni lo inventa.' },
  { id: 'b4', g: 'Cuenta bancaria', en: enForm('banco'), sel: '#sheet button[type=submit]', tipo: 'click', t: 'Confirmá', x: 'Abajo ves el efecto: cuánto suma a tu patrimonio.' },
  { id: 'h4', g: 'Dinero', en: () => enCfg('dinero')() && finCuentas().length > 0, sel: '.cfg-lista', tipo: 'info', t: '¡Primera cuenta cargada!', x: 'Aparece en la lista y ya suma a tu patrimonio. Agregá todas las que tengas.' },
  { id: 'e1', g: 'Efectivo', en: enForm('efectivo'), sel: '#sheet .efrow', f: 'imp_0', tipo: 'campo', t: 'Un importe por lugar', x: 'Separá el efectivo según dónde lo tenés o en qué moneda: billetera, casa, dólares.' },
  { id: 'e2', g: 'Efectivo', en: enForm('efectivo'), sel: '#sheet .addrow', tipo: 'click', t: '¿Tenés también dólares?', x: 'Agregá otro importe para cargarlos por separado, en su moneda.' },
  { id: 'e3', g: 'Efectivo', en: () => enForm('efectivo')() && !!$('#sheet [name=tc]'), sel: '#sheet label.tc', f: 'tc', tipo: 'campo', t: 'Tipo de cambio de referencia', x: 'Para sumar tus dólares al patrimonio en pesos necesitamos un valor. Usá el que tomes como referencia (por ejemplo, el MEP de hoy). Se puede cambiar después.' },
  { id: 'h5', g: 'Dinero', en: () => enCfg('dinero')() && finCuentas().length > 2, sel: '#cfgSig', tipo: 'click', t: 'Siguiente paso', x: 'Cuando termines de cargar tu dinero, seguí con las tarjetas.' },
  { id: 't1', g: 'Tarjetas', en: enCfg('tarjetas'), sel: '.cfg-why', tipo: 'info', t: 'Fechas de cierre y vencimiento', x: 'Son clave: ordenan tus consumos por resumen y nos permiten avisarte antes de cada vencimiento.' },
  { id: 't2', g: 'Tarjetas', en: enCfg('tarjetas'), sel: '#cfgAddCred', tipo: 'click', t: 'Tarjeta de crédito', x: 'Si no tenés tarjetas, tocá «No uso tarjetas» y seguí.' },
  { id: 'c0', g: 'Tarjeta de crédito', en: enForm('credito'), sel: '#sheet .two:has([name=emisor])', f: 'nombre', tipo: 'campo', t: 'Entidad y nombre', x: 'El banco o entidad que emite la tarjeta y cómo la reconocés (Visa, Mastercard…).' },
  { id: 'c1', g: 'Tarjeta de crédito', en: enForm('credito'), sel: '#sheet .two:has([name=cierre])', f: 'cierre', tipo: 'campo', t: 'Cierre y vencimiento', x: 'Copialos de tu último resumen. El cierre define qué entra en el resumen; el vencimiento, hasta cuándo pagás.' },
  { id: 'c2', g: 'Tarjeta de crédito', en: enForm('credito'), sel: '#sheet label:has([name=abierto])', f: 'abierto', tipo: 'campo', opc: true, t: 'Consumos pendientes', x: 'Lo que ya gastaste con la tarjeta y todavía no pagaste. Cuenta como deuda y baja tu patrimonio.' },
  { id: 't3', g: 'Tarjetas', en: () => enCfg('tarjetas')() && S.tarjetas.length > 0, sel: '#cfgSig', tipo: 'click', t: 'Tarjeta registrada', x: 'La deuda ya se descontó del patrimonio. Seguí con inversiones.' },
  { id: 'i1', g: 'Inversiones', en: () => enCfg('inversiones')() && S.setup.usaInv == null, sel: '.cfg-q', tipo: 'info', t: 'Inversiones: opcional', x: 'Si no invertís, elegí «No» y seguí. Podés agregarlas cuando quieras.' },
  { id: 'i2', g: 'Inversiones', en: () => enCfg('inversiones')() && S.setup.usaInv === true && !S.plataformas.length, sel: '.sel', tipo: 'info', t: 'Primero, tus tres plataformas', x: 'IOL, Balanz y BingX aparecen arriba. El resto queda en «Ver más plataformas», agrupado y con buscador. Cada una dice cómo se incorpora.' },
  { id: 'k1', g: 'Compra', en: enForm('compra'), sel: '#sheet label:has([name=comision])', tipo: 'info', t: 'Precio, comisión y fecha', x: 'Con estos datos se calcula tu costo real. El precio de compra queda guardado y nunca se pisa con el precio del día.' },
  { id: 'p1', g: 'Plataforma', en: enForm('plataforma'), sel: '#sheet label:has([name=cash])', f: 'cash', tipo: 'campo', opc: true, t: 'Saldo disponible', x: 'El dinero que está dentro de la plataforma pero todavía no invertiste en ningún activo.' },
  { id: 'p2', g: 'Plataforma', en: enForm('plataforma'), sel: '#sheet .actrow', f: 'tk_0', tipo: 'campo', opc: true, t: 'Posiciones', x: 'Cada activo que ya tenés: qué es, cuántas unidades, cuánto pagaste (capital invertido) y cuánto vale hoy. Si no sabés la valuación, dejala vacía: no inventamos rendimientos.' },
  { id: 'i3', g: 'Inversiones', en: () => enCfg('inversiones')() && S.plataformas.length > 2, sel: '.cfg-lista', tipo: 'info', t: 'Cada plataforma con su origen', x: 'Vinculada, precios públicos o manual: siempre ves de dónde sale cada dato y a qué hora se actualizó.' },
  { id: 'm1', g: 'Metas', en: enCfg('metas'), sel: '.chipsx', tipo: 'click', t: 'Elegí un objetivo', x: 'Usá un ejemplo o creá el tuyo. Las metas son opcionales.' },
  { id: 'n1', g: 'Meta', en: enForm('meta'), sel: '#sheet .two:has([name=objetivo])', f: 'objetivo', tipo: 'campo', t: 'Importe y moneda', x: 'Cuánto necesitás y en qué moneda. Si es en dólares, el avance se mide en dólares.' },
  { id: 'n2', g: 'Meta', en: enForm('meta'), sel: '#sheet fieldset.asig', tipo: 'info', t: '¿De dónde sale el dinero?', x: 'Del excedente líquido de cada mes, de tus inversiones, de un capital inicial o de una combinación.' },
  { id: 'r1', g: 'Revisión', en: enCfg('revision'), sel: '.cfg-panel', tipo: 'info', t: 'Revisá antes de confirmar', x: 'Con «Editar» volvés a cualquier paso. Nada queda fijo: todo se puede cambiar después.' },
  { id: 'z1', g: 'Listo', en: () => ruta() === 'inicio' && S.setup.completo && $('#overlay').hidden, sel: '.hero', tipo: 'info', t: 'Tu primer patrimonio real', x: 'Calculado sólo con lo que cargaste: dinero + inversiones − deudas.' },
  { id: 'z2', g: 'Listo', en: () => ruta() === 'inicio' && S.setup.completo && $('#overlay').hidden, sel: '.h-acc', tipo: 'info', t: 'Acciones rápidas habilitadas', x: 'Desde ahora registrás gastos, ingresos y transferencias, y los saldos se actualizan solos.' }];
const G = { id: null, raf: 0, ok: false };
function coachInit() {
  document.body.insertAdjacentHTML('beforeend', `<div id="coach" hidden><div class="cs t"></div><div class="cs b"></div><div class="cs l"></div><div class="cs r"></div><div class="cring"></div><div class="cpop" role="dialog" aria-live="polite"></div></div>`);
  document.addEventListener('click', (e) => { const s = TOUR.find(x => x.id === G.id); if (s && s.tipo === 'click' && e.target.closest(s.sel)) visto(s.id); }, true);
  document.addEventListener('keydown', (e) => { const s = TOUR.find(x => x.id === G.id); if (s && s.tipo === 'campo' && e.key === 'Enter' && e.target.name === s.f && listoCampo(s)) { e.preventDefault(); visto(s.id); } }, true);
  const tick = () => { G.raf = requestAnimationFrame(tick); coachTick(); }; tick();
}
const vistos = () => S && S.setup && S.setup.guia ? S.setup.guia.vistos : [];
function visto(id) { if (!vistos().includes(id)) vistos().push(id); guardar(); G.id = null; }
const listoCampo = (s) => s.opc || !!(($('#sheet [name="' + s.f + '"]') || {}).value || '').trim();
function coachTick() {
  const box = $('#coach'); if (!box) return;
  const act = S && S.modo === 'propio' && S.setup && S.setup.guia.activa && sesion && $('#acceso').hidden;
  const s = act ? TOUR.find(x => !vistos().includes(x.id) && x.en() && $(x.sel)) : null;
  if (!s) { if (!box.hidden) { box.hidden = true; G.id = null; } return; }
  const el = $(s.sel), r = el.getBoundingClientRect(), p = 6, W = innerWidth, H = innerHeight;
  if (G.id !== s.id) {
    G.id = s.id; box.hidden = false; box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const grupo = TOUR.filter(x => x.g === s.g), i = grupo.indexOf(s) + 1, prev = vistos()[vistos().length - 1], pv = TOUR.find(x => x.id === prev);
    $('.cpop', box).innerHTML = `<div class="cp-h"><span>Guía · ${esc(s.g)}</span><em>${i}/${grupo.length}</em></div><b>${esc(s.t)}</b><p>${esc(s.x)}</p>
      <div class="cp-f"><button type="button" class="cp-l" data-g="atras" ${pv && pv.g === s.g ? '' : 'disabled'}>${IC.atras} Atrás</button><button type="button" class="cp-l" data-g="salir">Salir de la guía</button>
      ${s.tipo === 'click' ? '<span class="cp-hint">Tocá lo resaltado</span>' : `<button type="button" class="btn primary sm" data-g="ok">${s.tipo === 'campo' ? 'Continuar' : 'Entendido'}</button>`}</div>
      <div class="cp-prog"><span>Configuración ${Math.round(progreso() * 100)}%</span>${progBar(progreso())}</div>`;
    $$('[data-g]', box).forEach(b => b.addEventListener('click', () => { const g = b.dataset.g;
      if (g === 'ok') { if (s.tipo === 'campo' && !listoCampo(s)) { $('#sheet [name="' + s.f + '"]')?.focus(); return; } visto(s.id); }
      if (g === 'atras') { vistos().pop(); guardar(); G.id = null; }
      if (g === 'salir') { S.setup.guia.activa = false; guardar(); toast('Guía en pausa · la retomás desde «Reanudar guía»'); render(); } }));
    if (s.tipo === 'campo') setTimeout(() => $('#sheet [name="' + s.f + '"]')?.focus({ preventScroll: true }), 350);
  }
  const ok = $('[data-g=ok]', box); if (ok && s.tipo === 'campo') ok.disabled = !listoCampo(s);
  const x0 = Math.max(0, r.left - p), y0 = Math.max(0, r.top - p), x1 = Math.min(W, r.right + p), y1 = Math.min(H, r.bottom + p);
  const set = (q, l, t, w, h) => { const e = $(q, box).style; e.left = l + 'px'; e.top = t + 'px'; e.width = Math.max(0, w) + 'px'; e.height = Math.max(0, h) + 'px'; };
  set('.cs.t', 0, 0, W, y0); set('.cs.b', 0, y1, W, H - y1); set('.cs.l', 0, y0, x0, y1 - y0); set('.cs.r', x1, y0, W - x1, y1 - y0); set('.cring', x0, y0, x1 - x0, y1 - y0);
  const pop = $('.cpop', box), pw = pop.offsetWidth, ph = pop.offsetHeight, below = H - y1 > ph + 20 || y0 < ph + 20;
  let left = Math.min(Math.max(12, (x0 + x1) / 2 - pw / 2), W - pw - 12), top = below ? Math.min(y1 + 14, H - ph - 12) : y0 - ph - 14;
  if (below && y1 + 14 + ph > H - 12 && x1 + pw + 26 < W) { left = x1 + 16; top = Math.min(Math.max(12, (y0 + y1) / 2 - ph / 2), H - ph - 12); }
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
}

/* ================= VINCULACIONES (copia para video · conexiones SIMULADAS con datos de ejemplo) ================= */
const DEMO_VINC = false; // en esta copia no hay conexión real: todo lo que "trae" una vinculación es de ejemplo y se marca así
const hhmm = () => new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
/* ---------- selector de plataformas (verificado 15/12/2026) ---------- */
IC.buscar = I('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'); IC.reloj = I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');
const EST = {
  api: ['API oficial', 'nv-v'], habil: ['Requiere habilitación', 'nv-h'], import: ['Importación por archivo', 'nv-p'],
  pub: ['Precios públicos', 'nv-p'], manual: ['Carga manual', 'nv-m'], pend: ['Pendiente de verificación', 'nv-x'] };
// impl: vinculación construida en la app. Todo lo demás se incorpora a mano (y, si corresponde, fondos por cuotaparte).
const PLATAFORMAS = [
  { id: 'iol', n: 'IOL', sg: 'IOL', col: '#2E5EA8', g: 'top', est: 'api', impl: true, fci: true, d: 'Acciones, CEDEARs, bonos',
    ver: ['API oficial y gratuita: alcanza con tu cuenta activa.', 'Trae saldos, cartera y cotizaciones (la app no opera).', 'No ofrece acceso de solo lectura: la contraseña se escribe al actualizar y no se guarda.', 'Funciona en la app instalada de Android; IOL bloquea la versión web.'] },
  { id: 'balanz', n: 'Balanz', sg: 'BA', col: '#3B4F78', g: 'top', est: 'manual', fci: true, d: 'Sin vía oficial para vincular',
    ver: ['No encontramos una API oficial para clientes particulares.', 'Tus fondos comunes sí se actualizan solos por su cuotaparte diaria.', 'Acciones, bonos y CEDEARs: cargás las operaciones.'] },
  { id: 'bingx', n: 'BingX', sg: 'BX', col: '#1F7A6B', g: 'top', est: 'api', impl: true, d: 'Cripto y USDT',
    ver: ['API oficial con claves que se crean en tu cuenta.', 'Permite una clave solo de lectura: sin operar ni retirar.', 'Consulta saldos, spot, inversión (earn), futuros, operaciones, depósitos y retiros.', 'BingX informa que las claves de solo lectura no vencen aunque no tengan IP asignada.', 'La conexión real se habilita después de probarla; mientras tanto, simulación DEMO.'] },
  { id: 'binance', n: 'Binance', sg: 'BN', col: '#B08A12', g: 'bro', est: 'api', d: 'Exchange cripto',
    ver: ['API oficial; las claves nuevas solo leen por defecto.', 'Sin restricción de IP, la clave no puede tener otro permiso que lectura.', 'La vinculación todavía no está construida en la app.'] },
  { id: 'ppi', n: 'PPI', sg: 'PPI', col: '#2F6E8F', g: 'bro', est: 'habil', fci: true, d: 'Portfolio Personal Inversiones',
    ver: ['Publica una API oficial con documentación y claves propias.', 'Incluye saldos, posiciones y movimientos de la cuenta.', 'No pudimos confirmar si las claves admiten solo lectura.', 'La vinculación todavía no está construida en la app.'] },
  { id: 'nexo', n: 'Nexo', sg: 'NX', col: '#2B57C6', g: 'bro', est: 'import', d: 'Cripto y rendimientos',
    ver: ['Nexo Pro tiene API oficial con rol de solo lectura (Viewer).', 'La app principal de Nexo permite exportar movimientos en CSV.', 'La importación de ese archivo todavía no está construida.'] },
  { id: 'cocos', n: 'Cocos Capital', sg: 'CC', col: '#5B5BD6', g: 'bro', est: 'manual', fci: true, d: 'Broker',
    ver: ['No tiene API oficial publicada.', 'Las herramientas que existen son de terceros y piden tu contraseña: no las usamos.'] },
  { id: 'bmb', n: 'Bull Market Brokers', sg: 'BM', col: '#2E7D4F', g: 'bro', est: 'manual', fci: true, d: 'Broker',
    ver: ['No encontramos una API oficial para clientes.', 'Lo que circula son librerías de terceros con usuario y contraseña: no las usamos.'] },
  { id: 'allaria', n: 'Allaria', sg: 'AL', col: '#44546A', g: 'bro', est: 'pend', fci: true, d: 'Broker',
    ver: ['No encontramos documentación pública de una API para clientes.', 'Mientras tanto, se carga a mano.'] },
  { id: 'inviu', n: 'Inviu', sg: 'IV', col: '#7A4FB3', g: 'bro', est: 'manual', d: 'Se opera a través de un asesor',
    ver: ['Atiende a asesores financieros, no a clientes finales.', 'No hay una vía para que un particular vincule su cuenta.'] },
  { id: 'ualainv', n: 'Ualá Inversiones', sg: 'UI', col: '#3D5AFE', g: 'bro', est: 'manual', fci: true, d: 'Acciones, CEDEARs y FCI',
    ver: ['La API pública de Ualá es de cobros, no de inversiones.', 'Las tenencias se cargan a mano.'] },
  { id: 'rava', n: 'Rava Bursátil', sg: 'RV', col: '#8A5A2B', g: 'bro', est: 'pend', d: 'Broker',
    ver: ['Todavía no verificamos si ofrece una vía oficial.', 'Mientras tanto, se carga a mano.'] },
  { id: 'mp', n: 'Mercado Pago', sg: 'MP', col: '#1E88C8', g: 'bil', est: 'manual', fci: true, d: 'Mercado Fondo y otros fondos',
    ver: ['Su API es de pagos: no consulta tus inversiones personales.', 'Mercado Fondo es un fondo común: con tus cuotapartes, el valor se actualiza solo.'] },
  { id: 'uala', n: 'Ualá', sg: 'UA', col: '#3D5AFE', g: 'bil', est: 'manual', fci: true, d: 'Billetera con fondo común',
    ver: ['Su API pública es de cobros para comercios.', 'Si tenés el saldo en el fondo, cargalo por cuotapartes.'] },
  { id: 'naranjax', n: 'Naranja X', sg: 'NX', col: '#E8590C', g: 'bil', est: 'pend', d: 'Billetera',
    ver: ['Todavía no verificamos si ofrece una vía oficial.', 'Mientras tanto, se carga a mano.'] },
  { id: 'lemon', n: 'Lemon', sg: 'LE', col: '#2FA84F', g: 'bil', est: 'pend', d: 'Billetera cripto',
    ver: ['Todavía no verificamos si ofrece una vía oficial.', 'Mientras tanto, se carga a mano.'] },
  { id: 'santander', n: 'Santander', sg: 'SA', col: '#C62828', g: 'bil', banco: true, est: 'manual', fci: true, d: 'Fondos y plazo fijo',
    ver: ['No publica una API para que particulares consulten sus inversiones.', 'Hay servicios de terceros que piden tu usuario y clave del banco: no los usamos.', 'Sus fondos comunes se pueden cargar por cuotaparte.'] },
  { id: 'galicia', n: 'Galicia', sg: 'GA', col: '#E07A00', g: 'bil', banco: true, est: 'pend', fci: true, d: 'Fondos y plazo fijo',
    ver: ['Todavía no verificamos si ofrece una vía oficial.', 'Sus fondos se pueden cargar por cuotaparte.'] },
  { id: 'nacion', n: 'Banco Nación', sg: 'BN', col: '#2C6FA6', g: 'bil', banco: true, est: 'pend', fci: true, d: 'Fondos y plazo fijo',
    ver: ['Todavía no verificamos si ofrece una vía oficial.', 'Sus fondos se pueden cargar por cuotaparte.'] }];
const demoTag = () => DEMO_VINC ? '<span class="simu">Simulación · datos de ejemplo</span>' : '';
const platDe = (id) => PLATAFORMAS.find(p => p.id === id);
const estChip = (e) => `<i class="nv ${EST[e][1]}">${EST[e][0]}</i>`;

function selectorHTML() {
  const ya = (p) => S.plataformas.some(x => x.tipoCat === p.id);
  const fila = (p) => `<button type="button" class="sl-row" data-ficha="${p.id}">${marca(p.n, p.sg, 'sm', true)}<span class="sl-t"><b>${p.n}</b><small>${p.d}</small></span>${ya(p) ? '<i class="nv nv-v">Agregada</i>' : estChip(p.est)}<span class="sl-go">${p.impl ? 'Vincular' : 'Ver'}${IC.flecha}</span></button>`;
  const q = (UI.selQ || '').trim().toLowerCase(), m = (p) => !q || p.n.toLowerCase().includes(q);
  const grupo = (t, arr) => { const a = arr.filter(m); return a.length ? `<div class="sl-g"><h4>${t}</h4>${a.map(fila).join('')}</div>` : ''; };
  const resto = PLATAFORMAS.filter(p => p.g !== 'top');
  const mas = UI.selMas ? `<div class="sl-mas">
      <label class="sl-q">${IC.buscar || IC.info}<input id="selQ" placeholder="Buscar por nombre" value="${esc(UI.selQ || '')}" autocomplete="off"></label>
      <div id="selRes">${grupo('Brokers y exchanges', resto.filter(p => p.g === 'bro'))}${grupo('Billeteras y bancos', resto.filter(p => p.g === 'bil'))}
      ${!q || 'fondos comunes otra'.includes(q) ? `<div class="sl-g"><h4>Otras opciones</h4><button type="button" class="sl-row" data-ficha="fci">${badge('FCI', '#8068C7', 'sm')}<span class="sl-t"><b>Fondo común de inversión</b><small>De cualquier administradora</small></span>${estChip('pub')}<span class="sl-go">Agregar${IC.flecha}</span></button><button type="button" class="sl-row" data-ficha="otra">${badge('+', '#9AA4B5', 'sm')}<span class="sl-t"><b>Otra plataforma</b><small>Con el nombre que quieras</small></span>${estChip('manual')}<span class="sl-go">Cargar${IC.flecha}</span></button></div>` : ''}</div></div>` : '';
  return `<div class="sel"><div class="sel-h"><h3>¿Dónde tenés tus inversiones?</h3><small>Elegí una para ver cómo se incorpora</small></div>
    <div class="sl-top">${PLATAFORMAS.filter(p => p.g === 'top').map(fila).join('')}</div>
    <button type="button" class="sl-more" id="selMas" aria-expanded="${!!UI.selMas}">${UI.selMas ? 'Ver menos' : 'Ver más plataformas'}<span class="chev">${IC.flecha}</span></button>${mas}
    <p class="sl-nota">${IC.candado || IC.info}<span>La app solo consulta: nunca compra, vende ni retira. Ninguna plataforma es obligatoria.</span></p></div>`;
}
function bindSelector(root, redraw) {
  $('#selMas', root)?.addEventListener('click', () => { UI.selMas = !UI.selMas; if (!UI.selMas) UI.selQ = ''; redraw(); });
  const q = $('#selQ', root); q?.addEventListener('input', () => { UI.selQ = q.value; const pos = q.selectionStart; redraw(); const n = $('#selQ'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
  $$('[data-ficha]', root).forEach(b => b.addEventListener('click', () => fFicha(b.dataset.ficha)));
}
function fAgregarPlataforma() {
  const draw = () => hoja(cab('Agregar plataforma', 'Inversiones') + selectorHTML(), (s) => bindSelector(s, draw));
  draw();
}

/* ---------- ficha de detalle ---------- */
function fFicha(id) {
  if (id === 'fci') return fFondo();
  if (id === 'otra') return fPlataforma('otra');
  const p = platDe(id); if (!p) return;
  const acc = p.impl
    ? `<button class="btn" type="button" id="fMan">${id === 'bingx' ? 'Cargar USDT a mano' : 'Cargar a mano'}</button><button class="btn primary" type="button" id="fVinc">${id === 'bingx' ? (S.bxConn ? 'Ver conexión' : 'Conectar cuenta') : 'Vincular ' + p.n}</button>`
    : `${p.fci ? '<button class="btn" type="button" id="fFci">Agregar un fondo</button>' : ''}<button class="btn primary" type="button" id="fMan">Acción, CEDEAR o bono</button>`;
  const como = p.impl ? 'Se vincula con una guía paso a paso. También podés cargarla a mano.'
    : p.est === 'api' || p.est === 'habil' ? 'Tiene API oficial, pero la vinculación todavía no está construida en la app. Por ahora se carga a mano.'
    : p.est === 'import' ? 'El proveedor permite exportar un archivo, pero la app todavía no lo importa. Por ahora se carga a mano.'
    : p.est === 'pend' ? 'Todavía no confirmamos una vía oficial. Mientras tanto se carga a mano, sin conectar nada.'
    : 'No hay una vía oficial para vincular. Se carga a mano, sin conectar nada.';
  hoja(cab(p.n, p.banco ? 'Banco' : p.g === 'bil' ? 'Billetera' : 'Plataforma de inversión') + `<div class="vbody">
    <div class="vhero">${marca(p.n, p.sg, '', true)}<div><b>${p.n}</b><span class="fi-est">${estChip(p.est)}</span></div></div>
    <div class="fi-sec"><h4>Qué verificamos</h4><ul class="vlist">${p.ver.map(t => `<li>${IC.ok}<span>${t}</span></li>`).join('')}</ul></div>
    <div class="cfg-why">${IC.info}<span><b>Cómo se incorpora:</b> ${como}</span></div></div>
    <div class="actions vpie">${acc}</div>`, (s) => {
    $('#fVinc', s)?.addEventListener('click', () => id === 'iol' ? fVincularIOL() : id === 'bingx' ? (S.bxConn ? fBingxConectado() : fConectarBingx()) : fVincular(id));
    $('#fFci', s)?.addEventListener('click', () => fFondo(p.n));
    $('#fMan', s)?.addEventListener('click', () => id === 'bingx' ? fUsdtEstimado() : compraManual(id));
  });
  $('#sheet').dataset.guia = 'ficha-' + id;
}
function platManual(id) {
  const p = platDe(id); let x = S.plataformas.find(z => z.tipoCat === id);
  if (!x) { x = { id: 'pl' + uid(), nombre: p.n, sigla: p.sg, moneda: 'ARS', tipoCat: id }; S.plataformas.push(x); COL_PLAT[x.id] = p.col;
    S.cuentas.push({ id: 'cash-' + x.id, nombre: 'Disponible en ' + p.n, plataforma: x.id, moneda: 'ARS', saldo: 0 }); }
  return x;
}
function compraManual(id) { const x = platManual(id); guardar(); fInversion({ plat: x.id, nuevo: '', op: 'compra', setup: true }); }

/* ---------- guía de vinculación en pasos ---------- */
const GUIAS = {
  iol: { n: 'IOL', pasos: 4,
    porque: ['Trae solos los precios de acciones, CEDEARs y bonos del mercado argentino, también para lo que tengas en otro broker.', 'Si querés, trae tu cartera y tus movimientos de IOL para no cargarlos a mano.', 'La app nunca compra, vende ni transfiere nada: solo consulta.'],
    aviso: 'IOL no ofrece un acceso de solo lectura. Por eso tu contraseña nunca se guarda: viaja solo a IOL y se descarta. La conexión la podés anular cuando quieras.' },
  bingx: { n: 'BingX', pasos: 4,
    porque: ['Trae tus saldos una vez por día, incluida la cuenta de inversión donde rinde tu USDT.', 'Calcula tu rendimiento real: la diferencia de saldo de un día al otro.', 'Con una clave de solo lectura, la app no puede operar ni retirar aunque quisiera.'],
    aviso: 'Creá la clave solo con permiso de lectura. Nunca marques trading ni retiro.' } };

function fVincular(id, paso = 1, st = {}) {
  const G = GUIAS[id], dots = `<div class="vsteps">${[1, 2, 3, 4].map(i => `<i class="${i < paso ? 'ok' : i === paso ? 'on' : ''}"></i>`).join('')}<span>Paso ${paso} de 4</span></div>`;
  let body = '', pie = '';
  if (paso === 1) {
    body = `<div class="vhero">${marca(id === 'iol' ? 'IOL' : 'BingX', '', '', true)}<div><b>¿Por qué vincular ${G.n}?</b><small>Es opcional. Sin vincular, la cargás a mano.</small></div></div>
      <ul class="vlist">${G.porque.map(t => `<li>${IC.ok}<span>${t}</span></li>`).join('')}</ul><div class="vaviso">${IC.alerta}<span>${G.aviso}</span></div>`;
    pie = `<button class="btn" type="button" id="vManual">Cargar a mano</button><button class="btn primary" type="button" id="vSig">Vincular ${G.n}</button>`;
  } else if (paso === 2 && id === 'iol') {
    body = `<b class="vt">Pedí el acceso a la API desde tu cuenta de IOL</b><p class="muted small">Se hace una sola vez. IOL lo habilita para clientes con cuenta activa, sin costo.</p>
      <ol class="vnum"><li>Entrá a IOL y abrí <b>Mi cuenta</b>.</li><li>Andá a <b>Consultas</b> y creá una nueva.</li><li>Tipo de solicitud: <b>Mi cuenta</b>. Razón de contacto: <b>Api</b>.</li><li>Cuando IOL te confirme, volvé acá.</li></ol>
      <div class="vmock"><span class="vm-h">Así se completa la consulta <em>(esquema)</em></span><div class="vm-row"><span>Tipo de solicitud</span><b>Mi cuenta</b></div><div class="vm-row"><span>Razón de contacto</span><b>Api</b></div></div>
      <label class="chk"><input type="checkbox" id="vYa"><span>Ya tengo el acceso habilitado</span></label>`;
    pie = `<button class="btn" type="button" id="vAtras">Atrás</button><button class="btn primary" type="button" id="vSig" disabled>Continuar</button>`;
  } else if (paso === 2 && id === 'bingx') {
    body = `<b class="vt">Creá una clave de solo lectura en BingX</b>
      <ol class="vnum"><li>Entrá a BingX → <b>Perfil</b> → <b>Gestión de API</b>.</li><li>Tocá <b>Crear API</b> y ponele un nombre, por ejemplo «Neto».</li><li>En permisos dejá marcado <b>solo Lectura</b>.</li><li>Copiá la clave y el código secreto.</li></ol>
      <div class="vmock"><span class="vm-h">Permisos que tenés que dejar <em>(esquema)</em></span><div class="vm-perm ok">${IC.ok}<span>Lectura</span><b>Marcado</b></div><div class="vm-perm no">${IC.x}<span>Trading</span><b>Sin marcar</b></div><div class="vm-perm no">${IC.x}<span>Retiro</span><b>Sin marcar</b></div></div>`;
    pie = `<button class="btn" type="button" id="vAtras">Atrás</button><button class="btn primary" type="button" id="vSig">Ya la creé</button>`;
  } else if (paso === 3 && id === 'iol') {
    body = `<b class="vt">Ingresá con tu usuario de IOL</b>
      <form class="frm" id="fIol" novalidate><label>Usuario de IOL<input name="u" autocomplete="off" spellcheck="false" placeholder="Tu usuario"></label><label>Contraseña de IOL<input name="p" type="password" autocomplete="off" placeholder="Tu contraseña"></label></form>
      <ul class="vlist cand"><li>${IC.candado}<span>Se envía <b>solo a IOL</b>, en este momento. No pasa por ningún otro lugar.</span></li><li>${IC.candado}<span><b>No se guarda</b> en la app ni en ningún otro lado: se descarta apenas IOL responde.</span></li><li>${IC.candado}<span>IOL devuelve una <b>llave de renovación</b>, que queda cifrada en este celular.</span></li></ul>
      <span class="simu">Simulación: en esta demostración no se envía nada</span>`;
    pie = `<button class="btn" type="button" id="vAtras">Atrás</button><button class="btn primary" type="button" id="vSig" disabled>Conectar con IOL</button>`;
  } else if (paso === 3 && id === 'bingx') {
    body = `<b class="vt">Pegá la clave y el código secreto</b><p class="muted small">Quedan guardados cifrados solo en este celular.</p>
      <form class="frm" id="fKey" novalidate><label>Clave de API<input name="k" autocomplete="off" spellcheck="false" placeholder="Pegala acá"></label><label>Código secreto<input name="s" type="password" autocomplete="off" placeholder="Pegalo acá"></label></form>`;
    pie = `<button class="btn" type="button" id="vAtras">Atrás</button><button class="btn primary" type="button" id="vSig" disabled>Probar conexión</button>`;
  } else if (paso === 4) {
    const hallado = id === 'iol'
      ? { cash: 50000, ps: [['SPY', 'CEDEAR', 10, 20000, 21500], ['AAPL', 'CEDEAR', 6, 15000, 16200], ['AL30', 'Bono', 1000, 62, 64.5]] }
      : { spot: 120, earn: 500, apr: 6, ayer: 0.08 };
    st.hallado = hallado;
    body = st.probado ? `<div class="vok big">${IC.ok}<span><b>${G.n} vinculado${id === 'bingx' ? ' · solo lectura' : ''}</b><small>Última consulta ${hhmm()} ${demoTag()}</small></span></div>
      ${id === 'iol' ? `<div class="vdesc">${IC.candado}<span><b>Tu contraseña ya se descartó.</b> Quedó solo la llave de renovación, cifrada. La app la renueva sola cuando abrís la app.</span></div><b class="vt">Encontramos en tu cuenta</b><div class="list">${hallado.ps.map(([tk, cl, q, pc, pa]) => `<div class="row">${badge(tk.slice(0, 2), '#2E5EA8', 'sm')}<span class="rt"><b>${tk}</b><small>${cl} · ${nf0.format(q)} u. · compra $ ${nf0.format(pc)}</small></span><span class="rv"><b>${money(q * pa)}</b><small class="st-ok">Actualizado</small></span></div>`).join('')}<div class="row"><span class="ri n">${IC.moneda}</span><span class="rt"><b>Disponible sin invertir</b></span><span class="rv"><b>${money(hallado.cash)}</b></span></div></div>
        <p class="muted small">Los precios de compra vienen de IOL; si algo no coincide, lo corregís. Si ya cargaste algo a mano de IOL, la app te propone unirlo para no contarlo dos veces.</p>`
      : `<b class="vt">Encontramos en tu cuenta</b><div class="list"><div class="row">${badge('₮', '#1F7A6B', 'sm')}<span class="rt"><b>USDT en cuenta spot</b></span><span class="rv"><b>${nf0.format(hallado.spot)} USDT</b></span></div><div class="row">${badge('₮', '#1F7A6B', 'sm')}<span class="rt"><b>USDT en inversión</b><small>Tasa informada ${hallado.apr}% anual</small></span><span class="rv"><b>${nf0.format(hallado.earn)} USDT</b><small class="st-ok">+${String(hallado.ayer).replace('.', ',')} USDT ayer</small></span></div></div>
        <p class="muted small">El rendimiento es la diferencia de saldo de un día al otro: el real, no una estimación.</p>`}`
      : `<div class="vprueba"><span class="spin"></span><b>Probando la conexión con ${G.n}…</b><small>Consultando ${id === 'iol' ? 'precios y cartera' : 'saldos'}</small></div>`;
    pie = st.probado ? `<button class="btn" type="button" data-cerrar>Ahora no</button><button class="btn primary" type="button" id="vImp">Importar a la app</button>` : '';
  }
  hoja(cab(`Vincular ${G.n}`, 'Guía paso a paso') + dots + `<div class="vbody">${body}</div>` + (pie ? `<div class="actions vpie">${pie}</div>` : ''), (s) => {
    $('#vSig', s)?.addEventListener('click', () => fVincular(id, paso + 1, st));
    $('#vAtras', s)?.addEventListener('click', () => fVincular(id, paso - 1, st));
    $('#vManual', s)?.addEventListener('click', () => compraManual(id));
    const ya = $('#vYa', s); ya?.addEventListener('change', () => { $('#vSig', s).disabled = !ya.checked; });
    $('#vSesion', s)?.addEventListener('click', () => fVincular(id, 3, { ...st, sesion: true }));
    const fi = $('#fIol', s); fi?.addEventListener('input', () => { $('#vSig', s).disabled = !(fi.u.value.trim() && fi.p.value.length >= 4); });
    const fk = $('#fKey', s); fk?.addEventListener('input', () => { $('#vSig', s).disabled = !(fk.k.value.trim().length > 6 && fk.s.value.trim().length > 6); });
    if (paso === 4 && !st.probado) setTimeout(() => fVincular(id, 4, { ...st, probado: true }), 1600);
    $('#vImp', s)?.addEventListener('click', () => importarVinc(id, st.hallado));
  });
  $('#sheet').dataset.guia = 'vinc-' + id + '-' + paso;
}
function importarVinc(id, h) {
  const pid = 'pl' + uid(), now = hhmm();
  if (id === 'iol') {
    S.plataformas.push({ id: pid, nombre: 'IOL', sigla: 'IOL', moneda: 'ARS', tipoCat: 'iol', vinc: { estado: 'ok', hora: now, demo: DEMO_VINC }, usuario: 'recordado' }); COL_PLAT[pid] = '#2E5EA8';
    S.cuentas.push({ id: 'cash-' + pid, nombre: 'Disponible en IOL', plataforma: pid, moneda: 'ARS', saldo: h.cash });
    h.ps.forEach(([tk, cl, q, pc, pa]) => S.posiciones.push({ id: 'ps' + uid(), plat: pid, ticker: tk, nombre: tk, clase: cl, expo: cl === 'CEDEAR' ? 'Dólar vía CEDEAR' : 'Pesos', moneda: 'ARS', cant: q, precio: pa, costo: q * pc, origen: 'IOL', precioFuente: 'IOL', precioHora: now }));
  } else {
    if (!S.mep) S.mep = 1450; // valor de ejemplo para la demostración
    S.plataformas.push({ id: pid, nombre: 'BingX', sigla: 'BX', moneda: 'USD', tipoCat: 'bingx', vinc: { estado: 'ok', hora: now, demo: DEMO_VINC, soloLectura: true } }); COL_PLAT[pid] = '#1F7A6B';
    S.cuentas.push({ id: 'cash-' + pid, nombre: 'USDT en cuenta spot', plataforma: pid, moneda: 'USD', saldo: h.spot });
    S.posiciones.push({ id: 'ps' + uid(), plat: pid, ticker: 'USDT', nombre: 'USDT en inversión', clase: 'Stablecoin', expo: 'Dólar', moneda: 'USD', cant: h.earn, precio: 1, costo: h.earn - h.ayer * 30, origen: 'BingX', precioFuente: 'BingX', precioHora: now, rinde: { apr: h.apr, ayer: h.ayer } });
  }
  guardar(); cerrarHoja(); UI.selOpen = false; UI.selMas = false; UI.nuevos = new Set([pid]); toast(`${id === 'iol' ? 'IOL' : 'BingX'} vinculado · datos importados`); render();
}

/* ---------- fondos comunes por cuotaparte (precios públicos) ---------- */



function fPrecioManual(id) {
  const x = pos(id); if (!x || x.clase === 'FCI') return;
  form({ titulo: 'Precio de ' + x.ticker, sub: 'Carga manual', guia: 'pman', fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Último precio: <b>${money(x.precio, x.moneda)}</b> (${esc(x.precioFuente || 'manual')}${x.precioHora ? ' · ' + esc(x.precioHora) : ''}). El precio de compra no cambia.</span></div>
      <div class="two"><label>Precio de hoy<input name="pr" inputmode="decimal" placeholder="0"></label><label>Fecha<input type="date" name="f" value="${S.hoy}"></label></div>`,
    validar: (d) => num(d.pr) > 0 ? [] : [{ t: 'Ingresá el precio.' }],
    efecto: (d) => `${x.ticker}: ${money(x.precio, x.moneda)} → <b>${money(num(d.pr), x.moneda)}</b> · valuación ${money(num(d.pr) * x.cant, x.moneda)}`,
    aplicar: (d) => { x.precio = num(d.pr); x.precioFuente = 'manual'; x.precioHora = d.f.split('-').reverse().slice(0, 2).join('/'); UI.flash = true; return { titulo: 'Precio actualizado a mano' }; } });
}

/* ---------- Oportunidades: copiar para Claude ---------- */
function notaCartera(op) {
  const c = calc(), L = [];
  L.push(`# Mi cartera · Neto (exportada ${new Date().toLocaleDateString('es-AR')} ${hhmm()})`);
  if (op.pos) { L.push('', '## Posiciones');
    c.invPlat.forEach(p => { L.push(`### ${p.nombre}${p.vinc ? ' (vinculada)' : ''} · disponible ${money(p.cash)}`); p.ps.forEach(x => L.push(`- ${x.ticker} · ${x.clase} · ${nf0.format(x.cant)} u. · costo ${money(x.costo, x.moneda)} · precio ${money(x.precio, x.moneda)} (${x.precioFuente || 'manual'}, ${x.precioHora || 's/d'}) · valor ${money(x.cant * x.precio, x.moneda)}`)); }); }
  if (op.metas) { L.push('', '## Metas'); S.metas.forEach(m => L.push(`- ${m.nombre}: ${money(m.objetivo, m.moneda)}`)); }
  if (op.fin) L.push('', '## Finanzas', `- Líquido ${money(c.liquido)} · invertido ${money(c.invertido)} · deudas ${money(c.deudas)} · patrimonio ${money(c.neto)}`);
  L.push('', 'Analizá esta cartera con criterio crítico según las instrucciones del proyecto.');
  return L.join('\n');
}
function fCopiarClaude() {
  const op = { pos: true, metas: true, fin: true };
  const draw = (s) => { $('#nota', s).textContent = notaCartera(op); };
  hoja(cab('Consultor de inversiones', 'Elegí qué datos incluir en la nota') + `<div class="vbody"><div class="cpk"><label class="chk"><input type="checkbox" data-o="pos" checked><span>Posiciones y precios</span></label><label class="chk"><input type="checkbox" data-o="metas" checked><span>Metas</span></label><label class="chk"><input type="checkbox" data-o="fin" checked><span>Resumen de Finanzas</span></label></div>
    <pre id="nota" class="nota"></pre><p class="muted small">Se copia como texto. No se descarga ni se guarda nada.</p></div>
    <div class="actions vpie"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="button" id="cpGo">${IC.copiar || IC.ok} Copiar nota</button></div>`, (s) => {
    draw(s); $$('[data-o]', s).forEach(i => i.addEventListener('change', () => { op[i.dataset.o] = i.checked; draw(s); }));
    $('#cpGo', s).addEventListener('click', () => { try { navigator.clipboard?.writeText(notaCartera(op))?.catch(() => {}); } catch (_) {} cerrarHoja(); toast('Nota copiada · pegala en Claude'); });
  });
}
/* Radar: panorama informativo del mercado (no recomienda operaciones) */
const RADAR = { 'Acciones argentinas': ['GGAL', 'YPFD', 'PAMP', 'BMA', 'TXAR', 'CEPU', 'TGSU2', 'ALUA'], CEDEARs: ['SPY', 'QQQ', 'AAPL', 'NVDA', 'MELI', 'IBIT'], 'Bonos soberanos': ['AL30', 'GD30', 'AL35', 'GD35', 'AE38', 'GD41'] };
const RADAR_CL = { 'Acciones argentinas': 'Acción', CEDEARs: 'CEDEAR', 'Bonos soberanos': 'Bono' };
function radarListas() { const L = {}; for (const g in RADAR) { const mios = S.posiciones.filter(p => p.clase === RADAR_CL[g] && p.ticker).map(p => p.ticker); L[g] = [...new Set([...mios, ...RADAR[g]])]; } return L; }
async function radarCotizar() { const L = radarListas(), todos = Object.values(L).flat(); let i = 0;
  const uno = async () => { while (i < todos.length) { const t = todos[i++]; try { const q = await iolGet(`/api/v2/bCBA/Titulos/${encodeURIComponent(t)}/Cotizacion`); if (q && Number(q.ultimoPrecio) > 0) setMkt(t, q.ultimoPrecio, q.variacion != null ? Number(q.variacion) : null, Date.parse(q.fechaHora) || Date.now(), 'IOL', 'ARS'); } catch (_) {} } };
  await Promise.all([uno(), uno(), uno(), uno()]); S.radarTs = Date.now(); }
async function radarPublico(forzar) {
  if (!S) return; const R = S.radarPub || {}; if (!forzar && R.ts && Date.now() - R.ts < 6 * 3600e3) return; const out = { ts: Date.now() };
  const ad = (p) => http('https://api.argentinadatos.com/v1/finanzas/' + p).then(x => x.ok ? x.j : null).catch(() => null);
  const [rp, inf, pf, cau] = await Promise.all([ad('indices/riesgo-pais/ultimo'), ad('indices/inflacion'), ad('tasas/plazoFijo'), ad('cauciones/ars')]);
  if (rp && rp.valor) out.riesgo = { v: rp.valor, f: rp.fecha };
  if (Array.isArray(inf) && inf.length) { const u = inf[inf.length - 1], a12 = inf.slice(-12); out.inflacion = { v: u.valor, f: u.fecha, ia: a12.length === 12 ? (a12.reduce((m, x) => m * (1 + x.valor / 100), 1) - 1) * 100 : null }; }
  if (Array.isArray(pf) && pf.length) { const xs = pf.filter(x => x.tnaClientes > 0).sort((a, b) => b.tnaClientes - a.tnaClientes); out.pf = { mejor: xs[0] && { e: xs[0].entidad, t: xs[0].tnaClientes * 100 }, nacion: (() => { const n = pf.find(x => /naci[oó]n/i.test(x.entidad)); return n && { e: n.entidad, t: n.tnaClientes * 100 }; })() }; }
  if (Array.isArray(cau) && cau.length) { const c = cau.slice().sort((a, b) => a.plazo - b.plazo)[0]; out.caucion = { plazo: c.plazo, t: c.tasaActual, f: c.fechaOperacion }; }
  if (out.riesgo || out.inflacion || out.pf || out.caucion) { S.radarPub = { ...R, ...out }; guardar(); if (location.hash === '#oportunidades' || location.hash === '#radar') render(); }
}
document.addEventListener('toggle', (e) => { if (e.target && e.target.classList && e.target.classList.contains('dolc')) UI.dolAb = e.target.open; }, true);
function vOportPropio(v, c) {
  radarPublico(); const R = S.radarPub || {}, d = S.dolar && S.dolar.v || {}, mk = S.mkt || {}, L = radarListas();
  const nombreTk = (t) => (typeof CATALOGO !== 'undefined' && (CATALOGO.find(z => z[0] === t) || [])[1]) || '';
  const ind = (t, v2, sub) => `<div class="rd-i"><small>${t}</small><b>${v2}</b><span>${sub}</span></div>`;
  const pc = (x, dec = 1) => x == null ? '—' : x.toLocaleString('es-AR', { maximumFractionDigits: dec, minimumFractionDigits: dec }) + '%';
  const fila = (t, g) => { const r = mk[t], mio = S.posiciones.some(p => p.ticker === t);
    return `<div class="rd-f"><span class="rd-t"><b>${esc(t)}${mio ? '<i class="rd-mio">en tu cartera</i>' : ''}</b><small>${esc(nombreTk(t))}</small></span><span class="rd-v">${r ? `<b>${money(r.v)}</b><small>${r.var == null ? hm(r.ts) : `<em class="${r.var >= 0 ? 'st-ok' : 'st-neg'}">${r.var >= 0 ? '▲' : '▼'} ${Math.abs(r.var).toLocaleString('es-AR', { maximumFractionDigits: 2 })}%</em> · ${hm(r.ts)}`}</small>` : '<small>sin dato</small>'}</span></div>`; };
  const tot = S.posiciones.reduce((s2, p) => s2 + vArs(p), 0) || 1, top = S.posiciones.slice().sort((a, b) => vArs(b) - vArs(a))[0];
  const usdP = S.posiciones.filter(p => p.moneda === 'USD' || /d[oó]lar|cedear|cripto/i.test(p.expo || '') || ['CEDEAR', 'Cripto', 'Stablecoin'].includes(p.clase)).reduce((s2, p) => s2 + vArs(p), 0) / tot;
  const porCat = CAT_ORD.map(k => [k, S.posiciones.filter(p => catDe(p) === k).reduce((s2, p) => s2 + vArs(p), 0) / tot]).filter(z => z[1] > 0.005);
  const hayIol = S.plataformas.some(p => p.tipoCat === 'iol' && p.vinc);
  v.innerHTML = `${tabsRadar('radar')}${card(`<div class="ch"><h2>Indicadores de hoy</h2></div><div class="rd-g">
      ${ind('Dólar MEP', d.bolsa ? money(d.bolsa.venta) : '—', 'DolarApi')}${ind('Dólar CCL', d.contadoconliqui ? money(d.contadoconliqui.venta) : '—', 'DolarApi')}
      ${ind('Riesgo país', R.riesgo ? nf0.format(R.riesgo.v) + ' pb' : '—', R.riesgo ? 'al ' + fd(R.riesgo.f) : 'ArgentinaDatos')}
      ${ind('Inflación', R.inflacion ? pc(R.inflacion.v) + ' mensual' : '—', R.inflacion ? [R.inflacion.ia != null ? pc(R.inflacion.ia) + ' en 12 meses' : '', 'dato de ' + new Date(R.inflacion.f + 'T12:00').toLocaleDateString('es-AR', { month: 'long' })].filter(Boolean).join(' · ') : 'ArgentinaDatos')}
      ${ind('Plazo fijo', R.pf && R.pf.mejor ? pc(R.pf.mejor.t) + ' TNA' : '—', R.pf && R.pf.mejor ? 'mejor: ' + esc(R.pf.mejor.e.replace(/^Banco (de la |de |del )?/i, '')) : 'ArgentinaDatos')}
      ${ind('Caución en pesos', R.caucion ? pc(R.caucion.t) + ' TNA' : '—', R.caucion ? R.caucion.plazo + (R.caucion.plazo === 1 ? ' día' : ' días') : 'ArgentinaDatos')}
    </div><p class="muted small rd-n">Fuentes: DolarApi y ArgentinaDatos${R.ts ? ' · ' + hace(R.ts) : ''}. Información, no recomendación.</p>`)}
  ${!hayIol ? card(`<div class="cfg-why">${IC.info}<span>Las cotizaciones de acciones, CEDEARs y bonos se traen de IOL. Vinculá IOL en Inversiones para verlas acá.</span></div>`) : `<button type="button" class="nstrip ${S.radarTs && Date.now() - S.radarTs < 3 * 3600e3 ? 'ok' : 'w'} iolbar" id="rdIol">${IC.reloj}<span>${S.radarTs ? 'Cotizaciones de IOL ' + hace(S.radarTs) : 'Cotizaciones sin actualizar'}</span><b class="iolgo">Actualizar con IOL</b></button>`}
  ${Object.entries(L).map(([g, xs]) => card(`<details class="rd-gr" ${UI['rd' + g] === false ? '' : 'open'} data-rg="${esc(g)}"><summary><h2>${g}</h2><span class="chev">${IC.flecha}</span></summary><div class="rd-l">${xs.map(t => fila(t, g)).join('')}</div>${g === 'Bonos soberanos' ? '<p class="muted small">Precio cada 100 de valor nominal.</p>' : ''}</details>`)).join('')}
  ${card(`<h2>Diagnóstico de tu cartera</h2>${S.posiciones.length ? `<div class="rd-g">
      ${ind('Mayor posición', top ? pct(vArs(top) / tot, 0) : '—', top ? esc(top.ticker) : '')}
      ${ind('Atado al dólar', pct(usdP, 0), 'dólares, CEDEARs y cripto')}
      ${porCat.map(([k, x]) => ind(CAT_N[k], pct(x, 0), 'de lo invertido')).join('')}</div>
      <p class="muted small rd-n">${top && vArs(top) / tot > 0.35 ? (catDe(top) === 'fija' ? `Más de un tercio está en ${esc(top.ticker)}, un instrumento de renta fija: pesa mucho, pero su valor se mueve poco.` : `⚠ Más de un tercio está en ${esc(top.ticker)}: si cae, pesa mucho en tu patrimonio.`) : 'Calculado con tus datos y el valor de hoy.'}</p>` : '<p class="muted">Cargá tus inversiones para verlo.</p>'}`)}
  <section class="cia"><div class="cia-h"><span class="cia-ic">${IC.oportunidades || IC.analisis}</span><b>Consultor de inversiones</b></div><small>Preparás una nota con tus datos y la pegás en Claude para que la analice. No ejecuta operaciones.</small><button type="button" class="btn primary" id="cia">Consultar</button></section>`;
  $('#cia', v).addEventListener('click', fCopiarClaude);
  $('#rdIol', v)?.addEventListener('click', () => fActualizarIOL(false));
  $$('[data-rg]', v).forEach(dd => dd.addEventListener('toggle', () => { UI['rd' + dd.dataset.rg] = dd.open; }));
}


/* ================= 0.4.0: fotos diarias reales, Inversiones y Análisis de cartera como el prototipo ================= */
/* Una foto por día con valores reales (sin interpolar ni inventar): valor de hoy y capital aportado (costo + disponible). */
function fotoHoy() {
  if (!S || S.modo !== 'propio' || enSetup() || !S.posiciones) return; const c = calc._ult || calc(), d = hoyISO();
  const f = { d, val: Math.round(c.invertido), apor: Math.round(c.aportadoTotal), pl: {}, cat: {}, ps: {} };
  c.invPlat.forEach(p => { f.pl[p.id] = [Math.round(p.total), Math.round(p.aportado)]; });
  S.posiciones.forEach(p => { const k = catDe(p), a = f.cat[k] || [0, 0]; a[0] += vArs(p); a[1] += cArs(p); f.cat[k] = a; f.ps[p.id] = [Math.round(vArs(p)), Math.round(cArs(p))]; });
  for (const k in f.cat) f.cat[k] = f.cat[k].map(Math.round);
  S.fotos = S.fotos || []; const u = S.fotos[S.fotos.length - 1];
  if (u && u.d === d) S.fotos[S.fotos.length - 1] = f; else S.fotos.push(f);
  if (S.fotos.length > 1100) S.fotos.splice(0, S.fotos.length - 1100);
}
/* Serie diaria desde la primera foto: los días sin foto repiten el último valor registrado. */
function serieReal(sel = 'all') {
  const F = S.fotos || []; if (!F.length) return [];
  const get = (f) => sel === 'all' ? [f.val, f.apor] : sel.startsWith('pl:') ? f.pl[sel.slice(3)] : sel.startsWith('cat:') ? f.cat[sel.slice(4)] : sel.startsWith('ps:') ? f.ps[sel.slice(3)] : null;
  const out = []; let i = 0, ult = null; const hoy = hoyISO();
  for (let d = F[0].d; d <= hoy; d = diaMas(d, 1)) { while (i < F.length && F[i].d <= d) { ult = F[i]; i++; } const x = ult && get(ult); if (x) out.push({ d, val: x[0], apor: x[1], real: ult.d === d }); if (out.length > 1200) break; }
  return out;
}
const desdeSeg = () => (S.fotos && S.fotos[0]) ? fd(S.fotos[0].d) + '/' + S.fotos[0].d.slice(2, 4) : fd(hoyISO());

/* torta interactiva: tocar un sector o una fila lo selecciona */
function tortaSel(el, data, centro, sel, onPick) {
  fig(el, (e, W, H) => {
    const R = Math.min(W, H) / 2 - 6, r0 = R * 0.6, cx = W / 2, cy = H / 2, tot = data.reduce((s, d) => s + Math.max(0, d.v), 0) || 1;
    let a = -Math.PI / 2, h = '';
    const p = (ang, rr) => [cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)].map(n => n.toFixed(2)).join(' ');
    data.forEach((d, i) => { if (d.v <= 0) return; const frac = d.v / tot, a2 = a + frac * Math.PI * 2 - (frac < 0.999 ? 0.02 : 0.0001), L = a2 - a > Math.PI ? 1 : 0, on = sel == null || sel === i, Rr = sel === i ? R + 4 : R;
      h += `<path data-i="${i}" d="M${p(a, Rr)} A${Rr} ${Rr} 0 ${L} 1 ${p(a2, Rr)} L${p(a2, r0)} A${r0} ${r0} 0 ${L} 0 ${p(a, r0)}Z" fill="${d.c}" opacity="${on ? 1 : 0.28}" style="cursor:pointer"><title>${esc(d.k)}: ${mI(d.v)}</title></path>`; a = a2 + (frac < 0.999 ? 0.02 : 0.0001); });
    e.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(centro.join(' '))}">${h}<text x="${cx}" y="${cy - 4}" text-anchor="middle" class="dl">${esc(centro[0])}</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="dv">${esc(centro[1])}</text></svg>`;
    $('svg', e).addEventListener('click', (ev) => { const t = ev.target.closest('path[data-i]'); if (t) onPick(+t.dataset.i); });
  });
}
const leyenda = (data, sel, tot, attr = 'data-ley') => `<div class="ley">${data.map((d, i) => `<button type="button" class="ley-r ${sel === i ? 'lsel' : ''}" ${attr}="${i}"><i style="background:${d.c}"></i><span class="ley-k">${d.ico || ''}${esc(d.k)}</span><b>${mI(d.v)}</b><small>${pct(d.v / (tot || 1), 0)}</small></button>`).join('')}</div>`;
const COL_CAT = { fija: '#477DC4', mixta: '#48A8BD', variable: '#8068C7', cripto: '#C9733A', liquidez: '#9AA4B5', otros: '#5E6B85' };

/* ---------- Inversiones (como el prototipo, con datos reales) ---------- */
function vInversionesPropio(v, c) {
  fotoHoy();
  S.posiciones.forEach(x => { if (x.origen === 'manual' && x.clase !== 'FCI' && !x.precioFuente && !x.bxCuenta && !x.rinde && x.cant > 0 && Math.abs(x.precio * x.cant - x.costo) < 0.01) x.precioFuente = 'precio de compra'; });
  if (!FCI_LISTA && !UI.fciPedida && S.posiciones.some(x => x.clase === 'FCI' && x.fondo && !x.fciTipo)) { UI.fciPedida = true; cargarFCI().then(L => { let n = 0; S.posiciones.forEach(x => { const f = x.clase === 'FCI' && x.fondo && L.find(z => z.fondo === x.fondo); if (f && !x.fciTipo) { x.fciTipo = f.tipo; n++; } }); if (n) { guardar(); render(); } }); }
  const ser = serieReal(), p1 = ser.length > 1 ? periodo(ser, 30) : null, cash = c.invPlat.reduce((s, p) => s + p.cash, 0);
  const val = c.valPos, cost = c.costoInv, iolP = S.plataformas.find(p => p.tipoCat === 'iol' && p.vinc), viejo = !S.iolTs || Date.now() - S.iolTs > 24 * 3600e3, AV = avisosUI(alertas(c).filter(a => a.uni === 'inv'), 'inv');
  const porClase = {}; S.posiciones.forEach(p => { porClase[p.clase] = (porClase[p.clase] || 0) + vArs(p); });
  const clases = Object.entries(porClase).sort((a, b) => b[1] - a[1]);
  const ops = S.movs.filter(m => ['compra', 'venta'].includes(m.tipo) || m.aporte || m.retiro).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const cash1 = S.cuentas.find(x => x.plataforma), fin1 = finCuentas().find(x => x.moneda === 'ARS');
  UI.abiertos = UI.abiertos || new Set(); const ab = (k) => UI.abiertos.has(k) ? 'open' : '';
  const enUsd = (p) => (p.moneda === 'USD' || p.tipoCat === 'bingx') && S.mep;
  const chip = (p) => p.vinc || (p.tipoCat === 'bingx' && S.bxConn) ? `<i class="nv nv-v">${p.tipoCat === 'bingx' && S.bxConn && !S.bxConn.guardada ? 'Importada' : 'Vinculada'}</i>` : '';
  const fila = (x) => { const k = esc(sinTilde(x.ticker + ' ' + x.nombre + ' ' + x.clase + ' ' + (x.bxCuenta ? 'usdt bingx ' + (BX_CUENTAS[x.bxCuenta] || '') : '')));
    if (x.bxCuenta || x.rinde) { const base = x.rinde ? x.rinde.base : x.costo, nm = x.bxCuenta ? (BX_CUENTAS[x.bxCuenta] || x.nombre) : x.nombre;
      return `<div class="row ipos" data-k="${k}">${badge('₮', '#1F7A6B', 'sm')}<span class="rt"><b class="ell tkn">${esc(nm)}</b><small class="nmf">${x.rinde ? 'USDT estimado' : 'USDT'}</small></span><span class="rv"><b>${money(x.cant, 'USD')}</b><small class="pl-ars">≈ ${money(vArs(x))}</small>${resTxt(x.cant - base, base, 'USD')}</span></div>`; }
    const nm = x.ticker && x.ticker !== 'FCI' ? x.ticker : x.nombre, sinCot = x.precioFuente === 'precio de compra';
    const der = x.moneda === 'USD' ? `<b>${money(valorPos(x), 'USD')}</b><small class="pl-ars">≈ ${money(vArs(x))}</small>${resTxt(valorPos(x) - x.costo, x.costo, 'USD')}` : `<b>${money(vArs(x))}</b>${resTxt(vArs(x) - cArs(x), cArs(x))}`;
    return `<a class="row ipos" data-k="${k}" href="#activo-${x.id}">${badge(x.ticker && x.ticker !== 'FCI' ? x.ticker.slice(0, 4) : 'FCI', colorDe(plat(x.plat)?.nombre, true), 'sm')}<span class="rt"><b class="ell tkn">${esc(nm)}</b><small class="nmf">${esc(x.clase)}${nm !== x.nombre ? ' · ' + esc(x.nombre) : ''}</small>${sinCot ? '<small class="warn">Sin precio actual: muestra el de compra</small>' : ''}</span><span class="rv">${der}</span>${IC.flecha}</a>`; };
  const grupo = (p, cat, xs) => { const vv = xs.reduce((s, x) => s + vArs(x), 0), cc = xs.reduce((s, x) => s + cArs(x), 0), kk = p.id + ':' + cat;
    return `<details class="icat" data-ab="${kk}" ${ab(kk)}><summary><span class="ic-t"><b>${CAT_N[cat]}</b><small>${xs.length} ${xs.length === 1 ? 'activo' : 'activos'}</small></span><span class="ic-v"><b>${money(vv)}</b>${resTxt(vv - cc, cc)}</span><span class="chev">${IC.flecha}</span></summary><div class="list">${xs.map(fila).join('')}</div></details>`; };
  const plataforma = (p) => { const cats = CAT_ORD.map(k => [k, p.ps.filter(x => catDe(x) === k)]).filter(z => z[1].length), kk = 'pl:' + p.id;
    const tot = enUsd(p) ? `<b>${money(p.total / S.mep, 'USD')}</b><small class="pl-ars">≈ ${money(p.total)}</small>` : `<b>${mI(p.total)}</b>`;
    return `<details class="card pc ipl" data-ab="${kk}" ${ab(kk)}><summary><span class="ip-h">${platBadge(p)}<span class="ip-n"><b>${esc(p.nombre)} ${chip(p)}</b><small>${p.ps.length} ${p.ps.length === 1 ? 'activo' : 'activos'}</small></span><span class="ip-v">${tot}</span><span class="chev">${IC.flecha}</span></span>
      <span class="pl-grid"><span><small>Disponible</small><b>${enUsd(p) ? money(p.cash / S.mep, 'USD') : mI(p.cash)}</b></span><span><small>Aportado</small><b>${mI(p.aportado)}</b></span><span><small>Rendimiento</small><b class="${p.res >= 0 ? 'pos' : 'neg'}">${pct(p.costo ? p.res / p.costo : 0, 1, true)}</b></span><span><small>Aportado en el mes</small><b>${mI(p.aporteMes)}</b></span></span>
      ${p.ps.length ? distBar(p.ps) : ''}</summary>
      <div class="ip-body">${p.vinc && p.tipoCat === 'iol' ? `<button type="button" class="link desv" data-desv="${p.id}">Desvincular IOL</button>` : ''}${Math.abs(p.cash) > 0.5 ? `<div class="ip-disp"><span>Disponible sin invertir</span><b>${enUsd(p) ? money(p.cash / S.mep, 'USD') : money(p.cash)}</b><button type="button" class="btn xs" data-cdisp="${p.id}">Corregir</button></div>` : ''}
      ${cats.map(([k, xs]) => grupo(p, k, xs)).join('') || '<p class="muted small">Sin activos todavía.</p>'}<a class="link ip-ver" href="#plataforma-${p.id}">Ver ficha de ${esc(p.nombre)} ${IC.flecha}</a></div></details>`; };
  const barra = iolP ? `<button type="button" class="nstrip ${viejo ? 'w' : 'ok'} iolbar" id="iolAct">${IC.reloj}<span>${S.iolHora ? 'Precios de IOL: ' + S.iolHora + ' · ' + hace(S.iolTs) : 'Precios de IOL sin actualizar'}</span><b class="iolgo">${iolActiva() ? 'Actualizar' : 'Actualizar con IOL'}</b></button>` : AV.strip;
  const varTxt = p1 ? `<span class="iv-top"><b>${p1.g >= 0 ? '▲' : '▼'} ${pct(Math.abs(p1.r), 2)}</b><small>${ser.length > 30 ? 'último mes' : 'desde el ' + desdeSeg()}</small></span><span class="iv-amt">(${mI(p1.g, true)})</span><span class="fig spark" id="fSp"></span><small class="iv-note">rendimiento sin contar aportes</small>`
    : `<span class="iv-top"><b>${cost ? pct((val - cost) / cost, 2, true) : '—'}</b><small>sobre lo invertido</small></span><span class="iv-amt">(${mI(val - cost, true)})</span><small class="iv-note">La curva diaria arranca hoy: se arma con cada día que abras Neto.</small>`;
  v.innerHTML = `${tickerReal()}
  <section class="hero inv invh ${AV.chip ? 'conaviso' : ''}"><div class="hero-top"><span class="ht-l">Tenencia total<button class="ib-h" type="button" data-acc="infoinv" aria-label="Qué incluye la tenencia total">${IC.info}</button>${monToggle('h')}</span><span class="hero-tools">${AV.chip}${ojo()}</span></div>
    <a href="#analisis-cartera" class="hero-main" aria-label="Ver análisis de cartera"><span class="hero-amt">${mI(c.invertido)}</span>${IC.flecha}</a>
    <div class="invh-grid"><a class="invh-var" href="#analisis-cartera">${varTxt}</a>
      <div class="invh-acc"><button type="button" data-acc="transferencia" ${cash1 ? `data-destino="${cash1.id}"` : ''} ${fin1 ? `data-cuenta="${fin1.id}"` : ''}>${IC.aportar}<span>Aportar</span></button><button type="button" data-acc="transferencia" ${cash1 ? `data-cuenta="${cash1.id}"` : ''} ${fin1 ? `data-destino="${fin1.id}"` : ''}>${IC.retirar}<span>Retirar</span></button><button type="button" data-acc="inversion">${IC.invertir}<span>Operar</span></button><button type="button" data-acc="masinv">${IC.mas3}<span>Más</span></button></div></div></section>
  <div class="invsheet">
  ${barra}
  ${card(`<div class="ch"><h2>Para invertir ahora</h2><a class="link" href="#aportes">Aportes del mes ${IC.flecha}</a></div><b class="pia">${mI(cash)}</b><p class="muted small" style="margin:2px 0 10px">Disponible sin invertir dentro de tus plataformas. Ya cuenta como Inversiones.</p>
    <div class="pinp">${c.invPlat.map(p => `<a href="#plataforma-${p.id}">${platBadge(p, 'xs')}<span>${esc(p.nombre)}</span><b>${p.cc ? money(p.cc.saldo, p.cc.moneda) : '—'}</b></a>`).join('')}</div>`)}
  ${clases.length ? `<section class="expl"><h2>Explorá tu cartera</h2><div class="chips-x">${clases.map(([k, x]) => `<a class="chipx" href="#clase-${encodeURIComponent(k)}"><span class="cxi">${IC[ICLASE[k]] || IC.inversiones}</span><span><b>${esc(k)}</b><small>${pct(x / (c.valPos || 1), 0)}</small></span></a>`).join('')}</div></section>` : ''}
  ${S.posiciones.length > 3 ? `<label class="ibus"><input id="invBus" type="search" autocomplete="off" placeholder="Buscar por ticker (ej.: BCAHA, GGAL, USDT)"></label><p class="muted small" id="invBusNo" hidden>Ningún activo coincide con esa búsqueda.</p>` : ''}
  ${(() => { const sv = S.posiciones.filter(fciSinVinculo); return sv.length ? `<a class="nstrip w fv-strip" href="#activo-${sv[0].id}">${IC.info}<span>${sv.length === 1 ? esc(sv[0].ticker) + ' no se actualiza solo' : sv.length + ' fondos no se actualizan solos (' + sv.map(z => esc(z.ticker)).join(', ') + ')'}: falta vincularlo${sv.length === 1 ? '' : 's'} a su cuotaparte.</span><b class="iolgo">Vincular</b></a>` : ''; })()}
  
<h2 class="gh2">Tus plataformas</h2>
  ${c.invPlat.map(plataforma).join('')}
  <button type="button" class="btn addbig" id="ipAdd">${IC.plus} Agregar plataforma</button>
  ${ops.length ? card(`<h2>Historial de operaciones</h2><div class="list">${ops.slice(0, 3).map(movFila).join('')}</div>${verTodos('operaciones', 'Ver todas las operaciones')}`) : ''}
  </div>`;
  UI.flash = false; enlazarTicker();
  if (p1) spark($('#fSp'), p1.pts.map(p => p.val - p.apor - (p1.pts[0].val - p1.pts[0].apor)));
  $$('details[data-ab]', v).forEach(d => d.addEventListener('toggle', () => { if ($('#invBus', v)?.value.trim()) return; d.open ? UI.abiertos.add(d.dataset.ab) : UI.abiertos.delete(d.dataset.ab); }));
  $('#iolAct')?.addEventListener('click', () => fActualizarIOL(false)); $('#ipAdd').addEventListener('click', fAgregarPlataforma);
  $$('[data-desv]', v).forEach(b => b.addEventListener('click', () => fDesvincular(b.dataset.desv)));
  $$('[data-cdisp]', v).forEach(b => b.addEventListener('click', () => fCorregirDisponible(b.dataset.cdisp)));
  $('#invBus', v)?.addEventListener('input', (e) => { const q = sinTilde(e.target.value).trim().split(/\s+/).filter(Boolean); let n = 0;
    $$('.ipl', v).forEach(cd => { let k = 0; $$('.icat', cd).forEach(g => { let kg = 0; $$('.ipos', g).forEach(r => { const ok = q.every(w => (r.dataset.k || '').includes(w)); r.hidden = !ok; if (ok) kg++; }); g.hidden = q.length > 0 && kg === 0; g.open = q.length ? kg > 0 : UI.abiertos.has(g.dataset.ab); k += kg; });
      cd.hidden = q.length > 0 && k === 0; cd.open = q.length ? k > 0 : UI.abiertos.has(cd.dataset.ab); n += k; });
    $('#invBusNo', v).hidden = !q.length || n > 0; });
}

/* ---------- Análisis de cartera en 5 vistas ---------- */
const SLIDES = [['balance', 'Balance'], ['plataformas', 'Plataformas'], ['renta', 'Renta fija y variable'], ['composicion', 'Composición'], ['evolucion', 'Evolución']];
function vCarteraPropio(v, c) {
  fotoHoy();
  const A = UI.ac = UI.ac || { s: 'balance', bal: 'pl', pl: null, cat: null, crit: 'pl', path: [], evo: 'all', per: 'Todo' };
  const ps = S.posiciones.filter(p => vArs(p) > 0), val = ps.reduce((s, p) => s + vArs(p), 0), cost = ps.reduce((s, p) => s + cArs(p), 0), res = val - cost;
  const platsD = c.invPlat.filter(p => p.val > 0).map(p => ({ k: p.nombre, v: p.val, cst: p.costo, c: colorDe(p.nombre, true), id: p.id, ico: platBadge(p, 'xs') }));
  const catsD = CAT_ORD.map(k => { const xs = ps.filter(p => catDe(p) === k); return { k: CAT_N[k], id: k, v: xs.reduce((s, p) => s + vArs(p), 0), cst: xs.reduce((s, p) => s + cArs(p), 0), c: COL_CAT[k] }; }).filter(d => d.v > 0);
  const kpis = (vv, cc) => `<div class="ak"><div><small>Capital invertido</small><b>${mI(cc)}</b></div><div><small>Valuación actual</small><b>${mI(vv)}</b></div><div><small>Ganancia o pérdida</small><b class="${vv - cc >= 0 ? 'pos' : 'neg'}">${mI(vv - cc, true)}</b></div><div><small>Rendimiento</small><b class="${vv - cc >= 0 ? 'pos' : 'neg'}">${pct(cc ? (vv - cc) / cc : 0, 1, true)}</b></div></div>`;
  const lista = (xs) => `<div class="list">${xs.sort((a, b) => vArs(b) - vArs(a)).map(p => { const r = vArs(p) - cArs(p); return `<a class="row" href="#activo-${p.id}"><span class="rt"><b class="ell tkn">${esc(p.ticker && p.ticker !== 'FCI' ? p.ticker : p.nombre)}</b><small class="nmf">${esc(p.clase)} · ${esc(plat(p.plat)?.nombre || '')}</small></span><span class="rv"><b>${mI(vArs(p))}</b>${resTxt(r, cArs(p))}</span>${IC.flecha}</a>`; }).join('')}</div>`;
  const nav = `<div class="sl-nav" role="tablist">${SLIDES.map(([k, t], i) => `<button type="button" role="tab" data-sl="${k}" aria-selected="${A.s === k}"><i>${i + 1}</i>${t}</button>`).join('')}</div>`;
  const idx = SLIDES.findIndex(z => z[0] === A.s), pie = `<div class="sl-pie"><button type="button" class="btn sm" data-slm="-1" ${idx === 0 ? 'disabled' : ''}>‹ Anterior</button><span class="sl-dots">${SLIDES.map((z, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('')}</span><button type="button" class="btn sm" data-slm="1" ${idx === SLIDES.length - 1 ? 'disabled' : ''}>Siguiente ›</button></div>`;
  let body = '', after = () => {};
  if (!ps.length && A.s !== 'evolucion') body = card(`<div class="estvac">${IC.analisis}<span><b>Todavía no hay inversiones cargadas</b><small>Cargalas en Inversiones y acá vas a ver su composición.</small></span></div>`);
  else if (A.s === 'balance') {
    const D = A.bal === 'cat' ? catsD : platsD;
    body = card(`<h2>Balance general</h2>${kpis(val, cost)}
      <div class="seg2" role="group"><button type="button" data-bal="pl" aria-pressed="${A.bal === 'pl'}">Por plataforma</button><button type="button" data-bal="cat" aria-pressed="${A.bal === 'cat'}">Por categoría</button></div>
      <div class="fig torta" id="tB"></div>${leyenda(D, null, val)}<p class="muted small">No incluye lo disponible sin invertir (${mI(c.invPlat.reduce((s, p) => s + p.cash, 0))}). Valores de hoy.</p>`);
    after = () => tortaSel($('#tB'), D, ['Valuación', mI(val)], null, (i) => { if (A.bal === 'pl') { A.s = 'plataformas'; A.pl = D[i].id; } else { A.s = 'renta'; A.cat = D[i].id; } render(); });
  } else if (A.s === 'plataformas') {
    const si = platsD.findIndex(d => d.id === A.pl), selP = si >= 0 ? c.invPlat.find(p => p.id === A.pl) : null;
    let det = '';
    if (selP) { const cats = CAT_ORD.map(k => { const xs = selP.ps.filter(p => catDe(p) === k && vArs(p) > 0); return { k: CAT_N[k], v: xs.reduce((s, p) => s + vArs(p), 0), c: COL_CAT[k], xs }; }).filter(d => d.v > 0);
      det = `<div class="sl-det"><div class="sl-dh">${platBadge(selP)}<span><b>${esc(selP.nombre)}</b><small>${pct(selP.val / (val || 1), 0)} de tu cartera</small></span></div>${kpis(selP.val, selP.costo)}
        <div class="mini">${cats.map(d => `<div><span><i style="background:${d.c}"></i>${esc(d.k)}</span><b>${mI(d.v)}</b><span class="bar"><i style="width:${(d.v / (selP.val || 1) * 100).toFixed(1)}%;background:${d.c}"></i></span></div>`).join('')}</div>
        <details class="sl-ins"><summary>Ver ${selP.ps.length} ${selP.ps.length === 1 ? 'activo' : 'activos'} ${IC.flecha}</summary>${lista(selP.ps.filter(p => vArs(p) > 0))}</details>
        ${selP.cash > 0.5 ? `<p class="muted small">Además tiene ${mI(selP.cash)} disponibles sin invertir.</p>` : ''}<a class="link" href="#plataforma-${selP.id}">Ir a ${esc(selP.nombre)} ${IC.flecha}</a></div>`; }
    body = card(`<h2>Distribución por plataforma</h2><div class="fig torta" id="tP"></div>${leyenda(platsD, si >= 0 ? si : null, val)}${det || '<p class="muted small">Tocá una plataforma para ver su composición.</p>'}`);
    after = () => tortaSel($('#tP'), platsD, si >= 0 ? [platsD[si].k, mI(platsD[si].v)] : ['Plataformas', String(platsD.length)], si >= 0 ? si : null, (i) => { A.pl = A.pl === platsD[i].id ? null : platsD[i].id; render(); });
  } else if (A.s === 'renta') {
    const si = catsD.findIndex(d => d.id === A.cat), fv = (k) => catsD.filter(d => k.includes(d.id)).reduce((s, d) => s + d.v, 0);
    let det = '';
    if (si >= 0) { const d = catsD[si], xs = ps.filter(p => catDe(p) === d.id), porCl = {}; xs.forEach(p => { porCl[p.clase] = (porCl[p.clase] || 0) + vArs(p); });
      det = `<div class="sl-det"><div class="sl-dh"><span class="sq" style="background:${d.c}"></span><span><b>${esc(d.k)}</b><small>${pct(d.v / (val || 1), 0)} de tu cartera</small></span></div>${kpis(d.v, d.cst)}
        <div class="mini">${Object.entries(porCl).sort((a, b) => b[1] - a[1]).map(([k, x]) => `<div><span>${esc(k)}</span><b>${mI(x)}</b><span class="bar"><i style="width:${(x / (d.v || 1) * 100).toFixed(1)}%;background:${d.c}"></i></span></div>`).join('')}</div>
        <details class="sl-ins" open><summary>${xs.length} ${xs.length === 1 ? 'instrumento' : 'instrumentos'} ${IC.flecha}</summary>${lista(xs)}</details></div>`; }
    body = card(`<h2>Renta fija y renta variable</h2><div class="rf2"><div><small>Renta fija</small><b>${pct(fv(['fija']) / (val || 1), 0)}</b><span>${mI(fv(['fija']))}</span></div><div><small>Renta variable</small><b>${pct(fv(['variable']) / (val || 1), 0)}</b><span>${mI(fv(['variable']))}</span></div></div>
      <div class="fig torta" id="tR"></div>${leyenda(catsD, si >= 0 ? si : null, val)}
      <p class="muted small">Renta mixta, cripto y lo sin clasificar se muestran aparte para no mezclar conceptos. Cada clasificación sale del tipo de instrumento o de la categoría oficial del fondo; la podés corregir en la ficha del activo.</p>${det || '<p class="muted small">Tocá una categoría para ver qué tiene adentro.</p>'}`);
    after = () => tortaSel($('#tR'), catsD, si >= 0 ? [catsD[si].k, mI(catsD[si].v)] : ['Categorías', String(catsD.length)], si >= 0 ? si : null, (i) => { A.cat = A.cat === catsD[i].id ? null : catsD[i].id; render(); });
  } else if (A.s === 'composicion') {
    const NIV = { pl: ['plat', 'cat', 'clase', 'tk'], tipo: ['clase', 'tk'], tk: ['tk'], mon: ['mon', 'tk'], sector: [] };
    const nombreNiv = { plat: (p) => plat(p.plat)?.nombre || '—', cat: (p) => CAT_N[catDe(p)], clase: (p) => p.clase, tk: (p) => p.ticker && p.ticker !== 'FCI' ? p.ticker : p.nombre, mon: (p) => p.moneda === 'USD' ? 'Dólares' : /cedear/i.test(p.clase) ? 'Pesos (sigue al dólar)' : ['Cripto', 'Stablecoin'].includes(p.clase) ? 'Cripto' : 'Pesos' };
    const niv = NIV[A.crit] || NIV.pl, path = A.path.slice(0, Math.max(0, niv.length - 1));
    let xs = ps; path.forEach((val2, i) => { xs = xs.filter(p => nombreNiv[niv[i]](p) === val2); });
    const nivAct = niv[path.length], grupos = {}; xs.forEach(p => { const k = nombreNiv[nivAct] ? nombreNiv[nivAct](p) : '—'; (grupos[k] = grupos[k] || { k, v: 0, ids: [] }).v += vArs(p); grupos[k].ids.push(p.id); });
    const D = Object.values(grupos).sort((a, b) => b.v - a.v).map((g, i) => ({ ...g, c: nivAct === 'plat' ? colorDe(g.k, true) : nivAct === 'cat' ? COL_CAT[CAT_ORD.find(k => CAT_N[k] === g.k)] || PAL[i % PAL.length] : PAL[i % PAL.length] })), tot = xs.reduce((s, p) => s + vArs(p), 0);
    const migas = `<div class="migas"><button type="button" data-mg="0">Cartera total</button>${path.map((p, i) => `<span>›</span><button type="button" data-mg="${i + 1}">${esc(p)}</button>`).join('')}</div>`;
    body = card(`<h2>Composición detallada</h2><div class="crit">${[['pl', 'Plataforma'], ['tipo', 'Tipo de activo'], ['tk', 'Instrumento'], ['mon', 'Moneda'], ['sector', 'Sector']].map(([k, t]) => `<button type="button" data-crit="${k}" aria-pressed="${A.crit === k}">${t}</button>`).join('')}</div>
      ${A.crit === 'sector' ? '<div class="cfg-why">' + IC.info + '<span>Todavía no hay una fuente gratuita y confiable con el sector de cada activo, así que esta vista queda vacía en lugar de inventar datos.</span></div>' : `${migas}<div class="fig torta" id="tC"></div>${leyenda(D, null, tot)}<p class="muted small">${nivAct === 'tk' ? 'Tocá un instrumento para abrir su ficha.' : 'Tocá un sector de la torta o una fila para profundizar.'}</p>`}`);
    const pick = (i) => { const g = D[i]; if (!g) return; if (nivAct === 'tk') { if (g.ids.length === 1) location.hash = 'activo-' + g.ids[0]; return; } A.path = [...path, g.k]; render(); };
    after = () => { if (A.crit !== 'sector') tortaSel($('#tC'), D, [path.length ? path[path.length - 1] : 'Cartera', mI(tot)], null, pick); $$('[data-ley]', v).forEach(b => b.addEventListener('click', () => pick(+b.dataset.ley))); $$('[data-mg]', v).forEach(b => b.addEventListener('click', () => { A.path = path.slice(0, +b.dataset.mg); render(); })); $$('[data-crit]', v).forEach(b => b.addEventListener('click', () => { A.crit = b.dataset.crit; A.path = []; render(); })); };
  } else if (A.s === 'evolucion') {
    const opts = [['all', 'Cartera completa'], ...c.invPlat.map(p => ['pl:' + p.id, p.nombre]), ...CAT_ORD.filter(k => catsD.some(d => d.id === k)).map(k => ['cat:' + k, CAT_N[k]]), ...S.posiciones.map(p => ['ps:' + p.id, (p.ticker && p.ticker !== 'FCI' ? p.ticker : p.nombre)])];
    if (!opts.some(o => o[0] === A.evo)) A.evo = 'all';
    const ser = serieReal(A.evo), PERS = { '1S': 7, '1M': 30, '3M': 91, '6M': 182, Todo: 1e9 }, n = PERS[A.per] || 1e9;
    const pr = ser.length > 1 ? periodo(ser, n) : null, kc = pr && pr.g >= 0 ? 'pos' : 'neg', u = ser[ser.length - 1];
    const ultF = (S.fotos || []).slice(-1)[0];
    body = card(`<h2>Evolución</h2><label class="evo-sel">Ver<select id="evoSel">${opts.map(([k, t]) => `<option value="${k}" ${k === A.evo ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      ${pr ? `<div class="evo-h"><div><b class="evo-pct ${kc}">${pct(pr.r, 2, true)}</b><span class="evo-sub"><span class="evo-chip ${kc}">${pr.g >= 0 ? '▲' : '▼'} ${mI(pr.g, true)}</span><span class="muted">${A.per === 'Todo' ? 'desde el ' + fd(pr.desde) : PER[A.per] ? PER[A.per][1] : ''}</span></span></div></div>
        <p class="muted small evo-lbl">Rendimiento sin contar el dinero que aportaste (los aportes y retiros se descuentan).</p><div class="fig evo" id="fEvo"></div>
        <div class="evo-foot"><div class="persel" role="group">${Object.keys(PERS).map(k => `<button type="button" data-per2="${k}" aria-pressed="${k === A.per}">${k}</button>`).join('')}</div><div class="legend"><span><i class="dot" style="background:#8068C7"></i>Valuación</span><span><i class="dash"></i>${A.evo.startsWith('ps:') ? 'Costo' : 'Capital aportado'}</span></div></div>
        <dl class="dl"><dt>Valor al inicio</dt><dd>${mI(pr.V0)}</dd><dt>Valor hoy</dt><dd>${mI(pr.V1)}</dd><dt>Aportes netos del período</dt><dd>${mI(pr.A, true)}</dd><dt>Variación por mercado</dt><dd class="${kc}">${mI(pr.g, true)}</dd></dl>`
      : `<div class="estvac">${IC.analisis}<span><b>Seguimiento desde el ${desdeSeg()}</b><small>Neto guarda una foto real de tu cartera cada día que la abrís. Con dos días ya vas a ver la curva; no se completan días hacia atrás con datos inventados.${u ? ' Valor de hoy: ' + mI(u.val) + '.' : ''}</small></span></div>`}
      <p class="muted small">Seguimiento desde el ${desdeSeg()} · última foto ${ultF ? fd(ultF.d) : '—'}${(S.fotos || []).length > 1 ? ' · los días sin foto repiten el último valor registrado' : ''}.</p>`);
    after = () => { if (pr) areaEvo($('#fEvo'), pr.pts); $('#evoSel', v).addEventListener('change', (e) => { A.evo = e.target.value; render(); }); $$('[data-per2]', v).forEach(b => b.addEventListener('click', () => { A.per = b.dataset.per2; render(); })); };
  }
  v.innerHTML = `${tabsAnalisis('cartera')}${nav}<div class="sl-body" id="slBody">${body}</div>${pie}`;
  after();
  if (A.s !== 'composicion') $$('[data-ley]', v).forEach(b => b.addEventListener('click', () => { const i = +b.dataset.ley;
    if (A.s === 'balance') { const D = A.bal === 'cat' ? catsD : platsD; if (A.bal === 'pl') { A.s = 'plataformas'; A.pl = D[i].id; } else { A.s = 'renta'; A.cat = D[i].id; } }
    else if (A.s === 'plataformas') A.pl = A.pl === platsD[i].id ? null : platsD[i].id; else if (A.s === 'renta') A.cat = A.cat === catsD[i].id ? null : catsD[i].id; render(); }));
  $$('[data-sl]', v).forEach(b => b.addEventListener('click', () => { A.s = b.dataset.sl; render(); }));
  $$('[data-slm]', v).forEach(b => b.addEventListener('click', () => { const j = idx + (+b.dataset.slm); if (SLIDES[j]) { A.s = SLIDES[j][0]; render(); window.scrollTo(0, 0); } }));
  $$('[data-bal]', v).forEach(b => b.addEventListener('click', () => { A.bal = b.dataset.bal; render(); }));
  $(`[data-sl="${A.s}"]`, v)?.scrollIntoView({ block: 'nearest', inline: 'center' });
  const sb = $('#slBody', v); let x0 = null, y0 = null;
  sb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  sb.addEventListener('touchend', (e) => { if (x0 == null || e.target.closest('.fig.evo,.migas,.crit,.sl-nav')) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) { const j = idx + (dx < 0 ? 1 : -1); if (SLIDES[j]) { A.s = SLIDES[j][0]; render(); } } });
}

/* ---------- Finanzas: convertir capital inicial en ingreso (reclasificación, no mueve plata) ---------- */
const mesAlta = () => S.altaMes || (S.altaMes = [hoyISO().slice(0, 7), ...S.movs.map(m => String(m.fecha).slice(0, 7))].sort()[0]);
const reclasDe = (cid) => S.movs.filter(m => m.reclasif && m.cuenta === cid).reduce((s, m) => s + m.importe, 0);
function fReclasificar(d = {}) {
  const cs = finCuentas().filter(x => x.saldo > 0); if (!cs.length) { toast('No hay cuentas con saldo para reclasificar'); return; }
  const ref = (c0) => (c0.capIni != null ? c0.capIni : c0.saldo) - reclasDe(c0.id);
  const c00 = cs.find(x => x.id === d.cuenta) || cs.find(x => x.moneda === 'ARS') || cs[0];
  const f = form({ titulo: 'Convertir capital inicial en ingreso', sub: 'Reclasificación: no mueve plata', fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Tomás una parte de la plata que ya tenías y la contás como ingreso del mes (por ejemplo, el aguinaldo) para empezar a medir tus gastos. <b>El saldo de la cuenta no cambia</b> y tu patrimonio tampoco.</span></div>
      <label>Cuenta donde está ese capital<select name="cuenta" data-redraw>${cs.map(x => `<option value="${x.id}" ${x.id === c00.id ? 'selected' : ''}>${esc(nombreDe(x.id))} · ${money(x.saldo, x.moneda)}</option>`).join('')}</select></label>
      <p class="muted small rc-ref"></p>
      <div class="two"><label>Cómo lo indicás<select name="modo" data-redraw><option value="imp">Importe</option><option value="pct">Porcentaje</option></select></label><label><span class="rc-lab">Importe</span><input name="val" inputmode="decimal" placeholder="0"></label></div>
      <label>Tipo de ingreso<select name="sub"><option>Aguinaldo</option><option>Sueldo</option><option>Extraordinario</option><option>Otro</option></select></label>${fechaCampo()}`,
    validar: (x) => { const c0 = cuenta(x.cuenta), r = ref(c0), imp = x.modo === 'pct' ? r * num(x.val) / 100 : num(x.val); return !(imp > 0) ? [{ t: 'Ingresá un importe o porcentaje mayor a cero.' }] : imp > r + 0.005 ? [{ t: `No puede superar el capital inicial que queda: ${money(r, c0.moneda)}.` }] : []; },
    efecto: (x) => { const c0 = cuenta(x.cuenta), r = ref(c0), imp = x.modo === 'pct' ? r * num(x.val) / 100 : num(x.val); return imp > 0 ? `ingresos del mes <b>+${money(toArs(imp, c0.moneda))}</b> (${esc(x.sub)}) · saldo de ${esc(nombreDe(c0.id))} sin cambios: ${money(c0.saldo, c0.moneda)} · capital inicial de referencia ${money(r, c0.moneda)} → ${money(r - imp, c0.moneda)}` : ''; },
    aplicar: (x) => { const c0 = cuenta(x.cuenta), r = ref(c0), imp = Math.round((x.modo === 'pct' ? r * num(x.val) / 100 : num(x.val)) * 100) / 100;
      if (c0.capIni == null) c0.capIni = c0.saldo;
      const m = { id: nuevoId(), fecha: x.fecha, tipo: 'ingreso', sub: x.sub, desc: x.sub + ' · capital inicial', importe: imp, moneda: c0.moneda, cuenta: c0.id, reclasif: true }; S.movs.push(m);
      return { id: m.id, titulo: 'Capital inicial reclasificado', efecto: `${money(imp, c0.moneda)} cuentan como ingreso (${esc(x.sub)}). El saldo de la cuenta no cambió.` }; } });
  f._redraw = (x) => { const c0 = cuenta(x.cuenta); $('.rc-ref', f).textContent = `Capital inicial de referencia: ${money(ref(c0), c0.moneda)}${c0.capIni == null ? ' (el saldo actual de la cuenta)' : ''}.`; $('.rc-lab', f).textContent = x.modo === 'pct' ? 'Porcentaje (%)' : 'Importe'; };
  f._redraw(Object.fromEntries(new FormData(f)));
}


/* ================= 0.5.0: Aprendé · centro de educación financiera ================= */
IC.libro = I('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>');
IC.marca = I('<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>');
IC.check = I('<path d="M20 6 9 17l-5-5"/>');
const tabsRadar = (k) => `<div class="tabs2" role="tablist"><a role="tab" href="#oportunidades" aria-selected="${k === 'radar'}">${IC.oportunidades}Radar</a><a role="tab" href="#aprende" aria-selected="${k === 'aprende'}">${IC.libro}Aprendé</a></div>`;
const aprEst = () => (S.aprEdu && S.aprEdu.est) ? S.aprEdu : (S.aprEdu = { est: {}, guard: {} });
const aprT = (id) => APR.find(x => x.id === id), aprEje = (k) => APR_EJES.find(x => x.k === k);
const EST_N = { pend: 'Pendiente', curso: 'En curso', hecho: 'Completado' };
const estDe = (id) => aprEst().est[id] || 'pend';
const nivChip = (n) => `<i class="apn n${n}">${APR_NIV[n]}</i>`;
const estIco = (id) => { const e = estDe(id); return e === 'hecho' ? `<span class="ape ok" title="Completado">${IC.check}</span>` : e === 'curso' ? '<span class="ape cu" title="En curso"></span>' : '<span class="ape" title="Pendiente"></span>'; };
const aprTexto = (x) => sinTilde([x.t, x.r, x.g || '', ...(x.s || []).flat(), x.ej || ''].join(' ').replace(/<[^>]+>/g, ''));
function aprSugerencias() {
  const out = [], add = (id, por) => { if (aprT(id) && !out.some(o => o[0] === id)) out.push([id, por]); };
  const cl = new Set(S.posiciones.map(p => p.clase));
  if (cl.has('CEDEAR')) { add('cedears', 'Tenés CEDEARs'); if (S.posiciones.some(p => p.clase === 'CEDEAR' && /^(SPY|QQQ|IBIT|ETHA|EEM|EWZ|DIA|IWM|XL.|GLD|SLV|ARKK|ACWI|VEA|VIG)$/.test(p.ticker))) add('etf', 'Tenés CEDEARs de ETF'); }
  S.posiciones.filter(p => p.clase === 'FCI').forEach(p => { const k = catDe(p); add('fci', 'Tenés fondos comunes'); if (/money/i.test(p.fciTipo || '') || p.ticker === 'IOLCAMA') add('fcimm', p.ticker + ' es money market'); else if (k === 'mixta') add('fcimix', p.ticker + ' es de renta mixta'); else if (k === 'fija') add('fcirf', p.ticker + ' es de renta fija'); });
  if (cl.has('Acción')) { add('acciones', 'Tenés acciones'); add('per', 'Para analizar tus acciones'); }
  if (cl.has('Bono') || cl.has('ON')) { add('tir', 'Tenés bonos u ON'); add('duration', 'Tenés bonos u ON'); if (cl.has('ON')) add('evalon', 'Tenés obligaciones negociables'); }
  if (cl.has('Stablecoin') || S.plataformas.some(p => p.tipoCat === 'bingx')) add('stablecoins', 'Usás BingX');
  if (cl.has('Cripto') || S.posiciones.some(p => p.ticker === 'IBIT')) add('bitcoin', 'Tenés exposición a bitcoin');
  if (S.posiciones.length) add('concentra', 'Para revisar tu cartera');
  return out.slice(0, 6);
}
const temaFila = (x, extra = '') => `<a class="apr-f" href="#aprende-t-${x.id}">${estIco(x.id)}<span class="apr-ft"><b>${esc(x.t)}</b><small>${esc(x.r)}</small>${extra}</span><span class="apr-fr">${nivChip(x.n)}${aprEst().guard[x.id] ? `<span class="apg">${IC.marca}</span>` : ''}</span></a>`;
function vAprende(v) {
  const A = aprEst(), tot = APR.length, hechos = APR.filter(x => estDe(x.id) === 'hecho').length, curso = APR.filter(x => estDe(x.id) === 'curso'), guard = APR.filter(x => A.guard[x.id]);
  const sug = aprSugerencias(), q = UI.aq || '';
  const ejes = APR_EJES.map(e => { const xs = APR.filter(x => x.e === e.k), h = xs.filter(x => estDe(x.id) === 'hecho').length, ns = [...new Set(xs.map(x => x.n))].sort();
    return `<a class="apr-eje" href="#aprende-eje-${e.k}" style="--ec:${e.col}"><span class="apr-ei">${IC[e.ic] || IC.info}</span><span class="apr-et"><b>${esc(e.t)}</b><small>${esc(e.d)}</small><span class="apr-em">${xs.length} temas · ${ns.map(n => APR_NIV[n]).join(', ')}</span><span class="apr-bar"><i style="width:${(h / xs.length * 100).toFixed(0)}%"></i></span></span>${IC.flecha}</a>`; }).join('');
  const dest = ['interes', 'cedears', 'fcimm', 'tir'].map(aprT).filter(Boolean);
  v.innerHTML = `${tabsRadar('aprende')}
  <section class="card apr-intro"><b>Aprendé a entender tu plata</b><p>Conceptos, fichas de instrumentos y herramientas de análisis, de lo básico a lo avanzado, con enlaces a fuentes confiables para profundizar.</p><small>Contenido educativo, revisado en ${APR_REV}. No es una recomendación de inversión.</small></section>
  <label class="ibus apr-bus">${IC.lupa || ''}<input id="aprQ" type="search" autocomplete="off" placeholder="Buscar un concepto o instrumento (ej.: TIR, CEDEAR)" value="${esc(q)}"></label>
  <div id="aprRes"></div>
  <div id="aprHome">
  ${card(`<div class="ch"><h2>Tu progreso</h2><span class="muted small">${hechos} de ${tot}</span></div><div class="apr-prog"><i style="width:${(hechos / tot * 100).toFixed(1)}%"></i></div>
    <div class="apr-pk"><span><b>${hechos}</b><small>Completados</small></span><span><b>${curso.length}</b><small>En curso</small></span><span><b>${guard.length}</b><small>Guardados</small></span><span><b>${tot - hechos - curso.length}</b><small>Pendientes</small></span></div>
    ${curso.length ? `<p class="apr-sub">Seguí con</p><div class="list">${curso.slice(0, 3).map(x => temaFila(x)).join('')}</div>` : ''}
    ${guard.length ? `<details class="sl-ins"><summary>Guardados para después (${guard.length}) ${IC.flecha}</summary><div class="list">${guard.map(x => temaFila(x)).join('')}</div></details>` : ''}`)}
  ${sug.length ? card(`<h2>Para tu cartera</h2><p class="muted small" style="margin:2px 0 8px">Sugerencias educativas según lo que tenés cargado en Neto. No son recomendaciones de compra o venta.</p><div class="list">${sug.map(([id, por]) => temaFila(aprT(id), `<em class="apr-por">${esc(por)}</em>`)).join('')}</div>`) : ''}
  <h2 class="gh2">Ejes temáticos</h2><div class="apr-ejes">${ejes}</div>
  ${card(`<h2>Para empezar</h2><div class="list">${dest.map(x => temaFila(x)).join('')}</div>`)}
  <a class="card apr-fu" href="#aprende-fuentes"><span class="apr-ei" style="--ec:#5E6B85">${IC.libro}</span><span><b>Fuentes para profundizar</b><small>${Object.keys(APR_FUENTES).length} sitios verificados: organismos oficiales, datos y divulgadores.</small></span>${IC.flecha}</a>
  </div>`;
  const inp = $('#aprQ', v), res = $('#aprRes', v), home = $('#aprHome', v);
  const pintar = () => { const t = sinTilde(inp.value).trim(); UI.aq = inp.value; if (t.length < 2) { res.innerHTML = ''; home.hidden = false; return; } const ws = t.split(/\s+/);
    const ini = (txt, w) => (' ' + txt.replace(/[^a-z0-9ñ]+/g, ' ')).includes(' ' + w); const xs = APR.map(x => { const tt = sinTilde(x.t); const s0 = ws.every(w => ini(tt, w)) ? 0 : ws.every(w => ini(aprTexto(x), w)) ? 1 : 9; return [s0, x]; }).filter(z => z[0] < 9).sort((a, b) => a[0] - b[0]).map(z => z[1]);
    home.hidden = true; res.innerHTML = card(`<h2>${xs.length ? xs.length + ' resultado' + (xs.length === 1 ? '' : 's') : 'Sin resultados'}</h2>${xs.length ? `<div class="list">${xs.slice(0, 25).map(x => temaFila(x, `<em class="apr-por">${esc(aprEje(x.e).t)}${x.g ? ' · ' + esc(x.g) : ''}</em>`)).join('')}</div>` : '<p class="muted">Probá con otra palabra, por ejemplo «bono», «inflación» o «dividendos».</p>'}`); };
  inp.addEventListener('input', pintar); if (q) pintar();
}
function vAprendeEje(v, k) {
  const e = aprEje(k); if (!e) return nf(v); const xs = APR.filter(x => x.e === k), h = xs.filter(x => estDe(x.id) === 'hecho').length, f = UI.anv || 0;
  const vis = xs.filter(x => !f || x.n === f), grupos = [...new Set(vis.map(x => x.g || ''))];
  v.innerHTML = `${tabsRadar('aprende')}
  <section class="card apr-eh" style="--ec:${e.col}"><span class="apr-ei">${IC[e.ic] || IC.info}</span><span><b>${esc(e.t)}</b><small>${esc(e.d)}</small><span class="apr-em">${h} de ${xs.length} completados</span><span class="apr-bar"><i style="width:${(h / xs.length * 100).toFixed(0)}%"></i></span></span></section>
  <div class="crit apr-niv">${[[0, 'Todos'], [1, 'Inicial'], [2, 'Intermedio'], [3, 'Avanzado']].map(([n, t]) => `<button type="button" data-anv="${n}" aria-pressed="${f === n}">${t}</button>`).join('')}</div>
  ${grupos.map(g => { const gx = vis.filter(x => (x.g || '') === g); return g ? `<details class="card apr-g" ${UI['ag' + g] === false ? '' : 'open'} data-ag="${esc(g)}"><summary><b>${esc(g)}</b><small>${gx.length}</small><span class="chev">${IC.flecha}</span></summary><div class="list">${gx.map(x => temaFila(x)).join('')}</div></details>` : card(`<div class="list">${gx.map(x => temaFila(x)).join('')}</div>`); }).join('') || card('<p class="muted">No hay temas de ese nivel en este eje.</p>')}`;
  $$('[data-anv]', v).forEach(b => b.addEventListener('click', () => { UI.anv = +b.dataset.anv; render(); }));
  $$('[data-ag]', v).forEach(d => d.addEventListener('toggle', () => { UI['ag' + d.dataset.ag] = d.open; }));
}
const fuenteCard = (k) => { const f = APR_FUENTES[k]; if (!f) return ''; return `<a class="apr-src" href="${esc(f.u)}" target="_blank" rel="noopener noreferrer" data-ext><span class="apr-st"><b>${esc(f.n)}</b><small>${esc(f.d)}</small><span class="apr-sm"><i>${esc(f.org)}</i><i>${esc(f.info)}</i><i>Nivel: ${esc(f.niv)}</i></span></span><span class="apr-sx">${IC.flecha}</span></a>`; };
function vAprendeTema(v, id) {
  const x = aprT(id); if (!x) return nf(v); const e = aprEje(x.e), A = aprEst(), es = estDe(id);
  if (es === 'pend' && !UI.aprVisto?.[id]) { (UI.aprVisto = UI.aprVisto || {})[id] = 1; }
  const her = APR.filter(z => z.e === x.e), i = her.indexOf(x), ant = her[i - 1], sig = her[i + 1];
  const mias = (x.rel || []).length ? S.posiciones.filter(p => x.rel.includes(p.clase)) : [];
  const SOLO = { fcimm: (p) => /money/i.test(p.fciTipo || '') || p.ticker === 'IOLCAMA', fcimix: (p) => catDe(p) === 'mixta', fcirf: (p) => catDe(p) === 'fija' && !/money/i.test(p.fciTipo || '') && p.ticker !== 'IOLCAMA', fcirv: (p) => catDe(p) === 'variable' };
  const mias2 = SOLO[id] ? mias.filter(SOLO[id]) : mias;
  v.innerHTML = `${tabsRadar('aprende')}
  <section class="card apr-th" style="--ec:${e.col}"><div class="apr-tm"><a href="#aprende-eje-${e.k}" class="apr-ejl">${esc(e.t)}${x.g ? ' · ' + esc(x.g) : ''}</a>${nivChip(x.n)}<i class="apt">${esc(x.tipo)}</i></div><h2>${esc(x.t)}</h2>
    <div class="apr-res"><small>En pocas palabras</small><p>${x.r}</p></div>
    <div class="apr-est"><div class="seg2" role="group">${['pend', 'curso', 'hecho'].map(k => `<button type="button" data-est="${k}" aria-pressed="${es === k}">${EST_N[k]}</button>`).join('')}</div><button type="button" class="btn xs apr-gd ${A.guard[id] ? 'on2' : ''}" id="aprG">${IC.marca}${A.guard[id] ? 'Guardado' : 'Guardar'}</button></div></section>
  ${mias2.length ? `<div class="nstrip ok apr-mia">${IC.info}<span>En tu cartera: ${mias2.map(p => `<a href="#activo-${p.id}">${esc(p.ticker && p.ticker !== 'FCI' ? p.ticker : p.nombre)}</a>`).join(', ')}. Esto es material educativo, no una recomendación sobre esas posiciones.</span></div>` : ''}
  ${card(`${x.s.map(([h, t], j) => `<details class="apr-s" ${j < 2 ? 'open' : ''}><summary><b>${esc(h)}</b><span class="chev">${IC.flecha}</span></summary><p>${t}</p></details>`).join('')}`)}
  ${x.ej ? `<section class="card apr-ej"><small>Ejemplo</small><p>${x.ej}</p><span class="muted small">Números ilustrativos, no son datos actuales de mercado.</span></section>` : ''}
  ${x.av ? `<div class="nstrip w apr-av">${IC.info}<span>${x.av}</span></div>` : ''}
  ${(x.f || []).length ? card(`<h2>Para profundizar</h2><div class="apr-srcs">${x.f.map(fuenteCard).join('')}</div><p class="muted small">Los enlaces abren sitios externos a Neto. Los divulgadores son recursos educativos: contrastá lo que dicen con fuentes oficiales.</p>`) : ''}
  <p class="muted small apr-rev">${x.tipo === 'Concepto' ? 'Definición general' : x.tipo === 'Mercado' ? 'Contexto de mercado: las condiciones cambian, verificá los datos del día' : x.tipo} · revisado en ${APR_REV}. Aprender un concepto no reemplaza evaluar los riesgos de cada inversión.</p>
  <div class="sl-pie">${ant ? `<a class="btn sm" href="#aprende-t-${ant.id}">‹ ${esc(ant.t.length > 18 ? ant.t.slice(0, 17) + '…' : ant.t)}</a>` : '<span></span>'}${sig ? `<a class="btn sm" href="#aprende-t-${sig.id}">${esc(sig.t.length > 18 ? sig.t.slice(0, 17) + '…' : sig.t)} ›</a>` : '<span></span>'}</div>`;
  $$('[data-est]', v).forEach(b => b.addEventListener('click', () => { const k = b.dataset.est; if (k === 'pend') delete aprEst().est[id]; else aprEst().est[id] = k; guardar(); render(); if (k === 'hecho') toast('¡Tema completado!'); }));
  $('#aprG', v).addEventListener('click', () => { const g = aprEst().guard; if (g[id]) delete g[id]; else g[id] = 1; guardar(); render(); });
}
function vAprendeFuentes(v) {
  const G = [['Oficial', 'Organismos oficiales y mercado', 'Para normativa, documentación de instrumentos y datos. Priorizalas ante cualquier duda.'], ['Datos abiertos', 'Datos', ''], ['Emisor', 'Documentación de emisores y administradores', 'Lo que publica quien emite o administra el instrumento.'], ['Internacional', 'Fuentes internacionales', 'La mayoría en inglés.'], ['Divulgación', 'Educación y divulgación', 'Divulgadores y academias: útiles para aprender, pero no son autoridades incuestionables. Pueden tener opiniones, cursos pagos o conflictos de interés; contrastá con fuentes oficiales.']];
  v.innerHTML = `${tabsRadar('aprende')}${G.map(([org, t, d]) => { const ks = Object.keys(APR_FUENTES).filter(k => APR_FUENTES[k].org === org); return ks.length ? card(`<h2>${t}</h2>${d ? `<p class="muted small" style="margin:2px 0 8px">${d}</p>` : ''}<div class="apr-srcs">${ks.map(fuenteCard).join('')}</div>`) : ''; }).join('')}
  <p class="muted small apr-rev">Enlaces verificados en ${APR_REV}. Si alguno deja de funcionar, avisanos para actualizarlo.</p>`;
}
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-ext]'); if (!a) return; if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) { e.preventDefault(); location.href = a.href; } });

/* ================= VERSIÓN REAL: fuentes de datos y conexión con IOL ================= */
const http = async (url, opt = {}) => { const r = await fetch(url, opt); let j = null; try { j = await r.json(); } catch (_) {} return { ok: r.ok, status: r.status, j }; };
const ahoraTxt = () => new Date().toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
const fFecha = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').slice(0, 10)); if (m) return m[3] + '/' + m[2]; const d = new Date(s); return isFinite(d) ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }) : String(s || ''); };
const hace = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} días`; };

/* ---------- dólar del día: DolarApi (sin cuenta) ---------- */
const CASAS = [['oficial', 'Oficial'], ['bolsa', 'MEP'], ['contadoconliqui', 'CCL'], ['blue', 'Blue']];
const refDolar = () => (S.prefs && S.prefs.dolarRef) || 'bolsa';
/* 0.5.2: el dólar de referencia se valida. Orden: MEP calculado con IOL (AL30/AL30D) si es de las últimas 36 h;
   si no, DolarApi solo si compra y venta están cerca (≤ 3%) y no salta más de 8% contra el último dato bueno; si no, el último dato bueno. */
function elegirMep() {
  const k = refDolar(), d = S.dolar && S.dolar.v && S.dolar.v[k], prev = S.mepOk && S.mepOk.v;
  if (k === 'bolsa' && S.mepIol && Date.now() - S.mepIol.ts < 36 * 3600e3) { S.mep = S.mepIol.v; S.mepFuente = { n: 'IOL (AL30 / AL30D)', h: S.mepIol.hora, ok: true }; S.mepOk = { v: S.mep, ts: Date.now() }; return; }
  if (d && d.venta > 0) {
    const brecha = d.compra > 0 ? d.venta / d.compra - 1 : 0, salto = prev ? Math.abs(d.venta / prev - 1) : 0;
    if (brecha <= 0.03 && (!prev || salto <= 0.08 || (S.mepOk && Date.now() - S.mepOk.ts > 5 * 864e5))) { S.mep = d.venta; S.mepFuente = { n: 'DolarApi', h: S.dolar.hora, ok: true }; S.mepOk = { v: d.venta, ts: Date.now() }; return; }
    S.mepFuente = { n: 'último dato confiable', h: S.dolar.hora, ok: false, motivo: brecha > 0.03 ? `DolarApi informó compra ${money(d.compra)} y venta ${money(d.venta)}: una diferencia de ${pct(brecha, 0)} que no es real` : `DolarApi informó ${money(d.venta)}, un salto de ${pct(salto, 0)} contra el último dato` };
    if (prev) S.mep = prev; else if (d.compra > 0) S.mep = d.compra;
  }
}
async function actualizarDolar(forzar) {
  if (!S) return; const d = S.dolar;
  if (!forzar && d && !d.error && Date.now() - d.ts < 3 * 3600e3) return;
  try {
    const x = await http('https://dolarapi.com/v1/dolares'); if (!x.ok || !Array.isArray(x.j)) throw new Error('sin datos');
    const v = {}; x.j.forEach(z => { if (z && z.casa) v[z.casa] = { compra: z.compra, venta: z.venta, f: z.fechaActualizacion }; });
    S.dolar = { v, ts: Date.now(), hora: ahoraTxt(), error: false };
    elegirMep();
    if (S.mepFuente && !S.mepFuente.ok && !S.mepOk) await mepHistorico();
    mktDesdeDolar();
  } catch (_) { if (S.dolar) S.dolar.error = true; }
  guardar(); render();
}
const dolarCard = () => {
  const d = S.dolar, k0 = refDolar(), n0 = (CASAS.find(z => z[0] === k0) || [, 'MEP'])[1];
  if (!d) return card(`<div class="dolc"><b>Dólar hoy</b><span class="dol-st">Buscando cotizaciones…</span></div>`, 'dol-card');
  const r = d.v[k0] || {};
  return card(`<details class="dolc" ${UI.dolAb ? 'open' : ''}><summary>${monedaIco('USD')}<span class="dolc-t"><b>Dólar hoy</b><small>${d.error ? 'sin conexión · ' + esc(d.hora) : esc(d.hora) + ' · DolarApi'}</small></span><span class="dolc-v"><small>${n0}${S.mepFuente && !S.mepFuente.ok ? ' ⚠' : ''}</small><b>${k0 === 'bolsa' || S.mepFuente ? money(S.mep || r.venta || 0) : r.venta ? money(r.venta) : '—'}</b></span><span class="chev">${IC.flecha}</span></summary>
    <div class="dol">${CASAS.map(([k, n]) => { const z = d.v[k]; if (!z) return ''; const malo = k === k0 && S.mepFuente && !S.mepFuente.ok; return `<div class="${k0 === k ? 'ref' : ''}"><small>${n}${malo ? ' · usado' : ''}</small><b>${money(malo ? S.mep : z.venta)}</b><span>${malo ? 'DolarApi: ' + money(z.venta) + ' (descartado)' : z.compra ? 'compra ' + money(z.compra) : 'venta'}</span></div>`; }).join('')}</div>
    <p class="muted small" style="margin:8px 0 0">Tus dólares se pasan a pesos con <b>${money(S.mep || 0)}</b> (${n0} · ${esc(S.mepFuente ? S.mepFuente.n : 'DolarApi')}${S.mepFuente && S.mepFuente.h ? ' · ' + esc(S.mepFuente.h) : ''}). ${k0 === 'bolsa' ? 'Si actualizás con IOL, se calcula con tus cotizaciones de AL30 y AL30D.' : ''} Lo cambiás en Ajustes.</p>
    ${S.mepFuente && !S.mepFuente.ok ? `<div class="nstrip w fv-strip" style="margin-top:8px">${IC.info}<span>${esc(S.mepFuente.motivo || 'Dato descartado')}. Se usa el último valor confiable (${money(S.mep || 0)}).</span></div>` : ''}</details>`, 'dol-card');
};

/* ---------- fondos comunes: cuotaparte diaria (ArgentinaDatos, sin cuenta) ---------- */
const FCI_TIPOS = [['mercadoDinero', 'Money market'], ['rentaFija', 'Renta fija'], ['rentaVariable', 'Renta variable'], ['rentaMixta', 'Renta mixta'], ['otros', 'Otros']];
let FCI_LISTA = null, FCI_LTS = 0;
async function cargarFCI() {
  if (FCI_LISTA && FCI_LISTA.length && Date.now() - FCI_LTS < 3600e3) return FCI_LISTA;
  const out = [];
  await Promise.all(FCI_TIPOS.map(async ([t, n]) => { try { const x = await http(`https://api.argentinadatos.com/v1/finanzas/fci/${t}/ultimo`);
    if (x.ok && Array.isArray(x.j)) x.j.forEach(f => { if (f && f.fondo && f.vcp) out.push({ fondo: f.fondo, vcp: Number(f.vcp), fecha: f.fecha, tipo: n }); }); } catch (_) {} }));
  if (!out.length && FCI_LISTA && FCI_LISTA.length) return FCI_LISTA; // sin conexión: queda la lista anterior
  FCI_LISTA = out.sort((a, b) => a.fondo.localeCompare(b.fondo)); FCI_LTS = Date.now(); for (const k in RINDE_TNA) delete RINDE_TNA[k]; return FCI_LISTA;
}
const fciSinVinculo = (p) => p.clase === 'FCI' && !p.fondo && p.origen !== 'IOL';
async function actualizarFondos(forzar) {
  if (!S) return; const hayCta = S.cuentas.some(c => c.rinde), haySin = S.posiciones.some(fciSinVinculo);
  if (!S.posiciones.some(p => p.clase === 'FCI' && p.fondo) && !hayCta && !haySin) return;
  if (!forzar && S.fciTs && Date.now() - S.fciTs < 6 * 3600e3) return;
  const L = await cargarFCI(); if (!L.length) return; let n = 0;
  S.posiciones.filter(fciSinVinculo).forEach(p => { const z = fondoUnico(p, L); if (z) { vincularFondo(p, z, valorPos(p), valorPos(p) - p.costo); p.fondoAuto = true; n++; } });
  if (hayCta) { await cargarTnaRinde(); if (rendirCuentas(L)) n++; }
  S.posiciones.forEach(p => { if (p.clase === 'FCI' && p.fondo) { const f = L.find(z => z.fondo === p.fondo); if (f) { p.precio = f.vcp; p.precioFuente = 'cuotaparte'; p.precioHora = fFecha(f.fecha); if (!p.fciTipo) p.fciTipo = f.tipo; n++; } } });
  S.fciTs = Date.now(); if (n) { guardar(); render(); }
}
/* 0.4.3: fondos sin cuotaparte y cuentas que rinden (money market) */
function fondoUnico(p, L) {
  const exact = L.find(z => sinTilde(z.fondo) === sinTilde(p.nombre)); if (exact) return exact;
  if (!p.ticker || !esCodigo(p.ticker)) return null;
  const k = Object.keys(FCI_COD).find(k => p.ticker.toUpperCase().startsWith(k)); if (!k) return null; // solo códigos conocidos: sin adivinar
  const r = buscarFci(p.ticker, L).filter(z => z.fecha >= '2026'); return r.length === 1 ? r[0] : null;
}
function vincularFondo(p, z, v, g) {
  p.fondo = z.fondo; p.nombre = z.fondo; p.moneda = fciUsd(z.fondo) ? 'USD' : 'ARS'; p.expo = p.moneda === 'USD' ? 'Dólares' : 'Pesos';
  p.cant = v / z.vcp; p.precio = z.vcp; p.costo = Math.round((v - g) * 100) / 100; p.precioFuente = 'cuotaparte'; p.precioHora = fFecha(z.fecha); if (!p.fciTipo) p.fciTipo = z.tipo; p.vinculado = hoyISO();
}
function fVincularFondo(id) {
  const p = pos(id); if (!p) return; const v0 = valorPos(p), g0 = v0 - p.costo;
  const f = form({ titulo: 'Vincular ' + (p.ticker || 'fondo'), sub: 'Para que se actualice solo cada día', fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Elegí el fondo exacto (con su clase) y copiá de ${esc(plat(p.plat)?.nombre || 'tu plataforma')} cuánto vale hoy y cuánto ganaste. Desde ahí, Neto sigue la cuotaparte publicada por la CAFCI (vía ArgentinaDatos).</span></div>
      <label>Buscar fondo<input name="q" autocomplete="off" value="${esc(p.ticker && p.ticker !== 'FCI' ? p.ticker : '')}" placeholder="Cargando la lista de fondos…"></label>
      <input type="hidden" name="f"><div id="fciSel" class="fci-sel" hidden></div><div id="fciRes" class="fci-res"></div>
      <label><span class="fci-vl">Cuánto vale hoy</span><input name="vh" inputmode="decimal" value="${String(Math.round(v0 * 100) / 100).replace('.', ',')}"></label>
      <div class="two"><label>Resultado<select name="sg"><option value="1" ${g0 >= 0 ? 'selected' : ''}>Ganancia (+)</option><option value="-1" ${g0 < 0 ? 'selected' : ''}>Pérdida (−)</option></select></label><label>Importe<input name="gan0" inputmode="decimal" value="${String(Math.round(Math.abs(g0) * 100) / 100).replace('.', ',')}"></label></div>`,
    validar: (x) => { const e = []; if (!(FCI_LISTA || []).some(z => z.fondo === x.f)) e.push({ t: 'Buscá el fondo y tocalo en la lista.' }); if (!(num(x.vh) > 0)) e.push({ t: 'Ingresá cuánto vale hoy.' }); return e; },
    efecto: (x) => { const z = (FCI_LISTA || []).find(y => y.fondo === x.f); if (!z) return ''; const mo = fciUsd(z.fondo) ? 'USD' : 'ARS'; return `${esc(p.ticker)} queda en <b>${money(num(x.vh), mo)}</b> (invertido ${money(num(x.vh) - ganFci(x), mo)}) y sigue la cuotaparte de <b>${esc(z.fondo)}</b> (última: ${fFecha(z.fecha)}). No mueve dinero.`; },
    aplicar: (x) => { const z = FCI_LISTA.find(y => y.fondo === x.f); vincularFondo(p, z, num(x.vh), ganFci(x)); delete p.fondoAuto; return { titulo: 'Fondo vinculado · se actualiza solo' }; } });
  const q = $('[name=q]', f), res = $('#fciRes', f), sel = $('#fciSel', f), hid = $('[name=f]', f);
  const elegir = (n) => { hid.value = n; sel.hidden = false; sel.innerHTML = `<b>${esc(n)}</b><small>${fciUsd(n) ? 'Fondo en dólares: valores en US$' : 'Fondo en pesos'}</small>`; res.innerHTML = ''; $('.fci-vl', f).textContent = fciUsd(n) ? 'Cuánto vale hoy (US$)' : 'Cuánto vale hoy ($)'; $('#sheet')?._upd?.(); };
  const pintar = () => { const L = FCI_LISTA || []; if (!L.length) return; const r = buscarFci(q.value, L).filter(z => z.fecha >= '2026');
    res.innerHTML = q.value.trim().length < 2 ? '' : r.length ? r.map(z => `<button type="button" class="fci-op" data-n="${esc(z.fondo)}"><b>${esc(z.fondo)}</b><small>${esc(z.tipo)}${fciUsd(z.fondo) ? ' · dólares' : ''}</small></button>`).join('') : '<p class="muted small">No lo encontré. Probá con una palabra del nombre (por ejemplo "Ahorro").</p>'; };
  q.addEventListener('input', () => { hid.value = ''; sel.hidden = true; pintar(); $('#sheet')?._upd?.(); });
  res.addEventListener('click', (e) => { const b = e.target.closest('.fci-op'); if (b) elegir(b.dataset.n); });
  cargarFCI().then(L => { if (!q.isConnected) return; q.placeholder = L.length ? `Nombre o código (${L.length} fondos)` : 'No se pudo cargar la lista'; pintar(); });
}
// cuentas que rinden: el saldo crece como la cuotaparte del fondo money market donde está invertido
const FONDO_BILLETERA = { mercadopago: 'Mercado Fondo - Clase A' };
const RINDE_TNA = {};
async function cargarTnaRinde() {
  for (const fo of [...new Set(S.cuentas.filter(c => c.rinde).map(c => c.rinde.fondo))]) { if (RINDE_TNA[fo]) continue;
    const z = (FCI_LISTA || []).find(y => y.fondo === fo); if (!z) continue; const t = FCI_TIPOS.find(y => y[1] === z.tipo); if (!t) continue;
    try { const x = await http(`https://api.argentinadatos.com/v1/finanzas/fci/${t[0]}/penultimo`); const a = x.ok && Array.isArray(x.j) ? x.j.find(y => y && y.fondo === fo) : null;
      if (a && a.vcp > 0 && a.fecha < z.fecha) { const d = Math.max(1, Math.round((Date.parse(z.fecha) - Date.parse(a.fecha)) / 864e5)); RINDE_TNA[fo] = { tna: (z.vcp / a.vcp - 1) * 365 / d, f: z.fecha }; } } catch (_) {} }
}
function rendirCuentas(L) {
  let hubo = false;
  S.cuentas.filter(c => c.rinde).forEach(c => { const z = L.find(y => y.fondo === c.rinde.fondo); if (!z || !(z.vcp > 0)) return;
    if (!c.rinde.vcp) { c.rinde.vcp = z.vcp; c.rinde.fecha = z.fecha; hubo = true; return; }
    if (z.fecha <= c.rinde.fecha || z.vcp <= 0) return;
    const r = Math.round(c.saldo * (z.vcp / c.rinde.vcp - 1) * 100) / 100; const f0 = c.rinde.fecha; c.rinde.vcp = z.vcp; c.rinde.fecha = z.fecha; hubo = true;
    if (Math.abs(r) < 0.01 || c.saldo <= 0) return;
    c.saldo = Math.round((c.saldo + r) * 100) / 100;
    S.movs.push({ id: nuevoId(), fecha: hoyISO(), tipo: 'ingreso', sub: 'Rendimiento', desc: 'Rendimiento · ' + c.rinde.fondo.replace(/ - Clase .*/, ''), importe: r, moneda: c.moneda, cuenta: c.id, rend: true, periodo: [f0, z.fecha] });
    toast(`${nombreDe(c.id)} rindió ${plata2(r).slice(1)}`); });
  return hubo;
}
const plata2 = (x) => (x >= 0 ? '+' : '−') + '$ ' + Math.abs(x).toLocaleString('es-AR', { minimumFractionDigits: Math.abs(x) < 1000 ? 2 : 0, maximumFractionDigits: Math.abs(x) < 1000 ? 2 : 0 });
const rindeTxt = (c) => { if (!c.rinde) return ''; const t = RINDE_TNA[c.rinde.fondo]; return t ? 'rinde ' + pct(t.tna, 1) + ' TNA' : 'rinde a diario'; };
const ganadoMes = (c) => S.movs.filter(m => m.rend && m.cuenta === c.id && m.fecha.slice(0, 7) === hoyISO().slice(0, 7)).reduce((a, m) => a + m.importe, 0);
function fRindeCuenta(cid) {
  const c = cuenta(cid); if (!c) return; const e = S.entidades.find(x => x.cuentas.includes(cid)), sug = FONDO_BILLETERA[logoKey(e && e.nombre)] || '';
  const f = form({ titulo: c.rinde ? 'Rendimiento de ' + nombreDe(cid) : '¿Tu saldo rinde?', sub: 'Money market: el saldo crece cada día', fin: (r) => { toast(r.titulo); render(); },
    campos: `<div class="cfg-why">${IC.info}<span>Si tu billetera invierte el saldo en un fondo money market, Neto suma cada día lo que rindió, siguiendo la cuotaparte publicada del fondo (CAFCI, vía ArgentinaDatos). La cuotaparte llega con uno o dos días hábiles de demora; se calcula sobre tu saldo actual, así que puede diferir por centavos del que te informa la billetera.</span></div>
      <label>Fondo<input name="q" autocomplete="off" value="${esc(c.rinde ? c.rinde.fondo : sug)}" placeholder="Cargando la lista de fondos…"></label><input type="hidden" name="f" value="${esc(c.rinde ? c.rinde.fondo : '')}"><div id="fciSel" class="fci-sel" hidden></div><div id="fciRes" class="fci-res"></div>
      ${sug ? `<p class="muted small" style="margin:0">${esc(e.nombre)} invierte el saldo en <b>${esc(sug)}</b>.</p>` : ''}
      ${c.rinde ? '<label class="chk"><input type="checkbox" name="off"> Dejar de calcular el rendimiento</label>' : ''}`,
    validar: (x) => x.off ? [] : (FCI_LISTA || []).some(z => z.fondo === x.f) ? [] : [{ t: 'Elegí el fondo de la lista.' }],
    efecto: (x) => x.off ? 'Se deja de sumar el rendimiento. Los rendimientos ya registrados quedan.' : x.f ? `${esc(nombreDe(cid))} suma cada día lo que rinde <b>${esc(x.f)}</b>. No mueve dinero entre cuentas.` : '',
    aplicar: (x) => { if (x.off) { delete c.rinde; return { titulo: 'Rendimiento desactivado' }; } const z = FCI_LISTA.find(y => y.fondo === x.f); c.rinde = { fondo: z.fondo, vcp: z.vcp, fecha: z.fecha, desde: hoyISO() }; delete RINDE_TNA[z.fondo]; cargarTnaRinde().then(() => render()); return { titulo: 'Rendimiento activado' }; } });
  const q = $('[name=q]', f), res = $('#fciRes', f), sel = $('#fciSel', f), hid = $('[name=f]', f);
  const elegir = (n) => { hid.value = n; sel.hidden = false; sel.innerHTML = `<b>${esc(n)}</b><small>Money market</small>`; res.innerHTML = ''; $('#sheet')?._upd?.(); };
  const pintar = () => { const L = (FCI_LISTA || []).filter(z => z.tipo === 'Money market' && z.fecha >= '2026'); if (!L.length) return; if (!hid.value && L.some(z => z.fondo === q.value)) { elegir(q.value); return; }
    const r = buscarFci(q.value, L); res.innerHTML = q.value.trim().length < 2 || hid.value ? '' : r.length ? r.map(z => `<button type="button" class="fci-op" data-n="${esc(z.fondo)}"><b>${esc(z.fondo)}</b><small>Money market</small></button>`).join('') : '<p class="muted small">No encontré ese fondo money market.</p>'; };
  q.addEventListener('input', () => { hid.value = ''; sel.hidden = true; pintar(); $('#sheet')?._upd?.(); });
  res.addEventListener('click', (ev) => { const b = ev.target.closest('.fci-op'); if (b) elegir(b.dataset.n); });
  if (hid.value) elegir(hid.value);
  cargarFCI().then(L => { if (!q.isConnected) return; q.placeholder = L.length ? 'Nombre del fondo' : 'No se pudo cargar la lista'; pintar(); });
}
const sinTilde = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ganFci = (x) => (Math.abs(num(x.gan0)) || 0) * (x.sg === '-1' ? -1 : 1);
const fciUsd = (n) => /d[oó]lar|usd/i.test(n);
// códigos cortos que muestra Balanz (la letra final es la clase)
const FCI_COD = { BCAH: 'Balanz Capital Ahorro', INSTITU: 'Balanz Institucional', BAHUSD: 'Balanz Ahorro en Dólares', IOLCAM: 'IOL Cash Management', IOLDOL: 'IOL Dólar Ahorro Plus', IOLPOR: 'IOL Portafolio Potenciado' };
const esCodigo = (t) => /^[A-Z0-9]{4,10}$/.test(String(t || '').trim().toUpperCase()) && !/\s/.test(String(t).trim());
const subsec = (a, b) => { let i = 0; for (const ch of b) if (ch === a[i]) i++; return i === a.length; };
function buscarFci(q, L) {
  const t = sinTilde(q).trim(); if (t.length < 2) return [];
  const cod = q.trim().toUpperCase().replace(/\s+/g, '');
  for (const k in FCI_COD) if (cod.startsWith(k)) { const cl = cod.slice(k.length); const base = sinTilde(FCI_COD[k]);
    const r = L.filter(z => { const n = sinTilde(z.fondo); return n.startsWith(base + ' - clase') && (!cl || n.endsWith('clase ' + cl.toLowerCase())); });
    if (r.length) return r.slice(0, 40); }
  const pal = t.split(/\s+/);
  const r = L.filter(z => { const n = sinTilde(z.fondo); return pal.every(w => n.includes(w)); });
  if (r.length || !esCodigo(q)) return r.slice(0, 40);
  // código no conocido: la última letra suele ser la clase; el resto, letras del nombre en orden
  const c = t.replace(/[^a-z0-9]/g, ''), cl = c.slice(-1), base = c.slice(0, -1);
  return L.filter(z => { const n = sinTilde(z.fondo), m = n.match(/clase ([a-z])\b/); return subsec(base, n.split(' - clase')[0].replace(/[^a-z0-9]/g, '')) && (!m || m[1] === cl); })
    .sort((a, b) => a.fondo.length - b.fondo.length).slice(0, 15);
}
function fFondo(platN = 'Balanz') {
  const f = form({ titulo: 'Fondo común de inversión', sub: 'El valor se actualiza solo, una vez por día', guia: 'fondo', fin: finAlta,
    campos: `<div class="cfg-why">${IC.info}<span>Buscá tu fondo por nombre o por el código que te muestra la plataforma (por ejemplo BCAHA). Después copiá cuánto vale hoy y cuánto ganaste: la app sigue sola el valor de la cuotaparte cada día.</span></div>
      <label>Buscar fondo<input name="q" autocomplete="off" placeholder="Cargando la lista de fondos…"></label>
      <input type="hidden" name="f"><div id="fciSel" class="fci-sel" hidden></div><div id="fciRes" class="fci-res"></div>
      <div class="two"><label>Ticker<input name="tk" maxlength="12" autocapitalize="characters" placeholder="Ej.: BCAHA"></label><label>Dónde lo tenés<input name="plat" value="${esc(platN)}" maxlength="30"></label></div>
      <label><span class="fci-vl">Cuánto vale hoy</span><input name="vh" inputmode="decimal" placeholder="El valor que muestra tu plataforma"></label>
      <div class="two"><label>Resultado<select name="sg"><option value="1">Ganancia (+)</option><option value="-1">Pérdida (−)</option></select></label><label>Importe<input name="gan0" inputmode="decimal" placeholder="Opcional"></label></div>`,
    validar: (x) => { const e = []; const L = FCI_LISTA || [];
      if (!L.length) e.push({ t: 'Todavía no se pudo cargar la lista de fondos. Revisá la conexión.' });
      else if (!L.some(z => z.fondo === x.f)) e.push({ t: 'Buscá tu fondo y tocalo en la lista.' });
      if (!x.tk.trim()) e.push({ t: 'Escribí el ticker del fondo (como figura en tu plataforma).' });
      if (!(num(x.vh) > 0)) e.push({ t: 'Ingresá cuánto vale hoy el fondo en tu plataforma.' }); return e; },
    efecto: (x) => { const z = (FCI_LISTA || []).find(y => y.fondo === x.f); if (!z || !(num(x.vh) > 0)) return ''; const mo = fciUsd(z.fondo) ? 'USD' : 'ARS', g = ganFci(x);
      return `se suma <b>${money(num(x.vh), mo)}</b>${g ? ` (invertiste ${money(num(x.vh) - g, mo)})` : ''} · desde mañana se actualiza con la cuotaparte del fondo (última: ${fFecha(z.fecha)}). No mueve dinero de tus cuentas.`; },
    aplicar: (x) => { const z = FCI_LISTA.find(y => y.fondo === x.f), nom = x.plat.trim() || 'Fondos';
      let p = S.plataformas.find(y => y.nombre.toLowerCase() === nom.toLowerCase());
      const cat0 = PLATAFORMAS.find(y => y.n.toLowerCase() === nom.toLowerCase());
      if (!p) { p = { id: 'pl' + uid(), nombre: nom, sigla: cat0 ? cat0.sg : siglaDe(nom), moneda: 'ARS', tipoCat: cat0 ? cat0.id : 'fci' }; S.plataformas.push(p); COL_PLAT[p.id] = cat0 ? cat0.col : '#5E6B85'; S.cuentas.push({ id: 'cash-' + p.id, nombre: 'Disponible en ' + nom, plataforma: p.id, moneda: 'ARS', saldo: 0 }); }
      const mo = fciUsd(z.fondo) ? 'USD' : 'ARS', v = num(x.vh), g = ganFci(x);
      const tk = x.tk.trim().toUpperCase().replace(/\s+/g, '');
      S.posiciones.push({ id: 'ps' + uid(), plat: p.id, ticker: tk, nombre: z.fondo, fondo: z.fondo, clase: 'FCI', expo: mo === 'USD' ? 'Dólares' : 'Pesos', moneda: mo, cant: v / z.vcp, precio: z.vcp, costo: Math.round((v - g) * 100) / 100, origen: 'manual', precioFuente: 'cuotaparte', precioHora: fFecha(z.fecha), fciTipo: z.tipo });
      S.fciTs = Date.now(); return { ids: [p.id], titulo: 'Fondo agregado', toast: 'Fondo agregado · se actualiza a diario' }; } });
  const q = $('[name=q]', f), res = $('#fciRes', f), sel = $('#fciSel', f), hid = $('[name=f]', f);
  const elegir = (n) => { hid.value = n; sel.hidden = false; sel.innerHTML = `<b>${esc(n)}</b><small>${fciUsd(n) ? 'Fondo en dólares: cargá los valores en US$' : 'Fondo en pesos'}</small>`; res.innerHTML = '';
    $('.fci-vl', f).textContent = fciUsd(n) ? 'Cuánto vale hoy (US$)' : 'Cuánto vale hoy ($)'; $('#sheet')?._upd?.(); };
  const pintar = () => { const L = FCI_LISTA || []; if (!L.length) return; const r = buscarFci(q.value, L);
    res.innerHTML = q.value.trim().length < 2 ? '' : r.length ? r.map(z => `<button type="button" class="fci-op" data-n="${esc(z.fondo)}"><b>${esc(z.fondo)}</b><small>${esc(z.tipo)}${fciUsd(z.fondo) ? ' · dólares' : ''}</small></button>`).join('') : `<p class="muted small">No encontré ese fondo en la lista pública de cuotapartes. Probá con una palabra del nombre (por ejemplo "Ahorro").${/^iol/i.test(q.value.trim()) ? ' Si lo tenés en IOL, no hace falta cargarlo: entra solo, con su ticker, al tocar "Actualizar con IOL".' : ''}</p>`; };
  const tki = $('[name=tk]', f); tki.addEventListener('input', () => { tki.dataset.manual = '1'; });
  q.addEventListener('input', () => { hid.value = ''; sel.hidden = true; if (!tki.dataset.manual) tki.value = esCodigo(q.value) ? q.value.trim().toUpperCase() : ''; pintar(); $('#sheet')?._upd?.(); });
  res.addEventListener('click', (e) => { const b = e.target.closest('.fci-op'); if (b) elegir(b.dataset.n); });
  cargarFCI().then(L => { if (!q.isConnected) return; q.placeholder = L.length ? `Nombre o código (${L.length} fondos)` : 'No se pudo cargar la lista'; pintar(); });
}

/* ---------- IOL (solo en la app instalada: la versión web la bloquea IOL) ---------- */
const IOL = 'https://api.invertironline.com';
let IOLS = null; // llave de IOL: solo en memoria, nunca se guarda
const iolActiva = () => IOLS && IOLS.exp > Date.now();
async function iolLogin(u, p) {
  let x; try { x = await http(IOL + '/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ username: u, password: p, grant_type: 'password' }).toString() }); }
  catch (_) { throw new Error(window.Capacitor ? 'No hay conexión con IOL. Revisá internet y probá de nuevo.' : 'IOL no permite conectarse desde el navegador: usá la app instalada.'); }
  if (!x.ok || !x.j || !x.j.access_token) throw new Error(x.status === 400 || x.status === 401 ? 'IOL rechazó el usuario o la contraseña.' : 'IOL respondió con un error (' + x.status + ').');
  IOLS = { tok: x.j.access_token, exp: Date.now() + Math.max(60, (Number(x.j.expires_in) || 900) - 60) * 1000 };
}
async function iolGet(ruta) { const x = await http(IOL + ruta, { headers: { Authorization: 'Bearer ' + IOLS.tok } }); if (!x.ok) throw new Error('IOL respondió ' + x.status); return x.j; }
const CLASE_IOL = (t = '') => /cedear/i.test(t) ? 'CEDEAR' : /accion/i.test(t) ? 'Acción' : /obligacion/i.test(t) ? 'ON' : /titulospublicos|letra|bono/i.test(t) ? 'Bono' : /fondo/i.test(t) ? 'FCI' : 'Otro';
async function iolSincronizar() {
  const pf = await iolGet('/api/v2/portafolio/argentina'), ec = await iolGet('/api/v2/estadocuenta'), h = ahoraTxt();
  let p = S.plataformas.find(z => z.tipoCat === 'iol');
  if (!p) { p = { id: 'pl' + uid(), nombre: 'IOL', sigla: 'IOL', moneda: 'ARS', tipoCat: 'iol' }; S.plataformas.push(p); COL_PLAT[p.id] = '#2E5EA8'; }
  p.vinc = { estado: 'ok', hora: hhmm() };
  const cuentas = (ec && ec.cuentas) || [], disp = (re) => cuentas.filter(z => re.test(z.moneda || '')).reduce((s, z) => s + (Number(z.disponible) || 0), 0);
  let cc = S.cuentas.find(z => z.plataforma === p.id); if (!cc) { cc = { id: 'cash-' + p.id, nombre: 'Disponible en IOL', plataforma: p.id, moneda: 'ARS', saldo: 0 }; S.cuentas.push(cc); }
  cc.saldo = disp(/peso/i);
  const vistos = new Set(), usd = disp(/dolar/i);
  ((pf && pf.activos) || []).forEach(a => {
    const t = a.titulo || {}, sym = t.simbolo || a.simbolo; if (!sym) return; vistos.add(sym);
    const mon = /dolar/i.test(t.moneda || '') ? 'USD' : 'ARS', cl = CLASE_IOL(t.tipo), cant = Number(a.cantidad) || 0, ult = Number(a.ultimoPrecio) || 0, val = Number(a.valorizado) || 0, ppc = Number(a.ppc ?? a.precioPromedioCompra) || 0;
    const fac = ult > 0 && cant > 0 && val > 0 ? val / (ult * cant) : 1; // bonos: precio cada 100 nominales
    let x = S.posiciones.find(z => z.plat === p.id && z.ticker === sym);
    if (!x) { x = { id: 'ps' + uid(), plat: p.id, ticker: sym, nombre: t.descripcion || sym, clase: cl, expo: cl === 'CEDEAR' ? 'Dólar vía CEDEAR' : mon === 'USD' ? 'Dólar' : 'Pesos', moneda: mon, origen: 'IOL' }; S.posiciones.push(x); }
    x.cant = cant; x.precio = cant ? (val || ult * cant) / cant : ult; x.costo = ppc > 0 ? ppc * cant * fac : (x.costo || val); x.precioFuente = 'IOL'; x.precioHora = h;
  });
  if (usd > 0) { vistos.add('USD'); let x = S.posiciones.find(z => z.plat === p.id && z.ticker === 'USD'); if (!x) { x = { id: 'ps' + uid(), plat: p.id, ticker: 'USD', nombre: 'Dólares disponibles en IOL', clase: 'Otro', expo: 'Dólar', moneda: 'USD', origen: 'IOL' }; S.posiciones.push(x); } x.cant = usd; x.precio = 1; x.costo = usd; x.precioHora = h; x.precioFuente = 'IOL'; }
  S.posiciones = S.posiciones.filter(z => z.plat !== p.id || vistos.has(z.ticker));
  // precios de IOL también para lo cargado a mano en otras plataformas
  for (const z of S.posiciones.filter(y => y.plat !== p.id && ['CEDEAR', 'Acción', 'Bono', 'ON'].includes(y.clase))) {
    try { const q = await iolGet(`/api/v2/bCBA/Titulos/${encodeURIComponent(z.ticker)}/Cotizacion`); if (q && Number(q.ultimoPrecio) > 0) { z.precio = Number(q.ultimoPrecio) * (z.clase === 'Bono' || z.clase === 'ON' ? 0.01 : 1); z.precioFuente = 'IOL'; z.precioHora = h; } } catch (_) {}
  }
  await iolCotizarTicker(); await radarCotizar(); await iolMep(h);
  S.iolTs = Date.now(); S.iolHora = h; guardar();
}
function fActualizarIOL(primera) {
  if (!primera && iolActiva()) return correrIOL(null);
  const u0 = S.iolUsuario || '';
  hoja(cab(primera ? 'Vincular IOL' : 'Actualizar con IOL', primera ? 'Una sola vez: tu usuario queda recordado' : (S.iolHora ? 'Últimos precios: ' + S.iolHora : 'Traé tus precios y tu cartera')) + `<div class="vbody">
    <form class="frm" id="fIol" novalidate>
      ${u0 && !primera ? `<div class="iolu"><span>Usuario de IOL</span><b>${esc(u0)}</b><button type="button" class="link" id="iolCambiar">Cambiar</button></div><input type="hidden" name="u" value="${esc(u0)}">`
        : `<label>Usuario de IOL<input name="u" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(u0)}" placeholder="El mismo con el que entrás a IOL"></label>`}
      <label>Contraseña de IOL<input name="p" type="password" autocomplete="off" placeholder="Se usa una vez y se descarta"></label>
    </form>
    <ul class="vlist cand"><li>${IC.candado}<span>La contraseña va <b>solo a IOL</b>, desde este celular, y <b>no se guarda</b>.</span></li><li>${IC.candado}<span>La app solo consulta: nunca compra, vende ni mueve dinero.</span></li><li>${IC.candado}<span>Durante 20 minutos podés volver a actualizar sin escribirla.</span></li></ul>
    <div class="msg" aria-live="polite"></div></div>
    <div class="actions vpie"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="button" id="iolGo" disabled>${primera ? 'Vincular y traer mi cartera' : 'Actualizar'}</button></div>`, (s) => {
    const f = $('#fIol', s), go = $('#iolGo', s), upd = () => { go.disabled = !(f.u.value.trim() && f.p.value.length >= 1); };
    f.addEventListener('input', upd);
    $('#iolCambiar', s)?.addEventListener('click', () => { S.iolUsuario = ''; guardar(); fActualizarIOL(primera); });
    go.addEventListener('click', () => { const u = f.u.value.trim(), p = f.p.value; f.p.value = ''; correrIOL({ u, p }, s, primera); });
    setTimeout(() => (f.p && (u0 && !primera) ? f.p : f.u).focus(), 50);
  });
  $('#sheet').dataset.guia = 'iol';
}
async function correrIOL(cred, s, primera) {
  const msg = (t, cls = 'e') => { const m = s && $('.msg', s); if (m) m.innerHTML = `<div class="${cls}">${esc(t)}</div>`; else toast(t); };
  const go = s && $('#iolGo', s); if (go) { go.disabled = true; go.textContent = 'Conectando con IOL…'; }
  try {
    if (cred) { await iolLogin(cred.u, cred.p); S.iolUsuario = cred.u; }
    if (!s) toast('Actualizando con IOL…');
    await iolSincronizar();
    if (s) cerrarHoja(); UI.flash = true; render();
    toast(primera ? 'IOL vinculado · cartera importada · contraseña descartada' : 'Precios de IOL actualizados · contraseña descartada');
  } catch (e) { if (go) { go.disabled = false; go.textContent = primera ? 'Vincular y traer mi cartera' : 'Actualizar'; } msg(e.message || String(e)); }
}
function fVincularIOL() {
  hoja(cab('Vincular IOL', 'Antes de empezar') + `<div class="vbody"><div class="vhero">${marca('IOL', 'IOL', '', true)}<div><b>¿Qué hace la vinculación?</b><small>Es opcional. Sin vincular, la cargás a mano.</small></div></div>
    <ul class="vlist"><li>${IC.ok}<span>Trae tu cartera y tus saldos de IOL.</span></li><li>${IC.ok}<span>Trae los precios de acciones, CEDEARs y bonos, también para lo que tengas en otros brokers.</span></li><li>${IC.ok}<span>Solo consulta: nunca compra, vende ni transfiere.</span></li></ul>
    <div class="vaviso">${IC.alerta}<span>IOL no ofrece acceso de solo lectura. Por eso tu contraseña <b>nunca se guarda</b>: la escribís cuando querés actualizar, va solo a IOL y se descarta. Tu usuario sí queda recordado.</span></div></div>
    <div class="actions vpie"><button class="btn" type="button" id="vManual">Cargar a mano</button><button class="btn primary" type="button" id="vSig">Continuar</button></div>`, (s) => {
    $('#vSig', s).addEventListener('click', () => fActualizarIOL(true));
    $('#vManual', s).addEventListener('click', () => compraManual('iol'));
  });
}
function fReconectar() { fActualizarIOL(false); }
function fDesvincular(pid) {
  const p = plat(pid);
  hoja(cab('Desvincular IOL', 'Podés volver a vincularla cuando quieras') + `<div class="vbody"><ul class="vlist"><li>${IC.ok}<span>La app deja de consultar IOL y olvida tu usuario.</span></li><li>${IC.ok}<span>Tus activos de IOL <b>quedan</b>, con su último precio y su fecha.</span></li><li>${IC.ok}<span>Desde ahí, el precio se carga a mano: tocá un activo para actualizarlo.</span></li></ul></div>
    <div class="actions vpie"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="button" id="dsGo">Desvincular</button></div>`, (s) => {
    $('#dsGo', s).addEventListener('click', () => { IOLS = null; p.vinc = null; S.iolUsuario = ''; S.posiciones.forEach(x => { if (x.precioFuente === 'IOL') x.precioFuente = 'último de IOL'; }); guardar(); cerrarHoja(); render(); toast('IOL desvinculado · precios en modo manual'); });
  });
}

/* ---------- Inversiones ---------- */
/* clasificación: solo con dato verificable (tipo de instrumento o categoría oficial del fondo); si no, "Sin clasificar" */
const CAT_N = { fija: 'Renta fija', mixta: 'Renta mixta', variable: 'Renta variable', cripto: 'Cripto', liquidez: 'Dólares disponibles', otros: 'Sin clasificar' };
const CAT_ORD = ['fija', 'mixta', 'variable', 'cripto', 'liquidez', 'otros'];
const FCI_TIPO_CAT = { 'Money market': 'fija', 'Renta fija': 'fija', 'Renta variable': 'variable', 'Renta mixta': 'mixta' };
const FCI_CONOCIDOS = { IOLCAMA: 'fija', IOLDOLD: 'fija', IOLPORA: 'mixta' }; // según IOL: renta fija pesos, renta fija dólares, renta mixta
function catDe(x) {
  if (x.cat && CAT_N[x.cat]) return x.cat;
  if (x.bxCuenta || x.rinde || ['Cripto', 'Stablecoin'].includes(x.clase)) return 'cripto';
  if (['Bono', 'ON', 'Letra'].includes(x.clase)) return 'fija';
  if (['Acción', 'CEDEAR', 'ETF'].includes(x.clase)) return 'variable';
  if (x.ticker === 'USD' && x.clase === 'Otro') return 'liquidez';
  if (x.clase === 'FCI') { const t = x.fciTipo || (FCI_LISTA || []).find(z => z.fondo === x.fondo)?.tipo; if (t && FCI_TIPO_CAT[t]) return FCI_TIPO_CAT[t]; if (FCI_CONOCIDOS[x.ticker]) return FCI_CONOCIDOS[x.ticker]; }
  return 'otros';
}
const resTxt = (r, base, mon = 'ARS') => `<small class="${r >= 0 ? 'st-ok' : 'st-neg'}">${money(r, mon, true)} (${pct(base ? r / base : 0, 1, true)})</small>`;

/* ---------- actualización automática al abrir y al volver a la app ---------- */
function refrescarFuentes() { if (!S) return; acumularRendimientos(); actualizarDolar(); radarPublico(); actualizarFondos(); actualizarCripto(); if (S.bxConn && S.bxConn.guardada && Date.now() - (S.bxConn.ultima || 0) > 15 * 60e3) bxActualizar(true); }
setInterval(() => { if (document.visibilityState === 'visible' && S) { acumularRendimientos(); actualizarCripto(); actualizarDolar(); } }, 5 * 60e3);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refrescarFuentes(); });

/* ================= 0.2: ticker de mercado, BingX (simulación DEMO + base de la conexión real), USDT con rendimiento estimado ================= */
const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hm = (ts) => { const d = new Date(ts); if (!isFinite(d)) return ''; return hoyISO() === `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` ? d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) : d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }); };

IC.ajustes = IC.ajustes || I('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>');
/* ---------- ticker de mercado (información general, no tus posiciones) ---------- */
const TK = [
  { k: 'mep', n: 'Dólar MEP', g: 'Dólares', casa: 'bolsa' }, { k: 'ccl', n: 'Dólar CCL', g: 'Dólares', casa: 'contadoconliqui' },
  { k: 'oficial', n: 'Dólar oficial', g: 'Dólares', casa: 'oficial' }, { k: 'blue', n: 'Dólar blue', g: 'Dólares', casa: 'blue' },
  { k: 'usdt', n: 'USDT (dólar cripto)', g: 'Dólares', casa: 'cripto' },
  { k: 'btc', n: 'BTC', g: 'Cripto', cg: 'bitcoin' }, { k: 'eth', n: 'ETH', g: 'Cripto', cg: 'ethereum' },
  { k: 'SPY', n: 'SPY · CEDEAR', g: 'Mercado argentino (vía IOL)', iol: 'SPY' }, { k: 'QQQ', n: 'QQQ · CEDEAR', g: 'Mercado argentino (vía IOL)', iol: 'QQQ' },
  { k: 'MELI', n: 'MELI · CEDEAR', g: 'Mercado argentino (vía IOL)', iol: 'MELI' }, { k: 'GGAL', n: 'GGAL', g: 'Mercado argentino (vía IOL)', iol: 'GGAL' },
  { k: 'YPFD', n: 'YPFD', g: 'Mercado argentino (vía IOL)', iol: 'YPFD' }, { k: 'AL30', n: 'AL30 · bono', g: 'Mercado argentino (vía IOL)', iol: 'AL30' },
  { k: 'GD30', n: 'GD30 · bono', g: 'Mercado argentino (vía IOL)', iol: 'GD30' }];
const TK_DEF = ['mep', 'ccl', 'oficial', 'usdt', 'btc', 'SPY', 'GGAL', 'AL30'];
const tkSel = () => (S.prefs && S.prefs.ticker) || TK_DEF;
function setMkt(k, v, varPct, ts, src, mon) {
  if (!(Number(v) > 0)) return; S.mkt = S.mkt || {}; const r = S.mkt[k] || {}, hoy = hoyISO();
  if (r.dia && r.dia !== hoy && r.v) r.prev = r.v; // último valor del día anterior que vio la app
  r.dia = hoy; r.v = Number(v); r.ts = ts || Date.now(); r.src = src; r.mon = mon || 'ARS';
  r.var = varPct != null && isFinite(varPct) ? Number(varPct) : (r.prev ? (r.v / r.prev - 1) * 100 : null); r.varCalc = varPct == null; S.mkt[k] = r;
}
function mktDesdeDolar() { const d = S.dolar; if (!d || !d.v) return; TK.filter(t => t.casa).forEach(t => { const z = d.v[t.casa]; if (z && z.venta) setMkt(t.k, z.venta, null, Date.parse(z.f) || d.ts, 'DolarApi', 'ARS'); }); }
async function actualizarCripto(forzar) {
  if (!S) return; if (!forzar && S.cgTs && Date.now() - S.cgTs < 5 * 60e3) return;
  try { const ids = TK.filter(t => t.cg).map(t => t.cg).join(',');
    const x = await http(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true&include_last_updated_at=true`);
    if (!x.ok || !x.j) throw 0; TK.filter(t => t.cg).forEach(t => { const z = x.j[t.cg]; if (z && z.usd) setMkt(t.k, z.usd, z.usd_24h_change, (z.last_updated_at || 0) * 1000 || Date.now(), 'CoinGecko', 'USD'); });
    S.cgTs = Date.now(); guardar(); if (/inversiones/.test(location.hash)) pintarTicker();
  } catch (_) {}
}
// respaldo: último cierre sano de ArgentinaDatos (historial diario del dólar bolsa / CCL / blue / oficial)
async function mepHistorico() {
  try { const x = await http('https://api.argentinadatos.com/v1/cotizaciones/dolares/' + refDolar()); if (!x.ok || !Array.isArray(x.j)) return;
    for (let i = x.j.length - 1; i >= Math.max(0, x.j.length - 10); i--) { const z = x.j[i]; if (z && z.venta > 0 && z.compra > 0 && z.venta / z.compra - 1 <= 0.03) {
      S.mep = z.venta; S.mepOk = { v: z.venta, ts: Date.parse(z.fecha) || Date.now() }; S.mepFuente = Object.assign({}, S.mepFuente, { n: 'cierre del ' + fd(z.fecha) + ' (ArgentinaDatos)' }); return; } }
  } catch (_) {}
}
// MEP implícito con tus cotizaciones de IOL: bono en pesos / mismo bono en dólares (AL30 y, si no, GD30)
async function iolMep(h) {
  for (const [a, b] of [['AL30', 'AL30D'], ['GD30', 'GD30D']]) {
    try { const qa = await iolGet(`/api/v2/bCBA/Titulos/${a}/Cotizacion`), qb = await iolGet(`/api/v2/bCBA/Titulos/${b}/Cotizacion`);
      const pa = Number(qa && qa.ultimoPrecio), pb = Number(qb && qb.ultimoPrecio); if (!(pa > 0 && pb > 0)) continue; const v = Math.round(pa / pb * 100) / 100;
      const ref = S.mepOk && S.mepOk.v; if (ref && Math.abs(v / ref - 1) > 0.25) continue; // descarta precios sin operar
      S.mepIol = { v, ts: Date.now(), hora: h, bono: a }; elegirMep(); return; } catch (_) {}
  }
}
async function iolCotizarTicker() {
  for (const t of TK.filter(y => y.iol && tkSel().includes(y.k))) {
    try { const q = await iolGet(`/api/v2/bCBA/Titulos/${t.iol}/Cotizacion`); if (q && Number(q.ultimoPrecio) > 0) setMkt(t.k, q.ultimoPrecio, q.variacion != null ? Number(q.variacion) : null, Date.parse(q.fechaHora) || Date.now(), 'IOL', 'ARS'); } catch (_) {}
  }
}
const tkItem = (t) => { const r = (S.mkt || {})[t.k];
  if (!r) return `<span class="tk"><b>${esc(t.n)}</b> <span class="tk-sd">${t.iol ? 'actualizá con IOL' : 'sin dato'}</span></span>`;
  const up = r.var == null ? '' : r.var >= 0 ? 'pos' : 'neg';
  return `<span class="tk"><b>${esc(t.n)}</b> ${r.mon === 'USD' ? 'US$ ' + r.v.toLocaleString('es-AR', { maximumFractionDigits: r.v < 10 ? 4 : 0 }) : money(r.v)} ${r.var == null ? '' : `<em class="${up}">${r.var >= 0 ? '▲' : '▼'} ${Math.abs(r.var).toLocaleString('es-AR', { maximumFractionDigits: 2 })}%</em>`} <i class="tk-t">${hm(r.ts)}</i></span>`; };
const tickerReal = () => { const it = TK.filter(t => tkSel().includes(t.k)); if (!it.length) return '';
  const h = it.map(tkItem).join('');
  return `<div class="ticker tkr" role="region" aria-label="Cotizaciones de mercado"><span class="tk-tag mk">Mercado</span><div class="tk-vp" id="tkVp"><span class="tk-run2">${h}<span class="tk-sep"></span>${h.replace(/class="tk"/g, 'class="tk" aria-hidden="true"')}<span class="tk-sep"></span></span></div><button type="button" class="tk-cfg" id="tkCfg" aria-label="Elegir qué cotizaciones se muestran">${IC.ajustes || IC.info}</button></div>`; };
let TK_RAF = null, TK_PAUSA = 0;
function animarTicker() {
  cancelAnimationFrame(TK_RAF); const vp = $('#tkVp'); if (!vp || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pausa = () => { TK_PAUSA = Date.now() + 4000; };
  ['pointerdown', 'touchstart', 'wheel'].forEach(e => vp.addEventListener(e, pausa, { passive: true }));
  let x = vp.scrollLeft;
  const paso = () => { if (!vp.isConnected) return; const mitad = vp.scrollWidth / 2;
    if (Date.now() > TK_PAUSA) { x += 0.45; if (x >= mitad) x -= mitad; vp.scrollLeft = x; } else { x = vp.scrollLeft; if (x >= mitad) { x -= mitad; vp.scrollLeft = x; } }
    TK_RAF = requestAnimationFrame(paso); };
  TK_RAF = requestAnimationFrame(paso);
}
function pintarTicker() { const t = $('.tkr'); if (!t) return; const n = document.createElement('div'); n.innerHTML = tickerReal(); t.replaceWith(n.firstElementChild); enlazarTicker(); }
function enlazarTicker() { $('#tkCfg')?.addEventListener('click', fConfigTicker); animarTicker(); }
function fConfigTicker() {
  const grupos = [...new Set(TK.map(t => t.g))];
  hoja(cab('Cotizaciones del ticker', 'Información general del mercado') + `<div class="vbody"><p class="muted small">Elegí qué se muestra arriba de Inversiones. Si una fuente no responde, queda el último valor con su hora.</p>
    ${grupos.map(g => `<div class="fi-sec"><h4>${g}</h4><div class="tkchk">${TK.filter(t => t.g === g).map(t => `<label class="chk"><input type="checkbox" value="${t.k}" ${tkSel().includes(t.k) ? 'checked' : ''}><span>${esc(t.n)}</span></label>`).join('')}</div></div>`).join('')}
    <div class="cfg-why">${IC.info}<span>Fuentes: dólares de DolarApi · cripto de CoinGecko (variación 24 h) · acciones, CEDEARs y bonos de IOL, cuando actualizás con IOL. En los dólares, la variación se calcula contra el último valor del día anterior que vio la app.</span></div></div>
    <div class="actions vpie"><button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="button" id="tkOk">Guardar</button></div>`, (s) => {
    $('#tkOk', s).addEventListener('click', () => { S.prefs.ticker = $$('.tkchk input:checked', s).map(i => i.value); guardar(); cerrarHoja(); render(); toast('Ticker actualizado'); });
  });
}

/* ---------- BingX: base de la conexión real (solo lectura; desactivada hasta probarla) ---------- */
const BINGX_REAL = false;
const BX = { base: 'https://open-api.bingx.com',
  rutas: { spot: '/openApi/spot/v1/account/balance', todo: '/openApi/account/v1/allAccountBalance', futBalance: '/openApi/swap/v3/user/balance',
    futPos: '/openApi/swap/v2/user/positions', futMov: '/openApi/swap/v2/user/income', ordenes: '/openApi/spot/v1/trade/historyOrders',
    depositos: '/openApi/api/v3/capital/deposit/hisrec', retiros: '/openApi/api/v3/capital/withdraw/history', precio: '/openApi/spot/v2/ticker/price' } };
async function bxFirmar(secreto, texto) { // HMAC-SHA256 en el celular: la clave secreta nunca sale del teléfono
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(texto)))].map(b => b.toString(16).padStart(2, '0')).join('');
}
let bxDesfase = 0; // diferencia entre la hora de BingX y la del celular (ms)
async function bxHora() { // consulta pública: no usa claves
  const t0 = Date.now(), x = await http(`${BX.base}/openApi/swap/v2/server/time`), t1 = Date.now();
  const st = x.j && x.j.data && Number(x.j.data.serverTime);
  if (!st) throw new Error('BingX no respondió la hora (' + x.status + ')');
  bxDesfase = st - Math.round((t0 + t1) / 2); return bxDesfase;
}
const BX_ERR = { 100001: 'La firma no coincide: revisá que la Secret Key esté completa, sin espacios.', 100413: 'La API Key es incorrecta o fue borrada.',
  100419: 'La clave tiene lista blanca de IP y tu celular no está en ella. Editá la clave y dejá la lista vacía.',
  100421: 'La hora del celular no coincide con la de BingX.', 100410: 'BingX pidió esperar unos minutos por exceso de consultas.',
  100004: 'La clave no tiene el permiso que pide esta consulta.', 100400: 'BingX no reconoce esta consulta o sus datos.', 100500: 'BingX está ocupado; probá de nuevo en un rato.' };
async function bxGet(clave, secreto, ruta, params = {}) { // solo GET de lectura: la app nunca usa rutas de órdenes, transferencias ni retiros
  const p = { ...params, recvWindow: '10000', timestamp: String(Date.now() + bxDesfase) };
  const q = Object.keys(p).sort().map(k => `${k}=${p[k]}`).join('&'), firma = await bxFirmar(secreto, q);
  const r = await fetch(`${BX.base}${ruta}?${q}&signature=${firma}`, { headers: { 'X-BX-APIKEY': clave } });
  const t = await r.text(); let x = null; try { x = JSON.parse(t); } catch (_) {}
  if (x && !Array.isArray(x) && !('code' in x) && r.ok) return x; // algunas consultas responden sin el sobre {code, data}
  if (Array.isArray(x) && r.ok) return x;
  if (!x || Number(x.code) !== 0) {
    const c = x && x.code; const e = new Error(`${BX_ERR[c] || (x && x.msg) || 'Respuesta inesperada'} (código ${c ?? 'sin código'}, HTTP ${r.status})`);
    e.code = c; e.crudo = bxTapar(t); throw e;
  }
  return x.data;
}
const bxTapar = (t) => (t || '').replace(/"(apiKey|secretKey|secret|signature)"\s*:\s*"[^"]*"/gi, '"$1":"(oculta)"').replace(/[A-Za-z0-9]{32,}/g, '(oculto)').replace(/\s+/g, ' ').slice(0, 180);
const BX_CUENTAS = { sopt: 'Spot', fund: 'Fondos', eran: 'Inversión (Earn)', USDTMPerp: 'Futuros USDT', coinMPerp: 'Futuros en moneda', stdFutures: 'Futuros estándar', copyTrading: 'Copy trading', grid: 'Grid', c2c: 'C2C' };
async function bxPrueba(clave, secreto, pinta) {
  const L = []; const add = (ok, t, d = '') => { L.push({ ok, t, d }); pinta(L); };
  try { const d = await bxHora(); add(true, 'Conexión con BingX', `diferencia de hora ${(d / 1000).toFixed(1)} s`); }
  catch (e) { add(false, 'Conexión con BingX', e.message); return L; }
  const AUTH = [100001, 100413, 100419, 100421];
  let per = null;
  try { per = await bxGet(clave, secreto, '/openApi/v1/account/apiPermissions'); add(true, 'Clave y firma', 'BingX aceptó la clave'); }
  catch (e) {
    if (AUTH.includes(Number(e.code))) { add(false, 'Clave y firma', e.message + (e.crudo ? ' · respuesta: ' + e.crudo : '')); return L; }
    add(false, 'Consulta de permisos', e.message + (e.crudo ? ' · respuesta: ' + e.crudo : '') + ' · Sigo con las consultas de saldos (todas son de solo lectura).');
  }
  if (per) {
    let extra = [], ip = false;
    if (Array.isArray(per.permissions)) { // formato actual: 1=Spot, 2=Lectura, 3=Futuros, 4=Transferencia universal, 5=Retiros, 7=Transferencia interna
      const N = { 1: 'Trading spot', 3: 'Futuros', 4: 'Transferencias', 5: 'Retiros', 7: 'Transferencias internas' };
      extra = per.permissions.filter(n => Number(n) !== 2).map(n => N[n] || 'permiso ' + n); ip = (per.ipAddresses || []).length > 0;
    } else {
      extra = [['enableSpotAndMarginTrading', 'Trading'], ['enableFutures', 'Futuros'], ['enableWithdrawals', 'Retiros'], ['enableInternalTransfer', 'Transferencias internas'], ['permitsUniversalTransfer', 'Transferencias'], ['enableVanillaOptions', 'Opciones']].filter(([k]) => per[k] === true).map(([, n]) => n); ip = !!per.ipRestrict;
    }
    if (extra.length) { add(false, 'Permisos', `Esta clave también permite: ${extra.join(', ')}. Borrala en BingX y creá una solo de lectura. La prueba se detiene acá.`); return L; }
    add(true, 'Permisos', `solo lectura${ip ? ' · con lista de IP' : ' · sin lista de IP'}`);
  }
  const paso = async (t, fn) => { try { add(true, t, await fn()); } catch (e) { add(false, t, e.message + (e.crudo ? ' · respuesta: ' + e.crudo : '')); } };
  await paso('Resumen por cuenta', async () => { const d = await bxGet(clave, secreto, BX.rutas.todo); const c = (d || []).filter(z => Number(z.usdtBalance) > 0);
    L.cuentas = c.map(z => ({ t: z.accountType, n: BX_CUENTAS[z.accountType] || z.accountType, v: Number(z.usdtBalance) })); return c.length ? `${c.length} cuenta${c.length > 1 ? 's' : ''} con saldo` : 'sin saldos'; });
  await paso('Billetera de fondos', async () => { const d = await bxGet(clave, secreto, '/openApi/fund/v1/account/balance'); const n = ((d && d.assets) || []).filter(z => Number(z.free) + Number(z.locked) > 0).length; return `${n} moneda${n === 1 ? '' : 's'} con saldo`; });
  await paso('Spot', async () => { const d = await bxGet(clave, secreto, BX.rutas.spot); const n = ((d && d.balances) || []).filter(z => Number(z.free) + Number(z.locked) > 0).length; return `${n} moneda${n === 1 ? '' : 's'} con saldo`; });
  await paso('Futuros', async () => { const d = await bxGet(clave, secreto, BX.rutas.futBalance); return Array.isArray(d) ? `${d.length} saldo${d.length === 1 ? '' : 's'} leído${d.length === 1 ? '' : 's'}` : 'saldo leído'; });
  await paso('Depósitos', async () => { const d = await bxGet(clave, secreto, BX.rutas.depositos); const n = Array.isArray(d) ? d.length : 0; return `${n} registro${n === 1 ? '' : 's'} recientes`; });
  return L;
}
function bxReporte(L, conMontos) {
  const t = `Prueba BingX · ${new Date().toLocaleString('es-AR')} · Android\n` + L.map(z => `${z.ok ? 'OK' : 'ERROR'} · ${z.t}${z.d ? ' · ' + z.d : ''}`).join('\n');
  return t + ((L.cuentas || []).length ? '\nCuentas: ' + L.cuentas.map(c => conMontos ? `${c.n} ${usd(c.v)} USDT` : c.n).join(' · ') : '');
}


/* ---------- BingX: conexión aprobada (claves cifradas en el celular, importación y actualización) ---------- */
const bxB64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))), ub64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function bxDB() { return new Promise((ok, mal) => { const r = indexedDB.open('neto', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); }
async function bxLlave(crear) { // llave AES no exportable: vive en el almacén seguro del navegador del celular y no se puede leer ni copiar
  const db = await bxDB(), id = 'bx:' + sesion.email;
  let k = await new Promise((ok) => { const g = db.transaction('k').objectStore('k').get(id); g.onsuccess = () => ok(g.result); g.onerror = () => ok(null); });
  if (!k && crear) { k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await new Promise((ok) => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').put(k, id); t.oncomplete = ok; t.onerror = ok; }); }
  return k;
}
async function bxBorrarLlave() { try { const db = await bxDB(); db.transaction('k', 'readwrite').objectStore('k').delete('bx:' + sesion.email); } catch (_) {} }
async function bxGuardarClaves(k, s) {
  const llave = await bxLlave(true), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, llave, new TextEncoder().encode(JSON.stringify({ k, s })));
  S.bxConn = { ...(S.bxConn || {}), iv: bxB64(iv), ct: bxB64(ct), guardada: true };
}
async function bxLeerClaves() {
  const c = S.bxConn; if (!c || !c.ct) return null; const llave = await bxLlave(false); if (!llave) return null;
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(c.iv) }, llave, ub64(c.ct)); return JSON.parse(new TextDecoder().decode(pt));
}
function bxPlat() {
  let p = S.plataformas.find(y => y.tipoCat === 'bingx');
  if (!p) { p = { id: 'pl' + uid(), nombre: 'BingX', sigla: 'BX', moneda: 'USD', tipoCat: 'bingx' }; S.plataformas.push(p); COL_PLAT[p.id] = '#1F7A6B'; S.cuentas.push({ id: 'cash-' + p.id, nombre: 'Disponible en BingX', plataforma: p.id, moneda: 'USD', saldo: 0 }); }
  return p;
}
function bxImportar(cuentas, primera) {
  const p = bxPlat(), ahora = Date.now(), vistas = new Set();
  if (primera) S.posiciones = S.posiciones.filter(z => !(z.plat === p.id && z.rinde)); // reemplaza el USDT estimado a mano
  cuentas.forEach(c => { vistas.add(c.t);
    let z = S.posiciones.find(y => y.plat === p.id && y.bxCuenta === c.t);
    if (!z) { z = { id: 'ps' + uid(), plat: p.id, ticker: 'USDT', nombre: `${c.n} · BingX`, clase: 'Cripto', expo: 'Dólar', moneda: 'USD', cant: c.v, precio: 1, costo: c.v, origen: 'bingx', bxCuenta: c.t }; S.posiciones.push(z); }
    z.cant = c.v; z.precio = 1; z.precioFuente = 'BingX'; z.precioHora = `BingX · ${hm(ahora)}`; });
  S.posiciones = S.posiciones.filter(y => !(y.plat === p.id && y.bxCuenta && !vistas.has(y.bxCuenta)));
  S.bxConn = { ...(S.bxConn || {}), ultima: ahora, error: '' }; guardar();
}
let bxEnCurso = false;
async function bxActualizar(silencio) {
  if (!S || !S.bxConn || !S.bxConn.guardada || bxEnCurso || !window.Capacitor) return; bxEnCurso = true;
  try { const cl = await bxLeerClaves(); if (!cl) throw new Error('No se encontró la clave guardada en este celular. Volvé a conectar BingX.');
    if (!bxDesfase) await bxHora().catch(() => {});
    const d = await bxGet(cl.k, cl.s, BX.rutas.todo);
    bxImportar((d || []).filter(z => Number(z.usdtBalance) > 0).map(z => ({ t: z.accountType, n: BX_CUENTAS[z.accountType] || z.accountType, v: Number(z.usdtBalance) })), false);
    if (!silencio) toast('BingX actualizado'); render();
  } catch (e) { S.bxConn.error = e.message; guardar(); if (!silencio) toast('No se pudo actualizar BingX'); }
  finally { bxEnCurso = false; }
}
function fAprobarBingx(L, k, s) {
  const tot = (L.cuentas || []).reduce((a, c) => a + c.v, 0), hayManual = S.posiciones.some(z => z.rinde && (S.plataformas.find(y => y.id === z.plat) || {}).tipoCat === 'bingx');
  hoja(cab('BingX', 'Aprobar la conexión') + `<div class="vbody">
    <b class="vt">Esto se agrega a tu cartera</b>
    <div class="bxp-c">${(L.cuentas || []).map(c => `<div><span>${esc(c.n)}</span><b>${usd(c.v)} USDT</b></div>`).join('')}<div><span><b>Total</b></span><b>${usd(tot)} USDT</b></div></div>
    <ul class="vlist">${hayManual ? `<li>${IC.ok}<span>Reemplaza el USDT que cargaste a mano con rendimiento estimado: desde ahora el dato viene de BingX.</span></li>` : ''}
      <li>${IC.info}<span>BingX informa el saldo de cada cuenta en USDT, no a qué precio compraste. El rendimiento en la app se mide <b>desde hoy</b>.</span></li></ul>
    <b class="vt">¿Cómo querés actualizarlo?</b>
    <ul class="vlist cand"><li>${IC.candado}<span><b>Actualizar solo:</b> la clave queda guardada en este celular, <b>cifrada</b> con una llave que no se puede leer ni copiar. Se actualiza cada vez que abrís la app. Podés desconectarla cuando quieras.</span></li>
      <li>${IC.candado}<span><b>Solo esta vez:</b> la clave no se guarda. Para actualizar, repetís la conexión.</span></li></ul></div>
    <div class="actions vpie"><button class="btn" type="button" id="bxUna">Solo esta vez</button><button class="btn primary" type="button" id="bxSola">Actualizar solo</button></div>`, (sh) => {
    const fin = async (guardarla) => {
      try { if (guardarla) await bxGuardarClaves(k, s); else S.bxConn = { ...(S.bxConn || {}), guardada: false, ct: null, iv: null };
        bxImportar(L.cuentas || [], true); cerrarHoja(); location.hash = 'inversiones'; render();
        toast(guardarla ? 'BingX conectado · se actualiza solo' : 'Saldos de BingX importados');
      } catch (e) { toast('No se pudo completar: ' + e.message); }
    };
    $('#bxSola', sh).addEventListener('click', () => fin(true)); $('#bxUna', sh).addEventListener('click', () => fin(false));
  });
}
function fBingxConectado() {
  const c = S.bxConn || {};
  hoja(cab('BingX', 'Conexión de solo lectura') + `<div class="vbody">
    <div class="vhero">${badge('BX', '#1F7A6B')}<div><b>BingX conectado</b><small>${c.guardada ? 'Se actualiza solo al abrir la app' : 'Importado una vez · la clave no se guardó'}</small></div></div>
    <ul class="vlist"><li>${IC.ok}<span>Última actualización: ${c.ultima ? esc(new Date(c.ultima).toLocaleString('es-AR', { hour12: false })) : '—'}</span></li>
    ${c.error ? `<li>${IC.alerta}<span>Último intento falló: ${esc(c.error)}</span></li>` : ''}</ul></div>
    <div class="actions vpie"><button class="btn" type="button" id="bxDesc">Desconectar</button>${c.guardada ? '<button class="btn primary" type="button" id="bxAct">Actualizar ahora</button>' : '<button class="btn primary" type="button" id="bxRe">Volver a conectar</button>'}</div>`, (sh) => {
    $('#bxAct', sh)?.addEventListener('click', async () => { cerrarHoja(); await bxActualizar(false); });
    $('#bxRe', sh)?.addEventListener('click', () => fConectarBingx(3));
    $('#bxDesc', sh).addEventListener('click', async () => { await bxBorrarLlave(); S.posiciones.forEach(z => { if (z.bxCuenta) { z.origen = 'manual'; z.precioHora = 'último dato de BingX'; } }); S.bxConn = null; guardar(); cerrarHoja(); render(); toast('BingX desconectado · la clave se borró del celular'); });
  });
}

/* ---------- BingX: datos DEMO (ficticios) ---------- */
const BXD = { hora: '16/12 12:00',
  spot: [{ a: 'USDT', q: 120.5, pc: 1, p: 1 }, { a: 'BTC', q: 0.0021, pc: 92400, p: 98500 }, { a: 'ETH', q: 0.045, pc: 3550, p: 3420 }, { a: 'SOL', q: 1.2, pc: 168, p: 181 }],
  earn: [{ a: 'USDT', q: 500, apr: 6.2, ayer: 0.085, prod: 'Inversión flexible' }],
  fut: [{ s: 'BTC-USDT', lado: 'Long', x: 3, q: 0.004, entrada: 96200, marca: 98500, margen: 128.27, liq: 64800 }],
  ops: [['12/12', 'Compra', 'BTC', 0.0011, 91800], ['05/12', 'Compra', 'ETH', 0.045, 3550], ['28/11', 'Compra', 'BTC', 0.001, 93060], ['20/11', 'Venta', 'SOL', 0.8, 172], ['14/11', 'Compra', 'SOL', 2, 166.5]],
  mov: [['10/12', 'Depósito', 'USDT', 300, 'TRC20'], ['02/12', 'Depósito', 'USDT', 250, 'TRC20'], ['25/11', 'Retiro', 'USDT', 100, 'TRC20'], ['15/11', 'Depósito', 'USDT', 450, 'BEP20']] };
const usdtArs = () => { const d = S.dolar && S.dolar.v; const c = d && (d.cripto || d.bolsa); return c && c.venta ? { v: c.venta, n: d.cripto ? 'dólar cripto (USDT)' : 'MEP', h: S.dolar.hora } : { v: S.mep || 0, n: 'tipo de cambio cargado', h: '' }; };
function bxCalc() {
  const sp = BXD.spot.map(z => ({ ...z, val: z.q * z.p, cost: z.q * z.pc })), dispo = sp.find(z => z.a === 'USDT').val;
  const act = sp.filter(z => z.a !== 'USDT'), earn = BXD.earn.reduce((s, z) => s + z.q, 0);
  const fut = BXD.fut.map(z => ({ ...z, pnl: (z.marca - z.entrada) * z.q * (z.lado === 'Long' ? 1 : -1) })), futV = fut.reduce((s, z) => s + z.margen + z.pnl, 0);
  const invertido = act.reduce((s, z) => s + z.val, 0) + earn + futV, costo = act.reduce((s, z) => s + z.cost, 0) + earn + fut.reduce((s, z) => s + z.margen, 0);
  return { sp, act, dispo, earn, fut, futV, invertido, total: dispo + invertido, res: invertido - costo, costo };
}
const usd = (v, d = 2) => v.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
function vBingxDemo(v) {
  const c = bxCalc(), tc = usdtArs();
  const fila = (z) => { const r = z.val - z.cost; return `<button type="button" class="row bxa" data-bxa="${z.a}">${badge(z.a.slice(0, 4), '#1F7A6B', 'sm')}<span class="rt"><b>${z.a}</b><small>${z.q.toLocaleString('es-AR', { maximumFractionDigits: 6 })} · compra ${usd(z.pc)} · hoy ${usd(z.p)} USDT</small></span><span class="rv"><b>${usd(z.val)} USDT</b><small class="${r >= 0 ? 'st-ok' : 'neg'}">${r >= 0 ? '+' : ''}${usd(r)} (${pct(z.cost ? r / z.cost : 0, 1, true)})</small></span></button>`; };
  const dist = [['Disponible (spot)', c.dispo], ['Activos spot', c.act.reduce((s, z) => s + z.val, 0)], ['Inversión (earn)', c.earn], ['Futuros (margen + resultado)', c.futV]];
  v.innerHTML = `<div class="demobar">${IC.alerta}<span><b>Simulación DEMO</b> · datos ficticios para ver cómo funcionaría BingX. No vienen de ninguna cuenta y no suman a tu patrimonio.</span></div>
  <section class="hero inv invh bxh"><div class="hero-top"><span class="ht-l">${badge('BX', '#1F7A6B', 'xs')} BingX · total</span><span class="tag demo">DEMO</span></div>
    <span class="hero-amt">${usd(c.total)} <small>USDT</small></span><span class="bx-ars">≈ ${money(c.total * tc.v)}</span>
    <small class="bx-tc">Cotización usada: ${tc.n} ${money(tc.v)}${tc.h ? ' · ' + tc.h : ''} · datos DEMO del ${BXD.hora}</small></section>
  <div class="invsheet">
  <div class="duo bxduo"><div class="kpi"><small>Disponible</small><b>${usd(c.dispo)} USDT</b><span>≈ ${money(c.dispo * tc.v)}</span></div><div class="kpi"><small>Invertido</small><b>${usd(c.invertido)} USDT</b><span class="${c.res >= 0 ? 'st-ok' : 'neg'}">${c.res >= 0 ? '+' : ''}${usd(c.res)} USDT (${pct(c.costo ? c.res / c.costo : 0, 1, true)})</span></div></div>
  ${card(`<h2>Distribución</h2>${dist.map(([n, x]) => `<div class="bxbar"><span>${n}</span><b>${pct(x / c.total, 1)}</b><i style="--w:${(x / c.total * 100).toFixed(1)}%"></i></div>`).join('')}`)}
  ${card(`<div class="ch"><h2>Activos spot</h2><small class="muted">tocá uno para ver el detalle</small></div><div class="list">${c.act.map(fila).join('')}</div>`)}
  ${card(`<h2>Inversión (earn)</h2><div class="list">${BXD.earn.map(z => `<div class="row">${badge('₮', '#1F7A6B', 'sm')}<span class="rt"><b>${z.a} · ${z.prod}</b><small>Tasa informada ${usd(z.apr, 1)}% anual</small></span><span class="rv"><b>${usd(z.q)} USDT</b><small class="st-ok">+${usd(z.ayer, 3)} USDT ayer</small></span></div>`).join('')}</div>`)}
  ${card(`<h2>Futuros</h2><div class="list">${c.fut.map(z => `<div class="row">${badge('F', '#B06F12', 'sm')}<span class="rt"><b>${z.s} · ${z.lado} ${z.x}x</b><small>${z.q} BTC · entrada ${usd(z.entrada, 0)} · marca ${usd(z.marca, 0)} · liquidación ${usd(z.liq, 0)}</small></span><span class="rv"><b>${usd(z.margen)} USDT</b><small class="${z.pnl >= 0 ? 'st-ok' : 'neg'}">${z.pnl >= 0 ? '+' : ''}${usd(z.pnl)} sin realizar</small></span></div>`).join('')}</div>`)}
  ${card(`<div class="tabs2 bxtabs" role="tablist"><button type="button" role="tab" aria-selected="${UI.bxTab !== 'mov'}" data-bxt="ops">Operaciones</button><button type="button" role="tab" aria-selected="${UI.bxTab === 'mov'}" data-bxt="mov">Depósitos y retiros</button></div>
    <div class="list">${UI.bxTab === 'mov' ? BXD.mov.map(([f, t, a, q, red]) => `<div class="row">${badge(t === 'Depósito' ? '↓' : '↑', t === 'Depósito' ? '#1D7A50' : '#B3261E', 'sm')}<span class="rt"><b>${t} de ${a}</b><small>${f} · red ${red}</small></span><span class="rv"><b class="${t === 'Depósito' ? 'st-ok' : 'neg'}">${t === 'Depósito' ? '+' : '−'}${usd(q)} ${a}</b></span></div>`).join('')
      : BXD.ops.map(([f, t, a, q, p]) => `<div class="row">${badge(a.slice(0, 3), '#1F7A6B', 'sm')}<span class="rt"><b>${t} de ${a}</b><small>${f} · ${q} a ${usd(p)} USDT</small></span><span class="rv"><b>${usd(q * p)} USDT</b></span></div>`).join('')}</div>`)}
  <details class="ap card bxtec"><summary>Qué consultaría la app con tu clave (solo lectura)</summary><ul class="vlist">${[['Saldos de todas las cuentas', BX.rutas.todo], ['Activos spot', BX.rutas.spot], ['Posiciones de futuros', BX.rutas.futPos], ['Movimientos de futuros', BX.rutas.futMov], ['Historial de órdenes spot', BX.rutas.ordenes], ['Depósitos', BX.rutas.depositos], ['Retiros', BX.rutas.retiros], ['Cotizaciones (pública)', BX.rutas.precio]].map(([n, r]) => `<li>${IC.ok}<span>${n}<br><code>${r}</code></span></li>`).join('')}</ul><p class="muted small">La app nunca usa las rutas de órdenes, transferencias ni retiros, y la clave se crea solo con permiso de lectura.</p></details>
  </div>`;
  $$('[data-bxt]', v).forEach(b => b.addEventListener('click', () => { UI.bxTab = b.dataset.bxt; render(); }));
  $$('[data-bxa]', v).forEach(b => b.addEventListener('click', () => fBxActivo(b.dataset.bxa)));
}
function fBxActivo(a) {
  const z = bxCalc().sp.find(y => y.a === a), tc = usdtArs(), r = z.val - z.cost, ops = BXD.ops.filter(o => o[2] === a);
  hoja(cab(a + ' · DEMO', 'Detalle del activo en BingX') + `<div class="vbody"><div class="bxdet"><span>Valuación</span><b>${usd(z.val)} USDT</b><small>≈ ${money(z.val * tc.v)}</small></div>
    <div class="list"><div class="row"><span class="rt"><b>Cantidad</b></span><span class="rv"><b>${z.q.toLocaleString('es-AR', { maximumFractionDigits: 6 })}</b></span></div>
    <div class="row"><span class="rt"><b>Precio promedio de compra</b></span><span class="rv"><b>${usd(z.pc)} USDT</b></span></div>
    <div class="row"><span class="rt"><b>Precio actual</b><small>DEMO</small></span><span class="rv"><b>${usd(z.p)} USDT</b></span></div>
    <div class="row"><span class="rt"><b>Resultado</b></span><span class="rv"><b class="${r >= 0 ? 'st-ok' : 'neg'}">${r >= 0 ? '+' : ''}${usd(r)} USDT (${pct(z.cost ? r / z.cost : 0, 1, true)})</b></span></div></div>
    <h4 class="fi-h">Operaciones de ${a}</h4><div class="list">${ops.map(([f, t, , q, p]) => `<div class="row"><span class="rt"><b>${t}</b><small>${f}</small></span><span class="rv"><b>${q} a ${usd(p)}</b></span></div>`).join('') || '<p class="muted small">Sin operaciones.</p>'}</div>
    <span class="simu">Datos DEMO · ficticios</span></div>`);
}

/* ---------- BingX: flujo de conexión ---------- */
function fConectarBingx(paso = 1) {
  const dots = `<div class="vsteps">${[1, 2, 3].map(i => `<i class="${i < paso ? 'ok' : i === paso ? 'on' : ''}"></i>`).join('')}<span>Paso ${paso} de 3</span></div>`;
  let body = '', pie = '';
  if (paso === 1) {
    body = `<div class="vhero">${marca('BingX', 'BX', '', true)}<div><b>Conectar tu cuenta de BingX</b><small>Mediante una clave de API de solo lectura</small></div></div>
      <ul class="vlist"><li>${IC.ok}<span>Trae saldos, activos spot, inversión (earn), futuros, operaciones, depósitos y retiros.</span></li><li>${IC.ok}<span>Con permiso <b>solo de lectura</b>: la app no puede operar, transferir ni retirar.</span></li><li>${IC.ok}<span>La firma de cada consulta se hace en tu celular: la clave secreta no pasa por ningún servidor.</span></li></ul>
      <div class="cfg-why">${IC.info}<span>Primero se <b>prueba</b> la conexión con tu clave. Si sale todo bien, la <b>aprobás</b> y tus saldos entran a la cartera.</span></div>`;
    pie = `<button class="btn" type="button" data-cerrar>Cancelar</button><button class="btn primary" type="button" id="bxSig">Cómo crear la clave</button>`;
  } else if (paso === 2) {
    body = `<b class="vt">En BingX (afuera de esta app)</b><ol class="vnum">
      <li>Entrá a BingX y abrí tu <b>Perfil</b> → <b>Gestión de API</b>.</li><li>Tocá <b>Crear API</b>.</li><li>Ponele un nombre: <b>Neto (solo lectura)</b>.</li>
      <li>Dejá marcado <b>solo Lectura</b>.</li><li>Dejá <b>desmarcados</b> Trading, Transferencias y Retiros.</li>
      <li><b>Lista blanca de IP: dejala vacía.</b> La app consulta desde tu celular, que no tiene una IP fija. BingX informa que las claves de solo lectura no vencen aunque no tengan IP.</li>
      <li>Completá la verificación de seguridad que te pida BingX.</li><li>Guardá la <b>API Key</b> y la <b>Secret Key</b> en un lugar seguro (la secreta se muestra una sola vez).</li><li>Volvé a esta app para completar la conexión.</li></ol>
      <div class="vmock"><span class="vm-h">Permisos que tenés que dejar <em>(esquema)</em></span><div class="vm-perm ok">${IC.ok}<span>Lectura</span><b>Marcado</b></div><div class="vm-perm no">${IC.x}<span>Trading</span><b>Sin marcar</b></div><div class="vm-perm no">${IC.x}<span>Transferencias</span><b>Sin marcar</b></div><div class="vm-perm no">${IC.x}<span>Retiros</span><b>Sin marcar</b></div></div>
      <div class="cfg-why">${IC.candado}<span>Nunca compartas las claves por chat, correo ni con nadie: solo se escriben en esta app, en tu celular.</span></div>`;
    pie = `<button class="btn" type="button" id="bxAtras">Atrás</button><button class="btn primary" type="button" id="bxSig">Ya la creé</button>`;
  } else {
    body = `<b class="vt">Probar la conexión</b><form class="frm" id="fBx" novalidate><label>API Key<input name="k" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pegala acá"></label><label>Secret Key<input name="s" type="password" autocomplete="off" autocapitalize="off" placeholder="Pegala acá"></label></form>
      <ul class="vlist cand"><li>${IC.candado}<span>Es una <b>prueba</b>: las claves quedan solo en la memoria mientras dura y <b>no se guardan</b>. Al cerrar esta ventana se borran.</span></li><li>${IC.candado}<span>La app primero revisa los permisos: si la clave puede operar, transferir o retirar, la rechaza y no lee nada más.</span></li><li>${IC.candado}<span>Los montos se ven solo acá. El botón Copiar arma un resumen sin montos.</span></li></ul>
      <div id="bxRes"></div>`;
    pie = `<button class="btn" type="button" id="bxAtras">Atrás</button><button class="btn primary" type="button" id="bxProbar">Probar conexión</button>`;
  }
  hoja(cab('BingX', 'Conectar cuenta') + dots + `<div class="vbody">${body}</div><div class="actions vpie">${pie}</div>`, (s) => {
    $('#bxSig', s)?.addEventListener('click', () => fConectarBingx(paso + 1));
    $('#bxAtras', s)?.addEventListener('click', () => fConectarBingx(paso - 1));
    $('#bxProbar', s)?.addEventListener('click', async (ev) => {
      const k = $('[name=k]', s).value.trim(), sc = $('[name=s]', s).value.trim(), res = $('#bxRes', s), bt = ev.currentTarget;
      if (!k || !sc) { toast('Pegá la API Key y la Secret Key'); return; }
      if (!window.Capacitor) { res.innerHTML = `<div class="vaviso">${IC.alerta}<span>La prueba funciona desde la app instalada en Android. En el navegador, BingX bloquea la consulta.</span></div>`; return; }
      bt.disabled = true; bt.textContent = 'Probando…';
      const pinta = (L) => { res.innerHTML = `<div class="bxprueba">${L.map(z => `<div class="bxp ${z.ok ? 'ok' : 'no'}">${z.ok ? IC.ok : IC.x}<span><b>${esc(z.t)}</b><small>${esc(z.d)}</small></span></div>`).join('')}${(L.cuentas || []).length ? `<div class="bxp-c">${L.cuentas.map(c => `<div><span>${esc(c.n)}</span><b>${usd(c.v)} USDT</b></div>`).join('')}</div>` : ''}</div>`; };
      const L = await bxPrueba(k, sc, pinta); pinta(L);
      const okClave = !L.some(z => !z.ok && (z.t === 'Clave y firma' || z.t === 'Permisos' || z.t === 'Conexión con BingX')), okSaldos = L.some(z => z.ok && z.t === 'Resumen por cuenta');
      const pie = $('.vpie', s);
      pie.innerHTML = `<button class="btn" type="button" id="bxCopiar">Copiar resultado</button>${okClave && okSaldos ? '<button class="btn primary" type="button" id="bxAprobar">Aprobar y conectar</button>' : '<button class="btn primary" type="button" id="bxOtra">Probar de nuevo</button>'}`;
      $('#bxCopiar', s).addEventListener('click', () => navigator.clipboard.writeText(bxReporte(L, false)).then(() => toast('Resultado copiado, sin montos')).catch(() => toast('No se pudo copiar')));
      $('#bxAprobar', s)?.addEventListener('click', () => fAprobarBingx(L, k, sc));
      $('#bxOtra', s)?.addEventListener('click', () => fConectarBingx(3));
    }, { once: true });
  });
  $('#sheet').dataset.guia = 'bingx-' + paso;
}

/* ---------- USDT cargado a mano con rendimiento diario estimado ---------- */
function fUsdtEstimado() {
  form({ titulo: 'USDT en inversión (a mano)', sub: 'BingX · rendimiento diario estimado', guia: 'usdt', fin: finAlta,
    campos: `<div class="cfg-why">${IC.info}<span>Cargá cuánto USDT tenés en inversión y la tasa anual que te muestra BingX. La app suma todos los días el rendimiento <b>estimado</b> con esa tasa. Si BingX cambia la tasa, actualizala acá.</span></div>
      <div class="two"><label>USDT en inversión<input name="q" inputmode="decimal" placeholder="0"></label><label>Tasa anual (%)<input name="apr" inputmode="decimal" placeholder="Ej.: 6"></label></div>
      <label>Desde<input type="date" name="f" value="${hoyISO()}"></label>`,
    validar: (x) => [!(num(x.q) > 0) && { t: 'Ingresá cuánto USDT tenés.' }, !(num(x.apr) >= 0 && num(x.apr) < 100) && { t: 'Ingresá la tasa anual.' }].filter(Boolean),
    efecto: (x) => num(x.q) > 0 ? `rinde ≈ <b>${usd(num(x.q) * num(x.apr) / 100 / 365, 4)} USDT por día</b> (estimado)` : '',
    aplicar: (x) => { let p = S.plataformas.find(y => y.tipoCat === 'bingx');
      if (!p) { p = { id: 'pl' + uid(), nombre: 'BingX', sigla: 'BX', moneda: 'USD', tipoCat: 'bingx' }; S.plataformas.push(p); COL_PLAT[p.id] = '#1F7A6B'; S.cuentas.push({ id: 'cash-' + p.id, nombre: 'Disponible en BingX', plataforma: p.id, moneda: 'USD', saldo: 0 }); }
      const pos0 = { id: 'ps' + uid(), plat: p.id, ticker: 'USDT', nombre: 'USDT en inversión', clase: 'Cripto', expo: 'Dólar', moneda: 'USD', cant: num(x.q), precio: 1, costo: num(x.q), origen: 'manual', precioFuente: 'estimado', rinde: { base: num(x.q), apr: num(x.apr), desde: x.f } };
      S.posiciones.push(pos0); acumularRendimientos(); return { ids: [p.id], titulo: 'USDT agregado', toast: 'USDT agregado · rendimiento diario estimado' }; } });
}
function acumularRendimientos() {
  if (!S) return; let cambio = false;
  S.posiciones.forEach(p => { if (!p.rinde) return; const d = Math.max(0, Math.floor((Date.parse(hoyISO()) - Date.parse(p.rinde.desde)) / 864e5));
    const q = p.rinde.base * Math.pow(1 + p.rinde.apr / 100 / 365, d); if (Math.abs(q - p.cant) > 1e-9) { p.cant = q; cambio = true; } p.precioHora = `estimado · ${d} días a ${p.rinde.apr}%`; });
  if (cambio) guardar();
}

/* ================= render ================= */
function render() {
  RO.forEach(r => r.disconnect()); RO = [];
  if (!S) return;
  let [r, qs] = ruta().split('?'); if (r === 'analisis') r = 'analisis-gastos';
  if (qs) { const P = new URLSearchParams(qs);
    if (r === 'movimientos') UI.filtro = { tipo: P.get('tipo') || '', cuenta: P.get('cuenta') || '', ent: P.get('ent') || '', q: '', mes: P.get('mes') || '', orden: 'fd' };
    if (r === 'analisis-cartera' && P.get('per')) UI.per = P.get('per');
    if (r.startsWith('gastos-')) UI.gx = { tipo: '', cat: P.get('cat') || '', medio: P.get('medio') || '', q: '', orden: 'fd', mes: r.slice(7) };
    history.replaceState(null, '', '#' + r); }
  const sec = seccionDe(r), c = calc();
  const T = { configurar: 'Configuración inicial', inicio: 'Inicio', patrimonio: 'Patrimonio total', finanzas: 'Finanzas', movimientos: 'Movimientos', prestamos: 'Préstamos', tarjetas: 'Tarjetas de crédito', deudas: 'Compromisos a pagar', inversiones: 'Inversiones', operaciones: 'Historial de operaciones', 'analisis-gastos': 'Análisis', 'analisis-cartera': 'Análisis', metas: 'Metas', oportunidades: 'Radar' };
  let t = T[r];
  if (r.startsWith('entidad-')) t = S.entidades.find(e => e.id === r.slice(8))?.nombre; if (r.startsWith('tarjeta-')) { const x = tarjeta(r.slice(8)); t = x ? x.nombre : ''; }
  if (r.startsWith('plataforma-')) t = plat(r.slice(11))?.nombre; if (r.startsWith('activo-')) t = pos(r.slice(7))?.ticker; if (r.startsWith('oportunidad-')) t = 'Recomendación'; if (r === 'aprende' || r.startsWith('aprende-t-')) t = 'Aprendé'; if (r.startsWith('aprende-eje-')) t = APR_EJES.find(z => z.k === r.slice(12))?.t || 'Aprendé'; if (r === 'aprende-fuentes') t = 'Fuentes';
  if (r.startsWith('mes-')) t = 'Gastos de ' + mesLargo(r.slice(4)); if (r.startsWith('medios-')) t = 'Medios de pago'; if (r === 'ajustes') t = 'Ajustes';
  if (r.startsWith('gastos-')) t = 'Movimientos de ' + mesLargo(r.slice(7)); if (r.startsWith('cat-')) t = cat(r.slice(4, -8)).corto; if (r.startsWith('meta-')) t = S.metas.find(m => m.id === r.slice(5))?.nombre || 'Meta'; if (r.startsWith('clase-')) t = decodeURIComponent(r.slice(6));
  t = { categorias: 'Categorías', disponible: 'Disponible del mes', liquido: 'Dinero disponible', aportes: 'Aportes y retiros', 'cartera-rendimiento': 'Rendimiento', 'cartera-diversificacion': 'Diversificación', 'bingx-demo': 'BingX · simulación' }[r] || t;
  const back = volver(r);
  $('#top').innerHTML = `${back ? `<a class="back" href="#${back}" aria-label="Volver">${IC.atras}</a>` : ''}<h1>${esc(t || 'Inicio')}</h1>${S.modo === 'propio' ? '' : '<span class="demo-tag">DEMO</span>'}<button type="button" class="tema-b" id="bTema" aria-label="${temaOscuro() ? 'Pasar a modo claro' : 'Pasar a modo oscuro'}">${temaOscuro() ? IC.sol : IC.luna}</button><a class="avatar" href="#ajustes" aria-label="Cuenta y ajustes">${avatarInner()}</a>`;
  $('#bTema').addEventListener('click', () => { aplicarTema(temaOscuro() ? 'light' : 'dark'); render(); toast(temaOscuro() ? 'Modo oscuro' : 'Modo claro'); });
  const uni = universoDe(r), v0 = $('#view'); if (document.body.dataset.uni !== uni) { v0.classList.remove('fade'); void v0.offsetWidth; v0.classList.add('fade'); }
  document.body.dataset.sec = sec; document.body.dataset.uni = uni;
  const nav = SECC.map(([id, n, ic]) => `<a href="#${id}" ${sec === id ? 'aria-current="page"' : ''}><span class="nic">${ic}</span><span>${n}</span></a>`).join('');
  $('#side nav').innerHTML = nav; $('#bottom').innerHTML = nav;
  const v = $('#view');
  const V = { inicio: () => vInicio(v, c), patrimonio: () => vPatrimonio(v, c), finanzas: () => vFinanzas(v, c), tarjetas: () => vTarjetas(v), deudas: () => vDeudas(v, c), prestamos: () => vPrestamos(v, c), movimientos: () => vMovimientos(v),
    configurar: () => vConfigurar(v, c), inversiones: () => vInversiones(v, c), operaciones: () => vOperaciones(v), 'analisis-gastos': () => vGastos(v, c), 'analisis-cartera': () => vCartera(v, c), metas: () => vMetas(v, c), oportunidades: () => vOportunidades(v, c), ajustes: () => vAjustes(v), categorias: () => vCategorias(v, c), disponible: () => vDisponible(v, c), liquido: () => vLiquido(v, c), aportes: () => vAportes(v, c), 'cartera-rendimiento': () => vCarteraRend(v, c), 'cartera-diversificacion': () => vCarteraDiv(v, c) };
  if (S.modo === 'propio' && r === 'oportunidades') { vOportPropio(v); return; }
  if (r === 'aprende') { vAprende(v); return; } if (r.startsWith('aprende-eje-')) { vAprendeEje(v, r.slice(12)); return; } if (r.startsWith('aprende-t-')) { vAprendeTema(v, r.slice(10)); return; } if (r === 'aprende-fuentes') { vAprendeFuentes(v); return; }
  if (S.modo === 'propio' && r === 'inversiones') { vInversionesPropio(v, c); return; }
  if (r === 'bingx-demo') { location.hash = 'inversiones'; return; }
  if (S.modo === 'propio' && ['analisis-cartera', 'cartera-rendimiento'].includes(r)) { if (r === 'cartera-rendimiento') { UI.ac = UI.ac || {}; UI.ac.s = 'evolucion'; } vCarteraPropio(v, c); return; }
  if (false) { v.innerHTML = card(`<div class="estvac">${IC.analisis}<span><b>El análisis de tu cartera se arma con el tiempo</b><small>La app guarda una foto de tu cartera cada mes. Con la primera foto vas a ver acá la evolución y el rendimiento. Mientras tanto podés ver cómo está repartida.</small></span><a class="btn sm" href="#cartera-diversificacion">Ver diversificación</a></div>`); return; }
  if (S.modo === 'propio' && r === 'inicio') { enSetup() ? vBienvenida(v) : vInicioPropio(v, c); return; }
  if (V[r]) V[r](); else if (r.startsWith('entidad-')) vEntidad(v, r.slice(8)); else if (r.startsWith('tarjeta-')) vTarjeta(v, r.slice(8));
  else if (r.startsWith('mes-')) vMes(v, r.slice(4)); else if (r.startsWith('gastos-')) vGastosMes(v, r.slice(7)); else if (r.startsWith('clase-')) vClase(v, decodeURIComponent(r.slice(6)), c); else if (r.startsWith('cat-')) vCategoria(v, r.slice(4, -8), r.slice(-7)); else if (r.startsWith('meta-')) vMetaDet(v, r.slice(5), c); else if (r.startsWith('medios-')) vMedios(v, r.slice(7));
  else if (r.startsWith('plataforma-')) vPlataforma(v, r.slice(11), c); else if (r.startsWith('activo-')) vActivo(v, r.slice(7)); else if (r.startsWith('oportunidad-')) vOportunidad(v, r.slice(12), c); else vInicio(v, c);
}
window.__cfp = { _resetFci: () => { FCI_LTS = 0; }, render: () => render(), calc: () => calc(), estado: () => S, metas: () => S.metas.map(m => [m.nombre, avanceMeta(m).estado, Math.round(avanceMeta(m).pct * 100)]) };
addEventListener('hashchange', () => { if (!S) return; render(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); });
iniciar();
}
