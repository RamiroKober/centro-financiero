/* DATOS DEMO v4 — ficticios. No son tu patrimonio real ni cotizaciones actuales. */
const HIST_MOVS = (() => {
  const base = [['Alquiler', 'Vivienda y servicios', 'banco', 'Transferencia', 0.52, 2], ['Supermercado', 'Alimentación', 'mp', null, 0.09, 5], ['Supermercado', 'Alimentación', 'visa', null, 0.09, 18],
    ['Nafta', 'Transporte', 'visa', null, 0.05, 9], ['Luz e internet', 'Vivienda y servicios', 'banco', 'Débito', 0.07, 10], ['Salida', 'Ocio', 'visa', null, 0.06, 14], ['Farmacia', 'Salud', 'efectivo', null, 0.03, 16],
    ['Suscripciones', 'Ocio', 'visa', null, 0.02, 19], ['SUBE y peajes', 'Transporte', 'mp', null, 0.03, 22], ['Varios', 'Otros', 'efectivo', null, 0.04, 26]];
  const meses = [['2026-01', 1180000, 640000], ['2026-02', 1180000, 612000], ['2026-03', 1220000, 668000], ['2026-04', 1220000, 651000], ['2026-05', 1250000, 679000], ['2026-06', 1250000, 690000], ['2026-07', 1830000, 760000], ['2026-08', 1300000, 705000], ['2026-09', 1300000, 742000], ['2026-10', 1350000, 698000]];
  const out = [];
  meses.forEach(([mes, ing, gas], k) => {
    const agui = mes === '2026-07'; out.push({ id: 'h' + k + 'i', fecha: mes + '-01T09:00', tipo: 'ingreso', desc: agui ? 'Sueldo + aguinaldo' : 'Sueldo', sub: agui ? 'Extraordinario' : 'Habitual', importe: ing, moneda: 'ARS', cuenta: 'banco' });
    let resto = gas;
    base.forEach(([d, c, cta, medio, w, dia], j) => { const imp = j === base.length - 1 ? resto : Math.round(gas * w * (1 + ((k + j) % 3 - 1) * 0.08) / 100) * 100; resto -= imp;
      const m = { id: 'h' + k + '_' + j, fecha: mes + '-' + String(dia).padStart(2, '0') + 'T' + String(9 + j).padStart(2, '0') + ':00', tipo: 'gasto', desc: d, cat: c, importe: imp, moneda: 'ARS', consumo: imp };
      if (cta === 'visa') m.tarjeta = 'visa'; else { m.cuenta = cta; if (medio) m.medio = medio; } out.push(m); });
  });
  return out;
})();
/* categorías v4: ids estables; el nombre y el ícono los puede cambiar el usuario */
const CAT_V3 = { 'Alimentación': 'alimentacion', 'Vivienda y servicios': 'vivienda', 'Transporte': 'transporte', 'Salud': 'salud', 'Ocio': 'entretenimiento', 'Educación': 'educacion', 'Indumentaria': 'compras', 'Otros': 'otros' };
const remapCats = (d) => { d.movs.forEach(m => { if (m.cat && CAT_V3[m.cat]) m.cat = m.desc === 'Luz e internet' ? 'servicios' : CAT_V3[m.cat]; }); return d; };
window.DEMO_INICIAL = (nombre) => remapCats({
  version: 4,
  perfil: { tipo: 'inicial', avatar: '', foto: '' },
  usuario: nombre || '',
  prefs: { aviso: 'A', notif: { tarjeta: { app: true, mail: true, dias: 5 }, resumen: { app: true, mail: true }, meta: { app: true, mail: true }, prestamo: { app: true, mail: false, dias: 15 } } },
  correos: [],
  mep: 1500, // tipo de cambio DEMO (ARS por USD); USDT = 1 USD
  hoy: '2026-12-13',
  /* FINANZAS: dónde está tu dinero líquido, agrupado por entidad */
  entidades: [
    { id: 'banco', nombre: 'Banco Demo', sigla: 'BD', tipo: 'Cuenta bancaria', cuentas: ['banco'] },
    { id: 'mp', nombre: 'Mercado Pago', sigla: 'MP', tipo: 'Billetera virtual', cuentas: ['mp'] },
    { id: 'efectivo', nombre: 'Efectivo', sigla: '$', tipo: 'Efectivo', cuentas: ['efectivo', 'efectivocasa', 'efectivousd'] },
    { id: 'dolares', nombre: 'Dólares', sigla: 'US$', tipo: 'Cuenta en dólares', cuentas: ['bancousd'] }],
  cuentas: [
    { id: 'banco', nombre: 'Caja de ahorro en pesos', entidad: 'banco', detalle: 'Banco Demo · CA $ ···4821', moneda: 'ARS', saldo: 638600 },
    { id: 'mp', nombre: 'Mercado Pago', entidad: 'mp', detalle: 'Saldo en cuenta', moneda: 'ARS', saldo: 145000 },
    { id: 'efectivo', nombre: 'Billetera en pesos', entidad: 'efectivo', detalle: 'Efectivo que llevás encima', moneda: 'ARS', saldo: 25000 },
    { id: 'efectivocasa', nombre: 'Pesos guardados en casa', entidad: 'efectivo', detalle: 'Efectivo guardado', moneda: 'ARS', saldo: 35000 },
    { id: 'efectivousd', nombre: 'Dólares guardados en casa', entidad: 'efectivo', detalle: 'Billetes en dólares', moneda: 'USD', saldo: 300 },
    { id: 'bancousd', nombre: 'Cuenta en dólares', entidad: 'dolares', detalle: 'Banco Demo · CA US$ ···9033', moneda: 'USD', saldo: 1200 },
    /* INVERSIONES: dinero sin invertir dentro de cada plataforma (cuenta como invertido) */
    { id: 'cash-balanz', nombre: 'Disponible en Balanz', plataforma: 'balanz', moneda: 'ARS', saldo: 90000 },
    { id: 'cash-iol', nombre: 'Disponible en IOL', plataforma: 'iol', moneda: 'ARS', saldo: 0 },
    { id: 'cash-bingx', nombre: 'Disponible en BingX', plataforma: 'bingx', moneda: 'USD', saldo: 40 }],
  tarjetas: [
    { id: 'visa', nombre: 'Visa', emisor: 'Banco Demo', red: 'Visa', cierre: '2026-12-26', vence: '2027-01-05', abierto: 164700,
      resumen: { periodo: 'Noviembre 2026', cierre: '2026-11-26', vence: '2026-12-18', total: 182000, minimo: 27300, pagado: 0, origen: 'Carga manual' } },
    { id: 'master', nombre: 'Mastercard', emisor: 'Banco Dos (demo)', red: 'Mastercard', cierre: '2026-12-10', vence: '2026-12-22', abierto: 48000, resumen: null }],
  prestamos: [{ id: 'p1', sentido: 'dado', persona: 'Juan (demo)', moneda: 'ARS', capital: 100000, saldo: 100000, vence: '2027-02-12' }],
  plataformas: [
    { id: 'balanz', nombre: 'Balanz', sigla: 'BZ' }, { id: 'iol', nombre: 'IOL', sigla: 'IOL' }, { id: 'bingx', nombre: 'BingX', sigla: 'BX' }],
  posiciones: [
    { id: 'spy', plat: 'balanz', ticker: 'SPY', nombre: 'CEDEAR S&P 500', clase: 'CEDEAR', expo: 'Dólar vía CEDEAR', moneda: 'ARS', cant: 60, precio: 21000, costo: 1100000 },
    { id: 'ko', plat: 'balanz', ticker: 'KO', nombre: 'CEDEAR Coca-Cola', clase: 'CEDEAR', expo: 'Dólar vía CEDEAR', moneda: 'ARS', cant: 3, precio: 32000, costo: 85000 },
    { id: 'meli', plat: 'balanz', ticker: 'MELI', nombre: 'CEDEAR MercadoLibre', clase: 'CEDEAR', expo: 'Dólar vía CEDEAR', moneda: 'ARS', cant: 2, precio: 21000, costo: 46000 },
    { id: 'pamp', plat: 'balanz', ticker: 'PAMP', nombre: 'Acción Pampa (demo)', clase: 'Acción', expo: 'Pesos', moneda: 'ARS', cant: 20, precio: 4300, costo: 92000 },
    { id: 'fcirf', plat: 'balanz', ticker: 'FCI-RF', nombre: 'FCI Renta Fija Demo', clase: 'FCI', expo: 'Pesos', moneda: 'ARS', cant: 20000, precio: 15, costo: 280000 },
    { id: 'fcimm', plat: 'iol', ticker: 'FCI-MM', nombre: 'FCI Money Market Demo', clase: 'FCI', expo: 'Pesos', moneda: 'ARS', cant: 96000, precio: 12.5, costo: 1150000 },
    { id: 'fcimix', plat: 'iol', ticker: 'FCI-MIX', nombre: 'FCI Mixto Demo', clase: 'FCI', expo: 'Pesos', moneda: 'ARS', cant: 200000, precio: 1.25, costo: 270000 },
    { id: 'al30', plat: 'iol', ticker: 'AL30', nombre: 'Bono soberano (demo)', clase: 'Bono', expo: 'Dólar', moneda: 'ARS', cant: 100, precio: 900, costo: 85000 },
    { id: 'usdt', plat: 'bingx', ticker: 'USDT', nombre: 'USDT Earn flexible', clase: 'Stablecoin', expo: 'Dólar', moneda: 'USD', cant: 180, precio: 1, costo: 170 },
    { id: 'btc', plat: 'bingx', ticker: 'BTC', nombre: 'Bitcoin', clase: 'Cripto', expo: 'Cripto', moneda: 'USD', cant: 0.002, precio: 90000, costo: 200 }],
  metas: [
    { id: 'notebook', nombre: 'Notebook nueva', objetivo: 600000, moneda: 'ARS', fecha: '2027-01', inicial: 0, fuentes: { liquido: true, inversiones: false, inicial: false }, icono: 'compu', estado: 'activa', notificada: true },
    { id: 'viaje', nombre: 'Viaje', objetivo: 1200000, moneda: 'ARS', fecha: '2027-07', inicial: 150000, fuentes: { liquido: true, inversiones: false, inicial: true }, icono: 'viaje', estado: 'activa' },
    { id: 'mudanza', nombre: 'Mudanza', objetivo: 2500000, moneda: 'ARS', fecha: '', inicial: 0, fuentes: { liquido: true, inversiones: false, inicial: true }, icono: 'caja', estado: 'activa' },
    { id: 'auto', nombre: 'Vehículo usado', objetivo: 7000, moneda: 'USD', fecha: '2028-06', inicial: 0, fuentes: { liquido: true, inversiones: true, inicial: false }, icono: 'auto', estado: 'activa' },
    { id: 'vivienda', nombre: 'Anticipo de vivienda', objetivo: 20000, moneda: 'USD', fecha: '2031-12', inicial: 0, fuentes: { liquido: false, inversiones: true, inicial: false }, icono: 'casa', estado: 'activa' }],
  categorias: [
    { id: 'alimentacion', corto: 'Alimentación', ic: 'cat_cubiertos', col: '#8068C7' }, { id: 'vivienda', corto: 'Vivienda', ic: 'cat_casa', col: '#477DC4' },
    { id: 'servicios', corto: 'Servicios', ic: 'cat_enchufe', col: '#263B5A' }, { id: 'transporte', corto: 'Transporte', ic: 'cat_auto', col: '#48A8BD' },
    { id: 'entretenimiento', corto: 'Entretenimiento', ic: 'cat_ticket', col: '#A18BD8' }, { id: 'salud', corto: 'Salud', ic: 'cat_salud', col: '#C9733A' },
    { id: 'educacion', corto: 'Educación', ic: 'cat_libro', col: '#668CD0' }, { id: 'compras', corto: 'Compras', ic: 'cat_bolsa', col: '#3E9B7A' },
    { id: 'otros', corto: 'Otros', ic: 'cat_otros', col: '#9AA4B5', fija: true }],
  movs: [
    ...HIST_MOVS,
    /* noviembre (DEMO) */
    { id: 'n1', fecha: '2026-11-01T09:00', tipo: 'ingreso', desc: 'Sueldo', sub: 'Habitual', importe: 1350000, moneda: 'ARS', cuenta: 'banco' },
    { id: 'n2', fecha: '2026-11-02T10:00', tipo: 'gasto', desc: 'Alquiler', cat: 'Vivienda y servicios', importe: 380000, moneda: 'ARS', cuenta: 'banco', medio: 'Transferencia', consumo: 380000 },
    { id: 'n3', fecha: '2026-11-04T19:20', tipo: 'gasto', desc: 'Supermercado', cat: 'Alimentación', importe: 58000, moneda: 'ARS', cuenta: 'mp', consumo: 58000 },
    { id: 'n4', fecha: '2026-11-07T18:10', tipo: 'gasto', desc: 'Supermercado', cat: 'Alimentación', importe: 64000, moneda: 'ARS', tarjeta: 'visa', consumo: 64000 },
    { id: 'n5', fecha: '2026-11-09T08:40', tipo: 'gasto', desc: 'Nafta', cat: 'Transporte', importe: 33000, moneda: 'ARS', tarjeta: 'visa', consumo: 33000 },
    { id: 'n6', fecha: '2026-11-10T12:00', tipo: 'gasto', desc: 'Luz e internet', cat: 'Vivienda y servicios', importe: 52000, moneda: 'ARS', cuenta: 'banco', medio: 'Débito', consumo: 52000 },
    { id: 'n7', fecha: '2026-11-14T21:30', tipo: 'gasto', desc: 'Cena', cat: 'Ocio', importe: 45000, moneda: 'ARS', tarjeta: 'visa', consumo: 45000 },
    { id: 'n8', fecha: '2026-11-17T16:00', tipo: 'gasto', desc: 'Farmacia', cat: 'Salud', importe: 21000, moneda: 'ARS', cuenta: 'mp', consumo: 21000 },
    { id: 'n9', fecha: '2026-11-19T10:00', tipo: 'gasto', desc: 'Suscripciones', cat: 'Ocio', importe: 15900, moneda: 'ARS', tarjeta: 'visa', consumo: 15900 },
    { id: 'n10', fecha: '2026-11-22T08:00', tipo: 'gasto', desc: 'SUBE y peajes', cat: 'Transporte', importe: 20000, moneda: 'ARS', cuenta: 'mp', consumo: 20000 },
    { id: 'n11', fecha: '2026-11-24T17:45', tipo: 'gasto', desc: 'Zapatillas', cat: 'Indumentaria', importe: 24100, moneda: 'ARS', tarjeta: 'visa', consumo: 24100 },
    { id: 'n12', fecha: '2026-11-05T11:00', tipo: 'transferencia', desc: 'Aporte a IOL', importe: 180000, moneda: 'ARS', cuenta: 'banco', destino: 'cash-iol', aporte: 180000 },
    /* diciembre (DEMO) */
    { id: 'm1', fecha: '2026-12-01T09:00', tipo: 'ingreso', desc: 'Sueldo', sub: 'Habitual', importe: 1400000, moneda: 'ARS', cuenta: 'banco' },
    { id: 'm2', fecha: '2026-12-02T10:15', tipo: 'gasto', desc: 'Alquiler', cat: 'Vivienda y servicios', importe: 380000, moneda: 'ARS', cuenta: 'banco', medio: 'Transferencia', consumo: 380000 },
    { id: 'm3', fecha: '2026-12-03T19:40', tipo: 'gasto', desc: 'Supermercado', cat: 'Alimentación', importe: 62400, moneda: 'ARS', cuenta: 'mp', consumo: 62400 },
    { id: 'm15', fecha: '2026-12-03T17:00', tipo: 'gasto', desc: 'Ropa de verano', cat: 'Indumentaria', importe: 48000, moneda: 'ARS', tarjeta: 'master', consumo: 48000 },
    { id: 'm4', fecha: '2026-12-04T11:00', tipo: 'transferencia', desc: 'Aporte a Balanz', importe: 200000, moneda: 'ARS', cuenta: 'banco', destino: 'cash-balanz', aporte: 200000 },
    { id: 'm5', fecha: '2026-12-04T11:20', tipo: 'compra', desc: 'Compra SPY', importe: 105000, comision: 300, moneda: 'ARS', cuenta: 'cash-balanz', plat: 'balanz', pos: 'spy', cant: 5 },
    { id: 'm6', fecha: '2026-12-05T08:30', tipo: 'gasto', desc: 'Nafta', cat: 'Transporte', importe: 35000, moneda: 'ARS', tarjeta: 'visa', consumo: 35000 },
    { id: 'm7', fecha: '2026-12-06T17:05', tipo: 'gasto', desc: 'Farmacia', cat: 'Salud', importe: 18500, moneda: 'ARS', cuenta: 'efectivo', consumo: 18500 },
    { id: 'm8', fecha: '2026-12-07T22:10', tipo: 'gasto', desc: 'Cena', cat: 'Ocio', importe: 42000, moneda: 'ARS', tarjeta: 'visa', consumo: 42000 },
    { id: 'm9', fecha: '2026-12-08T12:00', tipo: 'gasto', desc: 'Luz e internet', cat: 'Vivienda y servicios', importe: 54000, moneda: 'ARS', cuenta: 'banco', medio: 'Débito', consumo: 54000 },
    { id: 'm10', fecha: '2026-12-09T18:45', tipo: 'gasto', desc: 'Supermercado', cat: 'Alimentación', importe: 71800, moneda: 'ARS', tarjeta: 'visa', consumo: 71800 },
    { id: 'm11', fecha: '2026-12-10T09:30', tipo: 'transferencia', desc: 'Banco a Mercado Pago', importe: 100000, moneda: 'ARS', cuenta: 'banco', destino: 'mp' },
    { id: 'm12', fecha: '2026-12-11T08:10', tipo: 'gasto', desc: 'SUBE y peajes', cat: 'Transporte', importe: 22000, moneda: 'ARS', cuenta: 'mp', consumo: 22000 },
    { id: 'm13', fecha: '2026-12-12T15:00', tipo: 'prestamo-dado', desc: 'Préstamo a Juan (demo)', importe: 100000, moneda: 'ARS', cuenta: 'banco', prestamo: 'p1' },
    { id: 'm14', fecha: '2026-12-13T10:00', tipo: 'gasto', desc: 'Suscripciones', cat: 'Ocio', importe: 15900, moneda: 'ARS', tarjeta: 'visa', consumo: 15900 },
    { id: 'm16', fecha: '2026-12-06T12:30', tipo: 'transferencia', subtipo: 'retiro', desc: 'Retiro de efectivo', importe: 30000, moneda: 'ARS', recibido: 30000, cuenta: 'banco', destino: 'efectivo', nota: 'Cajero automático de la sucursal Centro.' },
    { id: 'm17', fecha: '2026-12-12T20:15', tipo: 'transferencia', subtipo: 'reubicacion', desc: 'Reubicación de efectivo', importe: 15000, moneda: 'ARS', recibido: 15000, cuenta: 'efectivo', destino: 'efectivocasa', nota: 'Guardé el vuelto en la caja de casa.' }],
  /* Historia DEMO (patrimonio y cartera); los gastos de cada mes salen de los movimientos */
  historia: [
    { mes: '2026-05', ingresos: 1250000, gastos: 679000, patrimonio: 5450000, val: 2970000, apor: 2960000 },
    { mes: '2026-06', ingresos: 1250000, gastos: 690000, patrimonio: 5600000, val: 3075000, apor: 3050000 },
    { mes: '2026-07', ingresos: 1830000, gastos: 760000, patrimonio: 5850000, val: 3190000, apor: 3140000 },
    { mes: '2026-08', ingresos: 1300000, gastos: 705000, patrimonio: 6000000, val: 3300000, apor: 3240000 },
    { mes: '2026-09', ingresos: 1300000, gastos: 742000, patrimonio: 6200000, val: 3430000, apor: 3330000 },
    { mes: '2026-10', ingresos: 1350000, gastos: 698000, patrimonio: 6450000, val: 3560000, apor: 3433000 },
    { mes: '2026-11', patrimonio: 6620000, val: 3790000, apor: 3613000 }],
  benchmarks: [
    { k: 'Tu cartera (ajustada por aportes)', v: 0, tuya: true }, { k: 'Plazo fijo', v: 0.135 }, { k: 'Inflación', v: 0.112 }, { k: 'Dólar MEP', v: 0.06 }, { k: 'S&P 500 en pesos', v: 0.141 }],
  mercado: [
    { k: 'Dólar MEP', v: '$ 1.500', d: '+0,8%', t: 'Estable en el último mes' }, { k: 'S&P 500', v: '6.120 pts', d: '+1,2%', t: 'Cerca de máximos' },
    { k: 'Bitcoin', v: 'US$ 90.000', d: '−4,5%', t: 'Volatilidad alta' }, { k: 'Tasa plazo fijo', v: '28% anual', d: '−1 pp', t: 'En baja' }],
  seguimiento: [
    { pos: 'btc', motivo: 'En pérdida y sin función en tus metas: revisar si tiene una tesis.' },
    { pos: 'fcimm', motivo: 'Concentra cerca de un tercio de la cartera.' },
    { pos: 'meli', motivo: 'Volatilidad alta para su peso; mantener tamaño acotado.' }],
  oportunidades: [
    { id: 'o1', titulo: 'Un solo fondo concentra un tercio de tu cartera', tipo: 'Riesgo', pos: 'fcimm', estado: 'nueva',
      sucede: 'El FCI Money Market Demo representa alrededor del 30% de lo invertido. Rinde por debajo de la inflación demo de los últimos 6 meses.',
      atencion: 'Si ese fondo o su administradora tienen un problema, una parte grande de tu cartera queda afectada. Y en pesos, pierde poder de compra.',
      alternativas: [['Mantener todo en el FCI', 'Bajo', 'Inmediata', 'Pierde contra inflación'], ['Dividir entre 2 fondos de liquidez', 'Bajo', '1 día', 'Menor riesgo de un solo emisor'], ['Pasar el excedente a dólares para la meta Vehículo', 'Medio', '1–2 días', 'Alinea moneda con la meta']],
      cartera: 'Tus dos metas grandes (Vehículo y Vivienda) son en dólares y el 55% de tu cartera está en pesos.',
      riesgos: 'Pasar a dólares expone al tipo de cambio; dividir fondos suma comisiones mínimas.',
      mejora: [['Pesos', 55, 42], ['Dólar', 45, 58]],
      datos: 'Composición de la cartera (DEMO), rendimiento simulado del fondo vs. inflación demo.', invalida: 'Si necesitás ese dinero en pesos en los próximos 3 meses.',
      aprende: ['Riesgo de concentración', 'Cuando mucho dinero depende de un solo instrumento, un problema puntual afecta a toda la cartera aunque el resto esté bien.'],
      accion: { plat: 'iol', pos: 'fcimm', op: 'venta' } },
    { id: 'o2', titulo: 'Tu meta Vivienda depende casi de un solo índice', tipo: 'Oportunidad', pos: 'spy', estado: 'nueva',
      sucede: 'SPY explica el 80% de lo asignado a Vivienda. El índice viene subiendo y está cerca de máximos (DEMO).',
      atencion: 'Para una meta a 5 años conviene que una caída de un solo mercado no te atrase años de ahorro.',
      alternativas: [['Seguir sumando SPY', 'Medio', '48 h', 'Simple, sin diversificar'], ['Sumar un ETF de otro sector (p. ej. salud)', 'Medio', '48 h', 'Comportamiento distinto a tecnología'], ['Sumar renta fija en dólares', 'Bajo-medio', 'Variable', 'Amortigua caídas']],
      cartera: 'Vivienda: SPY + FCI Renta Fija. Ningún activo de renta fija en dólares.',
      riesgos: 'Otro sector puede rendir menos que el índice durante años; la renta fija tiene riesgo de emisor.',
      mejora: [['SPY en la meta', 80, 60], ['Otros activos', 20, 40]],
      datos: 'Asignación de la meta Vivienda y precios simulados.', invalida: 'Si el horizonte de la meta baja a menos de 2 años.',
      aprende: ['Diversificación', 'Combinar activos que no se mueven igual reduce cuánto puede caer la cartera completa, aunque no elimina el riesgo.'],
      accion: { plat: 'balanz', nuevo: 'XLV', op: 'compra' } },
    { id: 'o3', titulo: 'Bitcoin: posición en pérdida sin función clara', tipo: 'Revisión', pos: 'btc', estado: 'nueva',
      sucede: 'BTC cae 10% contra tu costo. Pesa poco en la cartera.',
      atencion: 'No está asignado a ninguna meta. Sumar más por la caída sería promediar sin tesis.',
      alternativas: [['Mantener sin aumentar', 'Alto', 'Inmediata', 'Impacto acotado'], ['Definir tesis, plazo y límite de pérdida', 'Alto', '—', 'Convierte la posición en una decisión'], ['Vender y pasar a USDT para Vehículo', 'Bajo-medio', 'Inmediata', 'Realiza la pérdida']],
      cartera: 'Cripto representa menos del 10% de la cartera; BingX concentra el riesgo de exchange.',
      riesgos: 'Volatilidad muy alta; riesgo de contraparte del exchange.',
      mejora: [['Cripto volátil', 7, 0], ['Dólar estable', 7, 14]],
      datos: 'Costo y precio simulado de la posición.', invalida: 'Una tesis explícita con horizonte y límite de pérdida.',
      aprende: ['Promediar a la baja', 'Comprar más de algo que cayó baja tu precio promedio, pero también aumenta cuánto perdés si sigue cayendo. Sólo tiene sentido con una tesis.'],
      accion: { plat: 'bingx', pos: 'btc', op: 'venta' } },
    { id: 'o4', titulo: 'Dónde guardar los dólares de la meta Vehículo', tipo: 'Comparación', pos: 'usdt', estado: 'nueva',
      sucede: 'La meta Vehículo (US$ 7.000) suma cuenta en dólares + USDT. La cuenta en dólares no genera rendimiento.',
      atencion: 'Con 2 años de plazo, un rendimiento bajo pero en dólares ayuda a llegar antes sin sumar mucho riesgo.',
      alternativas: [['Cuenta en dólares', 'Muy bajo', 'Inmediata', '0% anual'], ['FCI en dólares', 'Bajo', '1 día', '≈ 3–4% anual (demo)'], ['USDT Earn', 'Medio', 'Inmediata', '≈ 3–8% anual (demo), riesgo de exchange']],
      cartera: 'Hoy: US$ 1.200 en banco y US$ 180 en USDT.',
      riesgos: 'FCI: riesgo de emisor; USDT: riesgo de exchange y de la stablecoin.',
      mejora: [['US$ sin rendimiento', 87, 30], ['US$ con rendimiento', 13, 70]],
      datos: 'Saldos asignados a la meta y tasas simuladas.', invalida: 'Si vas a comprar el auto en menos de 3 meses: priorizar liquidez inmediata.',
      aprende: ['Rendimiento vs. liquidez', 'Lo que se puede retirar al instante suele rendir menos. Para una meta con fecha, conviene que el plazo del instrumento coincida con el de la meta.'],
      accion: null }],
  aprende: [
    ['CEDEAR', 'Certificado que representa una acción o ETF del exterior y cotiza en pesos. Sigue al dólar CCL.'],
    ['Riesgo cambiario', 'Lo que podés ganar o perder sólo porque cambia el tipo de cambio, aunque el activo no se mueva.'],
    ['Rendimiento real', 'El rendimiento después de descontar la inflación. Si es negativo, perdiste poder de compra.'],
    ['Capital aportado', 'Lo que pusiste de tu bolsillo. La diferencia con la valuación es el resultado de la inversión.']]
});

/* v7 · cuenta nueva: empieza vacía. Sólo configuración (categorías, preferencias, glosario); ningún saldo, posición ni historial. */
window.VACIO_INICIAL = (nombre) => {
  const d = DEMO_INICIAL(nombre), hoy = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  return Object.assign(d, { modo: 'propio', hoy, mep: null, entidades: [], cuentas: [], tarjetas: [], debito: [], prestamos: [], plataformas: [], posiciones: [], metas: [], movs: [], historia: [],
    benchmarks: [], mercado: [], seguimiento: [], oportunidades: [], correos: [],
    setup: { completo: false, secciones: {}, guia: { activa: true, paso: 0, vistos: [] } } });
};
