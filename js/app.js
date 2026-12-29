/* GSA · Diseñador de Ofertas — lógica de la aplicación (sin dependencias) */
(function () {
  'use strict';

  /* ============================================================
     Utilidades
     ============================================================ */
  const LS_KEY = 'gsa-ofertas-v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const nf0 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
  const nf1 = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmt = (n) => nf0.format(Math.round(Number(n) || 0));          // número entero con separador de miles
  const fmtM = (mm) => nf2.format((Number(mm) || 0) / 1000);          // mm -> "12,30" m
  const fmtKg = (kg) => nf1.format(Number(kg) || 0);
  const fmtEUR = (v) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(v) || 0);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => 'f' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const fdate = (iso) => { if (!iso) return '—'; const d = new Date(iso); return isNaN(d) ? '—' : d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }); };

  /* ============================================================
     Catálogo de sistemas de almacenaje (estimaciones orientativas)
     ============================================================ */
  const SISTEMAS = {
    selectivo: {
      nombre: 'Pallet selectivo convencional',
      desc: 'Bastidores y vigas de palet con acceso directo a todos los huecos.',
      color: '#2a6fb0',
      def: { largo: 2700, fondo: 1100, alto: 6000, niveles: 4, carga: 1000 },
      lim: { largo: [1200, 4500], fondo: [600, 2400], alto: [2000, 12000], nivelesMax: 12, cargaMax: 3000 },
      comps: (f) => {
        const n = f.n, N = f.niveles, L = f.largo, F = f.fondo, H = f.alto;
        return [
          { ref: 'MAR', desc: `Bastidor de palet ${fmt(H)} × ${fmt(F)} mm`, ud: 'ud', cant: n + 1, kg: (H / 1000) * (F / 1000) * 14 + 12 },
          { ref: 'VIG', desc: `Viga de palet luz ${fmt(L)} mm (${fmt(f.carga)} kg/nivel)`, ud: 'ud', cant: 2 * n * Math.max(0, N - 1), kg: (L / 1000) * 12 + (f.carga / 1000) * 2 },
          { ref: 'PLC', desc: 'Placa base + anclaje químico', ud: 'ud', cant: 2 * (n + 1), kg: 0.9 },
          { ref: 'PRO', desc: 'Protector de esquina', ud: 'ud', cant: 2, kg: 6 }
        ];
      }
    },
    compacto: {
      nombre: 'Pallet compacto (drive-in / acumulación)',
      desc: 'Canales de acumulación con carriles; varios palets en profundidad por referencia.',
      color: '#0f7b5a',
      def: { largo: 2700, fondo: 3300, alto: 6000, niveles: 4, carga: 1000 },
      lim: { largo: [1800, 3600], fondo: [2000, 6000], alto: [3000, 12000], nivelesMax: 6, cargaMax: 1250 },
      comps: (f) => {
        const n = f.n, N = f.niveles, L = f.largo, F = f.fondo, H = f.alto;
        return [
          { ref: 'MAR', desc: `Bastidor reforzado ${fmt(H)} × ${fmt(F)} mm`, ud: 'ud', cant: n + 1, kg: (H / 1000) * (F / 1000) * 22 + 18 },
          { ref: 'CRR', desc: `Carril de rodillos / guía de carga, fondo ${fmt(F)} mm`, ud: 'ud', cant: 2 * n * N, kg: (F / 1000) * 22 },
          { ref: 'VIG', desc: `Viga de atado ${fmt(L)} mm`, ud: 'ud', cant: 2 * n, kg: (L / 1000) * 10 },
          { ref: 'TOP', desc: 'Tope de palet con amortiguador', ud: 'ud', cant: 2 * n * N, kg: 1.5 },
          { ref: 'PLC', desc: 'Placa base + anclaje químico', ud: 'ud', cant: 2 * (n + 1), kg: 0.9 }
        ];
      }
    },
    dinamico: {
      nombre: 'Estantería dinámica por gravedad (cartón)',
      desc: 'Bandejas inclinadas con carriles de rodillos para picking por gravedad.',
      color: '#7a3fa0',
      def: { largo: 2700, fondo: 1100, alto: 4000, niveles: 5, carga: 500 },
      lim: { largo: [1200, 2700], fondo: [600, 1200], alto: [2000, 6000], nivelesMax: 12, cargaMax: 600 },
      comps: (f) => {
        const n = f.n, N = f.niveles, L = f.largo, F = f.fondo, H = f.alto;
        return [
          { ref: 'MAR', desc: `Bastidor ligero ${fmt(H)} × ${fmt(F)} mm`, ud: 'ud', cant: n + 1, kg: (H / 1000) * (F / 1000) * 10 + 6 },
          { ref: 'ROD', desc: `Línea de rodillos inclinada ${fmt(L)} mm`, ud: 'ud', cant: n * N, kg: (L / 1000) * 18 },
          { ref: 'SEP', desc: 'Separador de canal', ud: 'ud', cant: n * N, kg: 1.2 },
          { ref: 'PLC', desc: 'Placa base + anclaje', ud: 'ud', cant: 2 * (n + 1), kg: 0.6 }
        ];
      }
    },
    manual: {
      nombre: 'Rack manual / carga media',
      desc: 'Estantería de carga manual con bastidores metálicos, largueros y baldas para cajas y piezas.',
      color: '#2367a6',
      def: { largo: 1800, fondo: 600, alto: 2500, niveles: 5, carga: 300 },
      lim: { largo: [1000, 2700], fondo: [400, 1000], alto: [1500, 5000], nivelesMax: 10, cargaMax: 800 },
      comps: (f) => [
        { ref: 'MAR', desc: `Bastidor de carga manual ${fmt(f.alto)} × ${fmt(f.fondo)} mm`, ud: 'ud', cant: f.n + 1, kg: (f.alto / 1000) * (f.fondo / 1000) * 10 + 5 },
        { ref: 'LAR', desc: `Larguero de carga manual ${fmt(f.largo)} mm`, ud: 'ud', cant: 2 * f.n * f.niveles, kg: f.largo / 1000 * 5 },
        { ref: 'BAN', desc: `Baldas ${fmt(f.largo)} × ${fmt(f.fondo)} mm`, ud: 'ud', cant: f.n * f.niveles, kg: (f.largo / 1000) * (f.fondo / 1000) * 15 },
        { ref: 'PLC', desc: 'Placa de apoyo / anclaje', ud: 'ud', cant: 2 * (f.n + 1), kg: 0.6 }
      ]
    },
    ligera: {
      nombre: 'Estantería ligera / picking metálico',
      desc: 'Ángulo ranurado con bandejas metálicas para almacenamiento manual.',
      color: '#b4520c',
      def: { largo: 1000, fondo: 500, alto: 2500, niveles: 5, carga: 150 },
      lim: { largo: [750, 1200], fondo: [300, 600], alto: [1500, 3500], nivelesMax: 8, cargaMax: 200 },
      comps: (f) => {
        const n = f.n, N = f.niveles, L = f.largo, F = f.fondo, H = f.alto;
        return [
          { ref: 'MON', desc: `Montante ${fmt(H)} mm`, ud: 'ud', cant: 2 * (n + 1), kg: (H / 1000) * 4.2 },
          { ref: 'BAN', desc: `Bandeja metálica ${fmt(L)} × ${fmt(F)} mm`, ud: 'ud', cant: n * N, kg: (L / 1000) * (F / 1000) * 20 },
          { ref: 'LAR', desc: `Larguero ${fmt(L)} mm`, ud: 'ud', cant: 2 * n * N, kg: 0.7 },
          { ref: 'NIV', desc: 'Taco de nivelación / anclaje', ud: 'ud', cant: 2 * (n + 1), kg: 0.2 }
        ];
      }
    },
    cantilever: {
      nombre: 'Cantilever (voladizos para perfiles)',
      desc: 'Columnas con brazos en voladizo para perfiles, tubos y piezas largas.',
      color: '#5b6c82',
      def: { largo: 1500, fondo: 1000, alto: 4500, niveles: 4, carga: 800 },
      lim: { largo: [1000, 3000], fondo: [600, 1500], alto: [2500, 8000], nivelesMax: 8, cargaMax: 1000 },
      comps: (f) => {
        const n = f.n, N = f.niveles, L = f.largo, F = f.fondo, H = f.alto;
        return [
          { ref: 'COL', desc: `Columna ${fmt(H)} mm con placa base`, ud: 'ud', cant: n + 1, kg: (H / 1000) * 16 },
          { ref: 'BRA', desc: `Brazo en voladizo ${fmt(F)} mm`, ud: 'ud', cant: 2 * N * (n + 1), kg: (F / 1000) * 9 },
          { ref: 'RIO', desc: `Riostra entre columnas ${fmt(L)} mm`, ud: 'ud', cant: n, kg: (L / 1000) * 7 },
          { ref: 'PLC', desc: 'Anclaje a solera', ud: 'ud', cant: 2 * (n + 1), kg: 0.9 }
        ];
      }
    }
  };
  const TIPO_DEF = 'selectivo';

  const DESC_DEF = 'Suministro e instalación de estantería metálica según la distribución propuesta.\n' +
    '• Sistemas: pallet selectivo convencional.\n' +
    '• Incluye: suministro, transporte y montaje.\n' +
    '• Plazo estimado de entrega: 4-5 semanas desde la aceptación de la oferta.\n' +
    '• Validez de la oferta: 30 días.\n\n' +
    'Notas: cantidades y materiales son estimativos hasta la revisión técnica del proyecto.';

  /* ============================================================
     Estado y persistencia (localStorage)
     ============================================================ */
  /* Fase de oferta = false. Pon true cuando se trabaje el proyecto técnico: activa la pestaña Ejecución,
     la verificación con tablas de fabricante (Record) y la asignación automática de perfiles. */
  const MODO_PROYECTO = false;
  const LOGO_GSA = "data:image/png;base64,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";
  const PIEZAS = ["Puntal U-80 / P80 (Convencional) · sección 80.5 mm · 14 GA / 12 GA", "Puntal U-82 (Convencional Reforzado) · sección 81 mm · 12 GA", "Puntal U-101 / P101 (Gran Carga) · sección 101 mm · 13 GA", "Puntal U-122 / P122 (Alta Capacidad) · sección 122 mm · 12 GA", "Puntal P160 / P162 / P164 (Extra Pesada) · sección 160 mm · Reforzado especial", "Puntal Serie P.80 (Esmena) (Esmena Pesada) · sección 80.5 mm · Chapa gruesa especial", "Pie de bastidor / placa Puntal 80 · 135×97 mm · anclajes: 1 u 2 mecánicos", "Pie de bastidor / placa Puntal 101 · 155×93 mm · anclajes: 2 mecánicos/químicos", "Pie de bastidor / placa Puntal 122 · 175×93 mm · anclajes: 2 anclajes de expansión", "Pie de bastidor / placa Puntal 160 · 215×93 mm · anclajes: 2 anclajes alta carga", "Pie de bastidor / placa Puntal 80R (Reforzado) · 135×168 mm · anclajes: 2 a 4 anclajes", "Pie de bastidor / placa Puntal 101R (Reforzado) · 155×168 mm · anclajes: 2 a 4 anclajes", "Larguero TB 60 (Tubular Simple) · 60×50 mm · Grapa 3/4 uñas", "Larguero TB 80 (Tubular Simple) · 80×50 mm · Grapa 3/4 uñas", "Larguero TB 100 (Tubular Simple) · 100×50 mm · Grapa 4 uñas", "Larguero TB 120 (Tubular Simple) · 120×50 mm · Grapa 4 uñas", "Larguero TB 130 (Tubular Simple) · 130×50 mm · Grapa 4/5 uñas", "Larguero 2C 1215 (Doble C Encajada) · 120×50 mm · Grapa 4/5 uñas", "Larguero 2C 1415 (Doble C Encajada) · 140×50 mm · Grapa 5 uñas", "Larguero 2C 1615 (Doble C Encajada) · 160×50 mm · Grapa 5 uñas", "Larguero ZS-55 (Perfil Z con Reborde) · 55×30 mm · Conector Picking", "Larguero Z-85 (Perfil Z con Reborde) · 85×30 mm · Conector Picking", "Bastidor / Arriostramiento: Diagonal y Transversal · Perfil C 40x28x1.2 mm · Acero galvanizado continuo", "Larguero Paletización: Simple / Doble Ménsula · Mn=1150 a 1550 mm · Dos perfiles C encajados tubulares", "Larguero Coronación: Perfil U de Coronación · 29x28x3 mm (Salientes 11mm) · Perfil U conformado en frío", "Carga Manual / Picking: Paneles Metálicos Galvanizados · Largo 400-1200mm x Ancho 200mm · Chapa metálica galvanizada", "Estructura Altillo: Rastreles para Piso Altillo · Secciones C 80, 100, 120, 140 mm · Chapa plegada C 1.5 mm"];   /* sugerencias de descripción: Mecalux/Esmena y Record (referencia, sin capacidades) */
  const empDef = () => ({ nombre: 'Gestión de Sistemas de Almacenaje, S.L.', direccion: 'Pol. Ind. Prado Concejil, C/ Plata 51, 28890 Loeches, Madrid', telefono: '+34 902 99 20 89', email: 'info@gsagrupo.com', web: '', logo: '' });
  let store = { version: 2, seq: 0, ofertas: [], actualId: null, empresa: empDef() };
  let tabActiva = 'planta';
  let tipoNuevo = TIPO_DEF;
  let alzRowId = null;
  let undoStack = [];
  let view = { k: 0.02, x: 0, y: 0 };
  let needFit = true;
  let guides = { x: [], y: [] };

  function newOffer() {
    store.seq = (store.seq || 0) + 1;
    const year = new Date().getFullYear();
    const code = 'OF-' + year + '-' + String(store.seq).padStart(3, '0');
    const of = {
      id: uid(), codigo: code, nombre: 'Oferta ' + code.slice(3), cliente: '',
      fecha: new Date().toISOString().slice(0, 10),
      estado: 'PRELIMINAR', revalidar: false, validadoEn: null, validaciones: [],
      nave: { L: 40000, A: 24000, H: 8000 },
      descripcion: DESC_DEF,
      economia: { transporte: 0, montaje: 0, otros: 0, descuento: 0, iva: 21 },
      documento: { incluirPrecios: false, datosFiscales: '', condicionesVenta: '' },
      filas: []
    };
    /* Las ofertas nuevas comienzan vacías: el técnico añade la primera fila cuando la necesita. */
    return of;
  }

  function load() {
    let needsBlankStart = false;
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && Array.isArray(d.ofertas)) {
          needsBlankStart = (d.version || 1) < 2;
          store = { version: 2, seq: d.seq || d.ofertas.length, ofertas: d.ofertas, actualId: d.actualId || null, empresa: Object.assign(empDef(), d.empresa || {}) };
          /* Actualiza únicamente la ficha antigua por defecto. Respeta cualquier dato corporativo
             personalizado que el usuario haya guardado en su navegador. */
          if (store.empresa.direccion === 'C/ Plata 55, Loeches') {
            store.empresa.direccion = empDef().direccion;
            if (!store.empresa.telefono) store.empresa.telefono = empDef().telefono;
            if (!store.empresa.email) store.empresa.email = empDef().email;
          }
          store.ofertas.forEach((o) => {
            o.nave = o.nave || { L: 40000, A: 24000, H: 8000 };
            o.filas = Array.isArray(o.filas) ? o.filas : [];
            o.estado = o.estado === 'VALIDADO' ? 'VALIDADO' : 'PRELIMINAR';
            o.validaciones = Array.isArray(o.validaciones) ? o.validaciones : [];
            o.economia = Object.assign({ transporte: 0, montaje: 0, otros: 0, descuento: 0, iva: 21 }, o.economia || {});
            o.documento = Object.assign({ incluirPrecios: false, datosFiscales: '', condicionesVenta: '' }, o.documento || {});
            o.mat = o.mat || {}; o.mat.precios = o.mat.precios || {}; o.mat.ajustes = o.mat.ajustes || {}; o.mat.extras = o.mat.extras || []; o.mat.proveedores = o.mat.proveedores || {};
          });
        }
      }
    } catch (e) { console.warn('No se pudo leer el almacenamiento local', e); }
    if (!store.ofertas.length) {
      const o = newOffer();
      store.ofertas.push(o);
      store.actualId = o.id;
      save();
    } else if (needsBlankStart) {
      /* Migración no destructiva: conserva las ofertas antiguas y abre una nueva vacía. */
      const o = newOffer();
      store.ofertas.push(o);
      store.actualId = o.id;
      save();
    }
    if (!getOf()) store.actualId = store.ofertas[0].id;
    const active = getOf(); selId = active && active.filas.length ? active.filas[0].id : null; alzRowId = selId;
    /* Migración no destructiva: asigna identidad de fila a los snapshots comerciales antiguos
       mientras la descripción calculada todavía coincide con la guardada. */
    save();
  }

  function save() {
    try {
      store.version = 2;
      /* Snapshot comercial por línea: permite recuperar precios, cantidades y textos aunque
         cambie la descripción calculada de una pieza al modificar una medida. */
      (store.ofertas || []).forEach((of) => {
        if (!of.mat) of.mat = {};
        const current = materiales(of);
        of.mat.lineas = current.filter((m) => !m.extra).map((m) => ({
          key: m.key, stable: m.stable, rowIds: Array.from(m.rowIds || []).sort(), precio: Number(m.precio) || 0, proveedor: m.proveedor || '',
          descManual: m.descManual || '', ajuste: m.ajuste ? JSON.parse(JSON.stringify(m.ajuste)) : null, precioIntroducido: !!m.precioDefinido
        }));
      });
      localStorage.setItem(LS_KEY, JSON.stringify(store));
    } catch (e) { console.warn('No se pudo guardar', e); }
  }

  function getOf() { return store.ofertas.find((o) => o.id === store.actualId) || null; }

  /** Marca cambios: si la oferta estaba VALIDADA pasa a "pendiente de revalidar". */
  function touch(of) {
    if (of.estado === 'VALIDADO' && !of.revalidar) of.revalidar = true;
    save();
  }

  /* ============================================================
     Cálculos
     ============================================================ */
  const sysOf = (f) => SISTEMAS[f.tipo] || SISTEMAS[TIPO_DEF];
  const boxOf = (f) => (f.dir === 'H'
    ? { x: f.x, y: f.y, w: f.n * f.largo, h: f.fondo }
    : { x: f.x, y: f.y, w: f.fondo, h: f.n * f.largo });


  /* ============================================================
     Catálogo de capacidades con fuente (solo datos con documento primario)
     Estanterías Record · MCPP01 Paletización convencional, ed. 11-11-26.
     Tablas «preliminares y de referencia»: prevalece el proyecto del fabricante.
     No se rellena ninguna capacidad por analogía con otros fabricantes o series.
     ============================================================ */
  const CAT = {
    fuente: 'Estanterías Record · MCPP01 (ed. 11-11-26)',
    bastidor: { pag: 39, cols: ['80x63x1,8', '100x63x1,8', '100x100x1,5', '100x100x1,8', '100x100x2,0'], t: [
      [500, [12470, 13809, 16284, 20439, 23567]], [1000, [11943, 13450, 15890, 19941, 22981]], [1100, [11796, 13350, 15780, 19801, 22816]],
      [1200, [11634, 13240, 15659, 19648, 22637]], [1300, [11459, 13120, 15527, 19482, 22441]], [1400, [11269, 12991, 15385, 19303, 22230]],
      [1500, [11066, 12852, 15233, 19110, 22004]], [1600, [10848, 12704, 15070, 18904, 21761]], [1700, [10616, 12546, 14896, 18685, 21504]],
      [1800, [10371, 12378, 14712, 18453, 21230]], [1900, [10111, 12201, 14518, 18207, 20941]], [2000, [9837, 12015, 14313, 17948, 20636]],
      [2100, [9549, 11819, 14097, 17675, 20316]], [2200, [9248, 11613, 13871, 17390, 19980]], [2300, [8932, 11398, 13635, 17091, 19628]],
      [2400, [8602, 11173, 13388, 16779, 19261]], [2500, [8252, 10938, 13130, 16453, 18878]], [3000, [6328, 9623, 11684, 14626, 16279]],
      [4000, [null, null, 8004, 9976, 11259]] ] },
    larguero: { pag: 40, cols: ['80x50x1,5', '100x40x1,5', '100x50x1,5', '120x40x1,5', '120x50x1,5', '140x50 (espesor ilegible en origen)'], t: [
      [1350, [4569, null, null, null, null, null]], [1900, [3320, 3360, 4335, 4160, null, null]], [2300, [2290, 2858, 3610, 3511, null, null]],
      [2710, [1664, 2502, 2730, 3053, 3870, 4618]], [3350, [1080, 1682, 1770, 2538, 2660, 3780]], [3650, [910, null, 1490, null, 2240, 3180]],
      [3950, [780, null, 1270, null, 1920, 2720]] ] }
  };

  /* Busca la columna del perfil y la primera fila tabulada ≥ al valor pedido (lado conservador, sin interpolar) */
  function capLookup(tab, perfil, v) {
    const i = tab.cols.indexOf(perfil), fila = tab.t.find((x) => x[0] >= v);
    return { cap: fila && i >= 0 ? fila[1][i] : null, ref: fila ? fila[0] : null };
  }
  function capRecord(f) {
    const out = {};
    if (f.pb) { const H = f.alto / f.niveles, need = f.carga * f.niveles, l = capLookup(CAT.bastidor, f.pb, H); out.pb = { perfil: f.pb, H, need, cap: l.cap, ok: l.cap != null && need <= l.cap, pag: CAT.bastidor.pag }; }
    if (f.pl) { const need = f.carga, l = capLookup(CAT.larguero, f.pl, f.largo); out.pl = { perfil: f.pl, L: f.largo, need, cap: l.cap, ok: l.cap != null && need <= l.cap, pag: CAT.larguero.pag }; }
    return out;
  }
  /* Fase proyecto: asigna el perfil más ligero de la tabla que cubre la carga pedida (revisable por el técnico) */
  function autoPerfiles(of) {
    const hechos = [];
    of.filas.forEach((f) => {
      if (f.tipo !== 'selectivo') return;
      const best = (tab, v, need) => {
        let b = null;
        tab.cols.forEach((col) => { const cap = capLookup(tab, col, v).cap; if (cap != null && cap >= need && (!b || cap < b.cap)) b = { col, cap }; });
        return b && b.col;
      };
      let ch = false;
      if (!f.pb) { const p = best(CAT.bastidor, f.alto / f.niveles, f.carga * f.niveles); if (p) { f.pb = p; ch = true; } }
      if (!f.pl) { const p = best(CAT.larguero, f.largo, f.carga); if (p) { f.pl = p; ch = true; } }
      if (ch) hechos.push(f.nom);
    });
    return hechos;
  }
  function capMsg(f, k, x) {
    const t = k === 'pb' ? `bastidor ${x.perfil} (H ${fmt(x.H)} mm)` : `larguero ${x.perfil} (luz ${fmt(x.L)} mm)`;
    return x.cap == null ? `${f.nom}: ${t} fuera del rango de la tabla del fabricante` : `${f.nom}: ${t} admite ${fmt(x.cap)} kg y se pide ${fmt(x.need)} kg (${CAT.fuente}, p. ${x.pag})`;
  }
  function catDoc(f) {
    if (f.tipo !== 'selectivo') return '';
    const c = capRecord(f);
    if (!c.pb || !c.pl) return '<p class="aviso">Capacidad sin verificar con tabla de fabricante: faltan perfiles de bastidor o larguero.</p>';
    return `<table class="doc-table"><thead><tr><th>Elemento</th><th>Perfil</th><th>Pide (kg)</th><th>Admite (kg)</th><th>Resultado</th><th>Fuente</th></tr></thead><tbody>` +
      [['Bastidor', c.pb], ['Par de largueros', c.pl]].map(([n, x]) => `<tr><td>${n}</td><td>${esc(x.perfil)}</td><td>${fmt(x.need)}</td><td>${x.cap == null ? '—' : fmt(x.cap)}</td><td>${x.ok ? 'CUMPLE' : 'NO CUMPLE'}</td><td>${esc(CAT.fuente)}, p. ${x.pag}</td></tr>`).join('') +
      `</tbody></table><p class="doc-cap">Tablas preliminares de referencia del fabricante; no incluyen el peso propio de largueros ni accesorios. Prevalece el proyecto del fabricante.</p>`;
  }

  function rowStats(f) {
    const sys = sysOf(f), box = boxOf(f), comps = sys.comps(f);
    const peso = comps.reduce((s, c) => s + c.cant * c.kg, 0);
    return {
      sys, box, comps, peso,
      area: (box.w * box.h) / 1e6,
      cap: f.n * f.niveles * f.carga,
      largoTotal: f.n * f.largo
    };
  }

  function sumStats(of) {
    let mods = 0, linear = 0, area = 0, cap = 0, peso = 0;
    of.filas.forEach((f) => { const r = rowStats(f); mods += f.n; linear += r.largoTotal; area += r.area; cap += r.cap; peso += r.peso; });
    const naveArea = (of.nave.L * of.nave.A) / 1e6;
    return { mods, linear, area, cap, peso, naveArea, ocup: naveArea ? (area / naveArea) * 100 : 0 };
  }

  function materiales(of) {
    const map = new Map(), mat = of.mat || {}, aj = mat.ajustes || {}, prices = mat.precios || {}, providers = mat.proveedores || {};
    const previous = mat.lineas || [];
    of.filas.forEach((f) => rowStats(f).comps.forEach((c) => {
      const key = c.desc + '|' + c.ud, stable = c.ref + '|' + c.ud;
      let m = map.get(key);
      if (!m) { m = { key, stable, ref: c.ref, desc: c.desc, ud: c.ud, cant: 0, kg: 0, filas: new Set(), rowIds: new Set() }; map.set(key, m); }
      m.cant += c.cant; m.kg += c.cant * c.kg; m.filas.add(f.nom); m.rowIds.add(f.id);
    }));
    const out = Array.from(map.values()).map((m) => {
      const rowIds = Array.from(m.rowIds).sort();
      const sameRows = (x) => Array.isArray(x.rowIds) && x.rowIds.length === rowIds.length && x.rowIds.slice().sort().every((id, i) => id === rowIds[i]);
      const overlap = (x) => Array.isArray(x.rowIds) ? x.rowIds.filter((id) => m.rowIds.has(id)).length : 0;
      const candidates = previous.filter((x) => x.stable === m.stable);
      const exact = candidates.find((x) => sameRows(x));
      const bestOverlap = candidates.reduce((n, x) => Math.max(n, overlap(x)), 0);
      const best = candidates.filter((x) => overlap(x) === bestOverlap && bestOverlap > 0);
      /* Compatibilidad V11/V12: solo se usa el stable antiguo si era inequívoco. */
      const old = previous.find((x) => x.key === m.key) || exact ||
        (best.length === 1 ? best[0] : (!candidates.some((x) => Array.isArray(x.rowIds)) && candidates.length === 1 ? candidates[0] : null));
      const a = aj[m.key] || (old && old.ajuste) || {}, cant = a.cant != null ? a.cant : m.cant;
      return { key: m.key, stable: m.stable, ref: m.ref, desc: a.desc || (old && old.descManual) || m.desc, ud: m.ud, cant,
        kg: (m.cant ? m.kg / m.cant : 0) * cant,
        precio: Number(prices[m.key] != null ? prices[m.key] : (old && old.precio)) || 0,
        precioDefinido: Object.prototype.hasOwnProperty.call(prices, m.key) || !!(old && old.precioIntroducido),
        proveedor: providers[m.key] != null ? providers[m.key] : (old && old.proveedor || ''),
        filas: Array.from(m.filas).join(', '), descManual: a.desc || (old && old.descManual) || '', ajuste: a.cant != null ? { cant: a.cant } : (old && old.ajuste) || null,
        edit: a.cant != null || !!a.desc || !!(old && old.descManual) };
    });
    (mat.extras || []).forEach((x, i) => { const c = Number(x.cant) || 0; out.push({ key: x.id || ('x' + i), extra: true, kgu: Number(x.kgu) || 0, precio: Number(x.precio) || 0, proveedor: x.proveedor || '', precioDefinido: !!x.precioIntroducido, ref: x.ref || 'EXT', desc: x.desc || '', ud: x.ud || 'ud', cant: c, kg: c * (Number(x.kgu) || 0), filas: 'Manual', edit: true }); });
    return out;
  }

  function hasAnyPrice(of, mats) {
    mats = mats || materiales(of);
    const e = of.economia || {};
    return !!(of.documento && of.documento.incluirPrecios) || Object.keys(of.mat && of.mat.precios || {}).length > 0 ||
      mats.some((m) => m.precioDefinido || Number(m.precio) > 0) ||
      !!(e._entered && Object.keys(e._entered).some((k) => e._entered[k]));
  }

  function quoteTotals(of, mats) {
    mats = mats || materiales(of);
    const money = (v) => Math.round((Number(v || 0) + Number.EPSILON) * 100) / 100;
    const material = money(mats.reduce((sum, m) => sum + (Number(m.cant) || 0) * (Number(m.precio) || 0), 0));
    const e = Object.assign({ transporte: 0, montaje: 0, otros: 0, descuento: 0, iva: 21 }, of.economia || {});
    const transporte = Math.max(0, Number(e.transporte) || 0), montaje = Math.max(0, Number(e.montaje) || 0), otros = Math.max(0, Number(e.otros) || 0);
    const bruto = money(material + transporte + montaje + otros), descuentoPct = clamp(Number(e.descuento) || 0, 0, 100);
    const descuento = money(bruto * descuentoPct / 100), base = money(bruto - descuento), ivaPct = clamp(Number(e.iva) || 0, 0, 100), iva = money(base * ivaPct / 100);
    return { material, transporte: money(transporte), montaje: money(montaje), otros: money(otros), bruto, descuentoPct, descuento, base, ivaPct, iva, total: money(base + iva) };
  }

  function rectGap(a, b) {
    const dx = Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w));
    const dy = Math.max(a.y - (b.y + b.h), b.y - (a.y + a.h));
    if (dx < 0 && dy < 0) return -1;
    if (dx >= 0 && dy >= 0) return Math.hypot(dx, dy);
    return Math.max(dx, dy);
  }

  function overlap(a, b, m) {
    m = m || 0;
    return a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;
  }

  /** Separación libre mínima de una fila respecto a muros y otras filas. */
  function minGaps(of, f) {
    const b = boxOf(f), { L, A } = of.nave;
    const list = [
      { d: b.x, t: 'muro izquierdo' }, { d: L - (b.x + b.w), t: 'muro derecho' },
      { d: b.y, t: 'muro superior' }, { d: A - (b.y + b.h), t: 'muro inferior' }
    ];
    of.filas.forEach((o) => { if (o.id !== f.id) list.push({ d: rectGap(b, boxOf(o)), t: o.nom }); });
    list.sort((p, q) => p.d - q.d);
    return list[0];
  }

  /* ============================================================
     Validación técnica (para pasar a VALIDADO)
     ============================================================ */
  function validar(of) {
    const checks = [];
    const { L, A, H } = of.nave;
    const naveOk = L >= 3000 && A >= 3000 && H >= 2000;
    checks.push({ ok: naveOk, msg: naveOk ? `Nave definida: ${fmt(L)} × ${fmt(A)} mm, altura libre ${fmt(H)} mm` : 'Datos de la nave incompletos o fuera de rango' });
    if (!of.filas.length) { checks.push({ ok: false, msg: 'El diseño no contiene ninguna fila de estantería' }); return checks; }
    checks.push({ ok: true, msg: `${of.filas.length} fila(s) definidas · ${sumStats(of).mods} módulos` });

    let inside = true, fits = true, lim = true, load = true, overlapErr = false, aisle = true;
    of.filas.forEach((f) => {
      const sys = sysOf(f), b = boxOf(f), lims = sys.lim;
      if (b.x < -1 || b.y < -1 || b.x + b.w > L + 1 || b.y + b.h > A + 1) { inside = false; checks.push({ ok: false, msg: `${f.nom}: sobresale de la nave` }); }
      if (f.alto > H - 300) { fits = false; checks.push({ ok: false, msg: `${f.nom}: altura ${fmt(f.alto)} mm sin holgura de 300 mm bajo la cubierta (${fmt(H)} mm)` }); }
      if (f.largo < lims.largo[0] || f.largo > lims.largo[1] || f.fondo < lims.fondo[0] || f.fondo > lims.fondo[1] || f.alto < lims.alto[0] || f.alto > lims.alto[1] || f.niveles > lims.nivelesMax) {
        lim = false; checks.push({ ok: false, msg: `${f.nom}: dimensiones o niveles fuera del rango orientativo de ${sys.nombre}` });
      }
      if ((f.tipo === 'selectivo' || f.tipo === 'compacto') && f.niveles > 1) {
        const g = geoAlz(f), hmax = ((f.alto - 150) / (f.niveles - 1) - g.bh - 150) * ((f.niveles - 1) / f.niveles);
        if (hmax < 300) {
          fits = false;
          checks.push({ ok: false, msg: `${f.nom}: ${f.niveles} niveles no caben en ${fmt(f.alto)} mm según el esquema actual; reduce niveles o revisa la altura. No se debe usar este alzado como configuración válida.` });
        }
      }
      if (f.carga > lims.cargaMax) { load = false; checks.push({ ok: false, msg: `${f.nom}: ${fmt(f.carga)} kg por nivel supera el máximo orientativo del sistema (${fmt(lims.cargaMax)} kg)` }); }
    });
    for (let i = 0; i < of.filas.length; i++) {
      for (let j = i + 1; j < of.filas.length; j++) {
        const a = of.filas[i], b2 = of.filas[j], d = rectGap(boxOf(a), boxOf(b2));
        if (d < 0) { overlapErr = true; checks.push({ ok: false, msg: `${a.nom} y ${b2.nom}: se solapan` }); }
        else if (d < 1000) { aisle = false; checks.push({ ok: false, msg: `${a.nom} y ${b2.nom}: separación de ${fmt(d)} mm (mínimo orientativo 1.000 mm)` }); }
      }
    }
    if (inside) checks.push({ ok: true, msg: 'Todas las filas quedan dentro de la nave' });
    if (fits) checks.push({ ok: true, msg: 'Altura de las filas compatible con la altura libre de la nave' });
    if (lim) checks.push({ ok: true, msg: 'Dimensiones y niveles dentro de los rangos orientativos del sistema' });
    if (load) checks.push({ ok: true, msg: 'Carga por nivel dentro del máximo orientativo del sistema' });
    if (!overlapErr && aisle) checks.push({ ok: true, msg: 'Sin solapes y con pasillos ≥ 1.000 mm entre filas' });
    if (MODO_PROYECTO) of.filas.forEach((f) => {
      if (f.tipo !== 'selectivo') { checks.push({ ok: true, msg: `Aviso · ${f.nom}: sin tablas de fabricante cargadas para ${sysOf(f).nombre}; capacidad no verificada` }); return; }
      if (!f.pb || !f.pl) { checks.push({ ok: false, msg: `${f.nom}: ningún perfil de la tabla de Record cubre la carga o la luz pedidas (revisa carga, luz o altura de nivel)` }); return; }
      const c = capRecord(f);
      ['pb', 'pl'].forEach((k) => checks.push({ ok: c[k].ok, msg: capMsg(f, k, c[k]) }));
    });
    return checks;
  }

  /* ============================================================
     Filas: creación y edición
     ============================================================ */
  function makeRow(of, tipo, x, y) {
    const sys = SISTEMAS[tipo] || SISTEMAS[TIPO_DEF], d = sys.def;
    return {
      id: uid(), nom: nextRowName(of), tipo, dir: tipo === 'compacto' ? 'V' : 'H', x: Math.round(x), y: Math.round(y),
      n: 4, largo: d.largo, fondo: d.fondo, alto: d.alto, niveles: d.niveles, carga: d.carga
    };
  }

  function nextRowName(of) {
    let i = 1; const names = of.filas.map((f) => f.nom);
    while (names.indexOf('F' + i) >= 0) i++;
    return 'F' + i;
  }

  function placeFree(of, w, h) {
    const { L, A } = of.nave;
    for (let y = 400; y + h <= A - 200; y += 600) {
      for (let x = 400; x + w <= L - 200; x += 600) {
        const cand = { x, y, w, h };
        if (!of.filas.some((f) => overlap(boxOf(f), cand, 300))) return { x, y };
      }
    }
    return { x: clamp(400, 0, Math.max(0, L - w)), y: clamp(400, 0, Math.max(0, A - h)) };
  }

  /** Mantiene la fila dentro de la nave cuando cabe. */
  function keepInside(of, f) {
    const b = boxOf(f), { L, A } = of.nave;
    if (b.w <= L) f.x = clamp(f.x, 0, L - b.w);
    if (b.h <= A) f.y = clamp(f.y, 0, A - b.h);
  }

  /* ============================================================
     Undo
     ============================================================ */
  function snapshot() { const of = getOf(); return of ? JSON.stringify(of) : null; }
  function technicalSnapshot(of) {
    const data = JSON.parse(JSON.stringify(of));
    ['nombre', 'cliente', 'fecha', 'descripcion', 'economia', 'documento'].forEach((key) => { delete data[key]; });
    if (data.mat) {
      delete data.mat.precios;
      delete data.mat.proveedores;
      (data.mat.lineas || []).forEach((line) => {
        delete line.precio;
        delete line.proveedor;
        delete line.precioIntroducido;
      });
      (data.mat.extras || []).forEach((line) => {
        delete line.precio;
        delete line.proveedor;
        delete line.precioIntroducido;
      });
    }
    return JSON.stringify(data);
  }
  function pushSnap(snap) {
    const of = getOf();
    if (snap) { undoStack.push(snap); if (undoStack.length > 60) undoStack.shift(); }
    else { undoStack.push(snapshot()); if (undoStack.length > 60) undoStack.shift(); }
    updateUndoBtn();
  }
  function undo() {
    const s = undoStack.pop();
    if (!s) return;
    const of = getOf(), d = JSON.parse(s);
    const before = technicalSnapshot(of);
    Object.keys(of).forEach((k) => { if (!Object.prototype.hasOwnProperty.call(d, k)) delete of[k]; });
    Object.assign(of, d);
    if (selRowId() && !of.filas.some((f) => f.id === selRowId())) {
      /* la fila seleccionada ya no existe (p. ej. se deshizo su creación): selecciona la última */
      setSel(of.filas.length ? of.filas[of.filas.length - 1].id : null);
    }
    if (before === technicalSnapshot(of)) save();
    else touch(of);
    updateUndoBtn(); render();
  }
  function updateUndoBtn() { $('#btnUndo').disabled = !undoStack.length; }

  /* ============================================================
     Selección
     ============================================================ */
  let selId = null;
  const selRow = () => { const of = getOf(); return of.filas.find((f) => f.id === selId) || null; };
  const selRowId = () => selId;
  function setSel(id) { selId = id; alzRowId = id; }

  /* ============================================================
     Dibujo: planta (canvas 2D)
     ============================================================ */
  const cvP = $('#cvPlanta'), cvA = $('#cvAlzado');
  const ctxP = cvP.getContext('2d'), ctxA = cvA.getContext('2d');
  cvP.tabIndex = 0;

  function sizeCanvas(cv) {
    const r = cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    return { w, h, dpr };
  }

  function fitView(w, h) {
    const of = getOf(), L = of.nave.L, A = of.nave.A;
    const m = Math.max(L, A) * 0.13;
    const k = Math.min(w / (L + 2 * m), h / (A + 2 * m));
    view.k = k; view.x = (w - L * k) / 2; view.y = (h - A * k) / 2;
  }

  const w2s = (wx, wy) => ({ x: wx * view.k + view.x, y: wy * view.k + view.y });
  const s2w = (sx, sy) => ({ x: (sx - view.x) / view.k, y: (sy - view.y) / view.k });

  function tag(ctx, text, x, y, opt) {
    opt = opt || {};
    ctx.save();
    ctx.font = opt.font || '600 12px Inter, system-ui, sans-serif';
    const w = ctx.measureText(text).width, h = 18;
    const bx = opt.align === 'left' ? x : x - w / 2 - 6;
    ctx.fillStyle = opt.bg || 'rgba(255,255,255,.92)';
    ctx.strokeStyle = opt.border || '#cfdae7';
    ctx.lineWidth = 1;
    roundRect(ctx, bx, y - h / 2, w + 12, h, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = opt.color || '#22374f';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 6, y + 0.5);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* Colores de los componentes en planta, alzado y perfil. */
  const RACK = { frame: '#2367a6', frameEdge: '#174a7a', brace: '#89939e',
    beam: '#ed8326', beamEdge: '#a94b0d', load: '#ad7545', loadEdge: '#694327',
    wood: '#c99559', woodEdge: '#80562f', box: '#bf8b56', boxLine: '#916039' };
  const rectShape = (x,y,w,h,fill,stroke='',sw=0) => ({x,y,w,h,fill,stroke,sw});
  const lineShape = (x,y,x2,y2,stroke,sw) => ({x,y,x2,y2,stroke,sw});
  const rackLegend = () => '<div class="rack-legend" aria-label="Leyenda de colores">' +
    [['frame','Bastidores'],['brace','Arriostramientos'],['beam','Vigas y brazos'],['load','Unidades de carga'],['wood','Palets']]
      .map(([k,label]) => `<span><i style="background:${RACK[k]}"></i>${label}</span>`).join('') + '</div>';
  function shapesSvg(shapes) {
    return shapes.map(a => a.x2 !== undefined
      ? `<line x1="${a.x}" y1="${a.y}" x2="${a.x2}" y2="${a.y2}" stroke="${a.stroke}" stroke-width="${a.sw}"/>`
      : `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" fill="${a.fill}"${a.stroke ? ` stroke="${a.stroke}" stroke-width="${a.sw}"` : ''}/>`).join('');
  }
  function paintShapes(ctx, shapes) {
    for (const a of shapes) {
      if (a.x2 !== undefined) {
        ctx.strokeStyle = a.stroke; ctx.lineWidth = a.sw; ctx.beginPath();
        ctx.moveTo(a.x,a.y); ctx.lineTo(a.x2,a.y2); ctx.stroke();
      } else {
        ctx.fillStyle = a.fill; ctx.fillRect(a.x,a.y,a.w,a.h);
        if (a.stroke) { ctx.strokeStyle = a.stroke; ctx.lineWidth = a.sw; ctx.strokeRect(a.x,a.y,a.w,a.h); }
      }
    }
  }
  function rackPlan(f) {
    const a = [], D = f.fondo, L = f.largo, g = geoAlz(f), total = f.n * L;
    const beam = Math.min(70, D * .09), post = Math.min(110, D * .15, L * .1);
    const pal = g.pal, deep = f.tipo === 'compacto' ? Math.max(1, Math.min(8, Math.floor(D / 1100))) : 1;
    a.push(rectShape(0,0,total,D,'#f1f3f5'));
    if (f.tipo === 'cantilever') {
      for(let i=0;i<=f.n;i++) {
        const x=clamp(i*L-post/2,0,total-post);
        a.push(rectShape(x,0,post,D,RACK.beam,RACK.beamEdge,beam*.12),
          rectShape(x,0,post,post,RACK.frame,RACK.frameEdge,beam*.12));
      }
      for(let d=0;d<3;d++) {
        const y=D*(.22+d*.26);
        a.push(rectShape(post,y,Math.max(1,total-2*post),D*.15,RACK.load,RACK.loadEdge,beam*.14),
          lineShape(post,y+D*.075,total-post,y+D*.075,RACK.boxLine,beam*.09));
      }
      return a;
    }
    for (let i=0;i<f.n;i++) {
      const x=i*L;
      if (f.tipo === 'cantilever') {
        a.push(rectShape(x+L*.44,0,L*.12,D,RACK.beam,RACK.beamEdge,beam*.18));
        for(let d=0;d<3;d++) a.push(rectShape(x+L*.24,D*(.16+d*.25),L*.52,D*.18,RACK.load,RACK.loadEdge,beam*.15));
      } else {
        a.push(rectShape(x,0,L,beam,RACK.beam,RACK.beamEdge,beam*.12),
          rectShape(x,D-beam,L,beam,RACK.beam,RACK.beamEdge,beam*.12));
        const count = pal ? g.np : Math.max(1,Math.min(3,Math.floor(L/650)));
        for(let q=0;q<count;q++) for(let d=0;d<deep;d++) {
          const cw=L/count, cd=(D-2*beam)/deep, x0=pal ? x+g.gp+q*(g.ucw+g.gp) : x+q*cw+cw*.08, y0=beam+d*cd+cd*.08;
          const ww=pal ? g.ucw : cw*.84, hh=cd*.84;
          a.push(rectShape(x0,y0,ww,hh,pal?RACK.wood:RACK.box,RACK.loadEdge,beam*.14));
          if(pal) {
            for(let k=1;k<4;k++) a.push(lineShape(x0+ww*k/4,y0,x0+ww*k/4,y0+hh,RACK.woodEdge,beam*.10));
            a.push(rectShape(x0+ww*.12,y0+hh*.12,ww*.76,hh*.76,RACK.load,RACK.loadEdge,beam*.13));
            a.push(lineShape(x0+ww*.5,y0+hh*.12,x0+ww*.5,y0+hh*.88,RACK.boxLine,beam*.10));
          }
        }
      }
    }
    for(let i=0;i<=f.n;i++) {
      const x=clamp(i*L-post/2,0,total-post);
      if(f.tipo !== 'cantilever') {
        a.push(lineShape(x+post/2,post,x+post/2,D-post,RACK.brace,beam*.4),
          lineShape(x+post/2,post,x+post/2,D/2,RACK.brace,beam*.55));
        a.push(rectShape(x,0,post,post,RACK.frame,RACK.frameEdge,beam*.12),
          rectShape(x,D-post,post,post,RACK.frame,RACK.frameEdge,beam*.12));
      }
    }
    return a;
  }
  function loadShapes(x,y,w,h,pal) {
    const a=[], p=pal ? Math.min(h*.18,150) : 0, sw=Math.max(2,Math.min(w,h)*.014);
    a.push(rectShape(x,y,w,h-p,RACK.load,RACK.loadEdge,sw));
    a.push(lineShape(x+w*.5,y,x+w*.5,y+h-p,RACK.boxLine,sw*.7));
    if(pal) {
      a.push(rectShape(x,y+h-p,w,p,RACK.wood,RACK.woodEdge,sw));
      for(let j=1;j<3;j++) a.push(lineShape(x+w*j/3,y+h-p,x+w*j/3,y+h,RACK.woodEdge,sw));
      a.push(lineShape(x,y+h-p*.42,x+w,y+h-p*.42,RACK.woodEdge,sw*.65));
    }
    return a;
  }
  function drawPlanta() {
    const of = getOf(); if (!of) return;
    const { w, h, dpr } = sizeCanvas(cvP);
    const ctx = ctxP;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (needFit) { fitView(w, h); needFit = false; }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#e9eef5'; ctx.fillRect(0, 0, w, h);

    const { L, A } = of.nave;
    const p0 = w2s(0, 0), p1 = w2s(L, A);

    /* Rejilla */
    const steps = [100, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000];
    let step = 100000;
    for (let i = 0; i < steps.length; i++) { if (steps[i] * view.k >= 16) { step = steps[i]; break; } }
    const wl = s2w(0, 0), wr = s2w(w, h);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#dde5ee';
    const startX = Math.floor(wl.x / step) * step, startY = Math.floor(wl.y / step) * step;
    ctx.beginPath();
    for (let x = startX; x <= wr.x; x += step) { const sx = Math.round(w2s(x, 0).x) + 0.5; ctx.moveTo(sx, 0); ctx.lineTo(sx, h); }
    for (let y = startY; y <= wr.y; y += step) { const sy = Math.round(w2s(0, y).y) + 0.5; ctx.moveTo(0, sy); ctx.lineTo(w, sy); }
    ctx.stroke();

    /* Nave */
    ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);
    ctx.strokeStyle = '#2b405a'; ctx.lineWidth = 2.5; ctx.strokeRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y);

    /* Cotas de la nave */
    ctx.save();
    ctx.font = '600 12px Inter, system-ui, sans-serif'; ctx.fillStyle = '#5b6c82'; ctx.strokeStyle = '#5b6c82'; ctx.lineWidth = 1;
    const yD = p1.y + 26;
    ctx.beginPath(); ctx.moveTo(p0.x, yD); ctx.lineTo(p1.x, yD);
    ctx.moveTo(p0.x, yD - 5); ctx.lineTo(p0.x, yD + 5); ctx.moveTo(p1.x, yD - 5); ctx.lineTo(p1.x, yD + 5); ctx.stroke();
    tag(ctx, `Largo ${fmt(L)} mm (${fmtM(L)} m)`, (p0.x + p1.x) / 2, yD);
    const xD = p0.x - 26;
    ctx.beginPath(); ctx.moveTo(xD, p0.y); ctx.lineTo(xD, p1.y);
    ctx.moveTo(xD - 5, p0.y); ctx.lineTo(xD + 5, p0.y); ctx.moveTo(xD - 5, p1.y); ctx.lineTo(xD + 5, p1.y); ctx.stroke();
    ctx.translate(xD, (p0.y + p1.y) / 2); ctx.rotate(-Math.PI / 2);
    tag(ctx, `Ancho ${fmt(A)} mm (${fmtM(A)} m)`, 0, 0);
    ctx.restore();

    /* Guías de alineación */
    if (guides.x.length || guides.y.length) {
      ctx.save(); ctx.strokeStyle = '#e07b00'; ctx.lineWidth = 1; ctx.setLineDash([5, 4]);
      guides.x.forEach((gx) => { const sx = w2s(gx, 0).x; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, h); ctx.stroke(); });
      guides.y.forEach((gy) => { const sy = w2s(0, gy).y; ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(w, sy); ctx.stroke(); });
      ctx.restore();
    }

    /* Filas */
    of.filas.forEach((f) => {
      const sys = sysOf(f), b = boxOf(f), q0 = w2s(b.x, b.y), q1 = w2s(b.x + b.w, b.y + b.h);
      const sw = q1.x - q0.x, sh = q1.y - q0.y;
      ctx.save();
      if (f.dir === 'H') ctx.translate(q0.x,q0.y);
      else { ctx.translate(q1.x,q0.y); ctx.rotate(Math.PI/2); }
      ctx.scale(view.k,view.k); paintShapes(ctx,rackPlan(f)); ctx.restore();
      /* Etiqueta */
      const minPx = Math.min(sw, sh);
      if (minPx >= 14) {
        const fs = clamp(minPx * 0.42, 9, 15);
        ctx.save(); ctx.translate((q0.x + q1.x) / 2, (q0.y + q1.y) / 2);
        if (f.dir === 'V' && sh > sw) ctx.rotate(-Math.PI / 2);
        ctx.font = `700 ${fs}px Inter, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,25,45,.55)'; ctx.strokeText(f.nom, 0, 0);
        ctx.fillStyle = '#fff'; ctx.fillText(f.nom, 0, 0);
        ctx.restore();
      }
      /* Selección */
      if (f.id === selId) {
        ctx.save(); ctx.strokeStyle = '#f2b21c'; ctx.lineWidth = 2.5; ctx.setLineDash([]);
        roundRect(ctx, q0.x - 3, q0.y - 3, sw + 6, sh + 6, 4); ctx.stroke();
        ctx.fillStyle = '#f2b21c';
        [[q0.x, q0.y], [q1.x, q0.y], [q0.x, q1.y], [q1.x, q1.y]].forEach((p) => ctx.fillRect(p[0] - 4, p[1] - 4, 8, 8));
        ctx.restore();
        /* cotas de la fila seleccionada */
        tag(ctx, `${fmt(b.w)} × ${fmt(b.h)} mm`, (q0.x + q1.x) / 2, q0.y - 16, { bg: 'rgba(255,248,224,.96)', border: '#f2b21c', color: '#5e4300' });
      }
    });

    if (!of.filas.length) {
      /* Mensaje de ayuda dentro de la nave, adaptado al ancho disponible */
      const bw = Math.max(80, p1.x - p0.x - 24), cx = (p0.x + p1.x) / 2;
      const small = bw < 420;
      const lines = small
        ? ['Pulsa «+ Fila de', 'estantería» para', 'empezar a dibujar']
        : ['Pulsa «+ Fila de estantería» para empezar a dibujar la distribución'];

      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#5b6c82';
      let fs = small ? 13 : 15;
      ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
      const widest = Math.max.apply(null, lines.map((l) => ctx.measureText(l).width));
      if (widest > bw) {
        fs = Math.max(10, fs * (bw / widest));
        ctx.font = `600 ${fs}px Inter, system-ui, sans-serif`;
      }
      const cyNave = (p0.y + p1.y) / 2;
      const lh = fs * 1.45;
      lines.forEach((l, i) => ctx.fillText(l, cx, cyNave - ((lines.length - 1) * lh) / 2 + i * lh));
      if (!small && bw > 620) {
        ctx.font = '500 12.5px Inter, system-ui, sans-serif';
        const sub = ['Arrastra las filas sobre la nave: se ajustan a la rejilla de 100 mm', 'y se alinean automáticamente con los muros y las demás filas'];
        const top = cyNave + lines.length * lh * 0.5 + 6;
        sub.forEach((l, i) => { if (ctx.measureText(l).width <= bw) ctx.fillText(l, cx, top + i * 18); });
      }
      ctx.restore();
    }
  }

  /* ============================================================
     Dibujo: alzado (canvas 2D)
     ============================================================ */
  function drawAlzado() {
    const of = getOf(); if (!of) return;
    const { w, h, dpr } = sizeCanvas(cvA);
    const ctx = ctxA;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#e9eef5'; ctx.fillRect(0, 0, w, h);

    let f = of.filas.find((r) => r.id === alzRowId);
    if (!f) { f = of.filas.find((r) => r.id === selId) || of.filas[0]; }
    if (!f) {
      alzRowId = null;
      ctx.fillStyle = '#5b6c82'; ctx.font = '600 15px Inter, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Añade filas en la pestaña Planta para ver su alzado', w / 2, h / 2);
      $('#alzInfo').textContent = '';
      return;
    }
    alzRowId = f.id;
    if ($('#selAlzado').value !== f.id) $('#selAlzado').value = f.id;

    const sys = sysOf(f), total = f.n * f.largo, H = f.alto;
    const padL = 92, padR = 92, padT = 46, padB = 64;
    const k = Math.max(0.0001, Math.min((w - padL - padR) / total, (h - padT - padB) / H));
    const ox = padL + Math.max(0, (w - padL - padR - total * k) / 2);
    const drawH = H * k;
    const usableH = Math.max(80, h - padT - padB);
    const oy = padT + (usableH + drawH) / 2;
    const X = (mm) => ox + mm * k, Y = (mm) => oy - mm * k;

    /* rejilla vertical cada 1 m si cabe */
    ctx.strokeStyle = '#dde5ee'; ctx.lineWidth = 1; ctx.beginPath();
    if (1000 * k >= 22) for (let m = 0; m <= total; m += 1000) { const sx = Math.round(X(m)) + 0.5; ctx.moveTo(sx, padT - 8); ctx.lineTo(sx, oy); }
    ctx.stroke();

    /* suelo */
    ctx.strokeStyle = '#22374f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ox - 24, oy); ctx.lineTo(X(total) + 24, oy); ctx.stroke();

    /* bastidores, largueros y unidades de carga a escala real */
    const g = geoAlz(f), fw = Math.max(3, g.pw * k);
    for (let i = 0; i <= f.n; i++) { ctx.fillStyle = RACK.frame; ctx.fillRect(X(i * f.largo) - fw / 2, Y(H), fw, H * k); }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    g.levels.forEach((l) => {
      const yy = Y(l.base), th = Math.max(2, g.bh * k), bh = Math.max(4, l.hl * k);
      if (l.beam) { ctx.fillStyle = RACK.beam; ctx.fillRect(X(0), yy, total * k, th); }
      for (let i = 0; i < f.n; i++) {
        for (let q = 0; q < g.np; q++) {
          const bx = X(i * f.largo + g.gp + q * (g.ucw + g.gp)), bw = g.ucw * k;
          ctx.save(); ctx.translate(bx,yy-bh); ctx.scale(k,k);
          paintShapes(ctx,loadShapes(0,0,g.ucw,l.hl,g.pal)); ctx.restore();
        }
      }
      if (l.base > 0) { ctx.font = '500 11px Inter, system-ui, sans-serif'; ctx.fillStyle = '#5b6c82'; ctx.fillText('+' + fmt(l.base), ox - 10, yy); }
    });
    ctx.font = '500 11px Inter, system-ui, sans-serif'; ctx.fillStyle = '#5b6c82'; ctx.textAlign = 'right';
    ctx.fillText('+0', ox - 10, oy);

    /* cota de longitud */
    const yD = oy + 30;
    ctx.strokeStyle = '#5b6c82'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(X(0), yD); ctx.lineTo(X(total), yD);
    ctx.moveTo(X(0), yD - 5); ctx.lineTo(X(0), yD + 5); ctx.moveTo(X(total), yD - 5); ctx.lineTo(X(total), yD + 5); ctx.stroke();
    tag(ctx, `${f.n} × ${fmt(f.largo)} = ${fmt(total)} mm (${fmtM(total)} m)`, (X(0) + X(total)) / 2, yD + 16);

    /* cota de altura */
    const xD = X(total) + 30;
    ctx.beginPath(); ctx.moveTo(xD, Y(0)); ctx.lineTo(xD, Y(H));
    ctx.moveTo(xD - 5, Y(0)); ctx.lineTo(xD + 5, Y(0)); ctx.moveTo(xD - 5, Y(H)); ctx.lineTo(xD + 5, Y(H)); ctx.stroke();
    ctx.save(); ctx.translate(xD + 16, Y(H / 2)); ctx.rotate(-Math.PI / 2);
    tag(ctx, `${fmt(H)} mm`, 0, 0); ctx.restore();

    /* título */
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#22374f'; ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.fillText(`ALZADO · ${f.nom} · ${sys.nombre}`, 12, 18);
    ctx.fillStyle = '#5b6c82'; ctx.font = '500 11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    const meta = `${f.n} módulos · ${f.niveles} niveles · ${fmt(f.carga)} kg/nivel · ${fmt(rowStats(f).cap)} kg totales`;
    ctx.fillText(meta, 12, 36);

    $('#alzInfo').textContent = `${f.nom}: ${fmt(total)} mm de longitud, ${fmt(H)} mm de alto · ${fmt(rowStats(f).peso)} kg estimados`;
  }

  /* ============================================================
     Interacción en la planta: seleccionar, arrastrar, pan, zoom
     ============================================================ */
  let drag = null; // {mode:'row'|'pan', ...}
  let hoverId = null;

  function canvasPos(e) { const r = cvP.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function hitRow(p) {
    const of = getOf(), wp = s2w(p.x, p.y);
    for (let i = of.filas.length - 1; i >= 0; i--) {
      const b = boxOf(of.filas[i]);
      if (wp.x >= b.x && wp.x <= b.x + b.w && wp.y >= b.y && wp.y <= b.y + b.h) return of.filas[i];
    }
    return null;
  }

  /** Busca el mejor ajuste en un eje: alineación con muros/otras filas o rejilla de 100 mm. */
  function snapAxis(val, size, targets, th) {
    let best = null;
    targets.forEach((t) => { const d = Math.abs(val - t.v); if (d <= th && (!best || d < best.d)) best = { d, v: t.v, g: t.g }; });
    if (best) return { v: best.v, g: best.g };
    return { v: Math.round(val / 100) * 100, g: null };
  }

  function targetsFor(axis, of, row) {
    const b = boxOf(row), L = of.nave.L, A = of.nave.A;
    const size = axis === 'x' ? b.w : b.h, total = axis === 'x' ? L : A, t = [];
    t.push({ v: 0, g: 0 }, { v: total - size, g: total }, { v: (total - size) / 2, g: total / 2 });
    of.filas.forEach((o) => {
      if (o.id === row.id) return;
      const ob = boxOf(o);
      const s = axis === 'x' ? ob.x : ob.y, sz = axis === 'x' ? ob.w : ob.h;
      t.push({ v: s, g: s }, { v: s + sz - size, g: s + sz }, { v: s + sz / 2 - size / 2, g: s + sz / 2 });
    });
    return t;
  }

  cvP.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const of = getOf(); cvP.focus({ preventScroll: true });
    const p = canvasPos(e), row = hitRow(p);
    cvP.setPointerCapture(e.pointerId);
    if (row) {
      setSel(row.id); alzRowId = row.id;
      const wp = s2w(p.x, p.y);
      drag = { mode: 'row', row, offx: wp.x - row.x, offy: wp.y - row.y, moved: false, snap: snapshot(), px: p.x, py: p.y };
      renderProps(of); renderToolbarInfo(of); drawPlanta();
    } else {
      drag = { mode: 'pan', moved: false, px: p.x, py: p.y, ox: view.x, oy: view.y, wasSel: selId };
    }
  });

  cvP.addEventListener('pointermove', (e) => {
    const of = getOf();
    const p = canvasPos(e);
    if (!drag) {
      const r = hitRow(p);
      const id = r ? r.id : null;
      cvP.style.cursor = id ? 'grab' : 'default';
      if (id !== hoverId) hoverId = id;
      return;
    }
    if (drag.mode === 'pan') {
      const dx = p.x - drag.px, dy = p.y - drag.py;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      view.x = drag.ox + dx; view.y = drag.oy + dy;
      drawPlanta();
      return;
    }
    /* arrastrar fila */
    const row = drag.row, wp = s2w(p.x, p.y), b = boxOf(row);
    const th = Math.max(60, 12 / view.k);
    const sx = snapAxis(wp.x - drag.offx, b.w, targetsFor('x', of, row), th);
    const sy = snapAxis(wp.y - drag.offy, b.h, targetsFor('y', of, row), th);
    let nx = sx.v, ny = sy.v;
    nx = b.w <= of.nave.L ? clamp(nx, 0, of.nave.L - b.w) : nx;
    ny = b.h <= of.nave.A ? clamp(ny, 0, of.nave.A - b.h) : ny;
    guides.x = sx.g != null ? [sx.g] : []; guides.y = sy.g != null ? [sy.g] : [];
    if (nx !== row.x || ny !== row.y) drag.moved = true;
    row.x = nx; row.y = ny;
    cvP.style.cursor = 'grabbing';
    drawPlanta(); renderToolbarInfo(of); renderFilaCalc(of);
    $('#tbInfo').textContent += `  ·  ${row.nom}: X ${fmt(row.x)} · Y ${fmt(row.y)} mm`;
  });

  function endDrag(e) {
    if (!drag) return;
    const of = getOf();
    const d = drag; drag = null;
    guides.x = []; guides.y = [];
    if (d.mode === 'row') {
      cvP.style.cursor = 'grab';
      if (d.moved) { pushSnap(d.snap); touch(of); render(); } else drawPlanta();
    } else {
      if (!d.moved && d.wasSel) { setSel(null); renderProps(of); drawPlanta(); }
      else { drawPlanta(); }
    }
  }
  cvP.addEventListener('pointerup', endDrag);
  cvP.addEventListener('pointercancel', endDrag);

  cvP.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = canvasPos(e), wp = s2w(p.x, p.y);
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    view.k = clamp(view.k * factor, 0.0002, 2);
    view.x = p.x - wp.x * view.k; view.y = p.y - wp.y * view.k;
    drawPlanta();
  }, { passive: false });

  cvP.addEventListener('dblclick', (e) => {
    const row = hitRow(canvasPos(e));
    if (row) { setSel(row.id); renderProps(getOf()); const el = $('[data-fila="nom"]'); if (el) { el.focus(); el.select(); } }
  });

  cvP.addEventListener('keydown', (e) => {
    const of = getOf();
    if (e.key === 'Escape') { setSel(null); renderProps(of); drawPlanta(); return; }
    const row = selRow(); if (!row) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteRow(); return; }
    const step = e.shiftKey ? 10 : 100, b = boxOf(row);
    let dx = 0, dy = 0;
    if (e.key === 'ArrowLeft') dx = -step; else if (e.key === 'ArrowRight') dx = step;
    else if (e.key === 'ArrowUp') dy = -step; else if (e.key === 'ArrowDown') dy = step;
    if (dx || dy) {
      e.preventDefault(); pushSnap();
      row.x = b.w <= of.nave.L ? clamp(row.x + dx, 0, of.nave.L - b.w) : row.x + dx;
      row.y = b.h <= of.nave.A ? clamp(row.y + dy, 0, of.nave.A - b.h) : row.y + dy;
      touch(of); render();
    }
  });

  /* ============================================================
     Operaciones sobre filas
     ============================================================ */
  function addRow() {
    const of = getOf();
    const sys = SISTEMAS[tipoNuevo] || SISTEMAS[TIPO_DEF];
    const largo = 4 * sys.def.largo;
    const b = tipoNuevo === 'compacto' ? { w: sys.def.fondo, h: largo } : { w: largo, h: sys.def.fondo };
    const pos = placeFree(of, b.w, b.h);
    const row = makeRow(of, tipoNuevo, pos.x, pos.y);
    pushSnap(); of.filas.push(row); setSel(row.id); alzRowId = row.id; touch(of); render();
  }

  function deleteRow() {
    const of = getOf(), row = selRow(); if (!row) return;
    pushSnap(); of.filas = of.filas.filter((f) => f.id !== row.id);
    setSel(null); if (alzRowId === row.id) alzRowId = null;
    touch(of); render();
  }

  async function duplicateRow() {
    const of = getOf(), row = selRow(); if (!row) return;
    const b = boxOf(row);
    const html = '<p>Indica la separación libre exacta entre el borde de la fila original y el de la copia.</p>' +
      '<label class="field"><span>Separación libre (mm)</span><input id="dupGap" type="number" min="0" max="100000" step="1" value="1500" required></label>' +
      '<label class="field"><span>Colocar la copia</span><select id="dupSide">' +
      '<option value="right">A la derecha</option><option value="left">A la izquierda</option>' +
      '<option value="down">Debajo</option><option value="up">Encima</option></select></label>' +
      '<p class="hint">La posición se calcula sin desplazar otras filas ni modificar la separación solicitada.</p>';
    const ok = await confirmModal({ title: 'Duplicar fila con separación exacta', bodyHtml: html, okText: 'Duplicar fila' });
    if (!ok) return;
    const gapEl = $('#dupGap'), sideEl = $('#dupSide');
    const gap = Number(gapEl && gapEl.value), side = sideEl && sideEl.value;
    if (!Number.isInteger(gap) || gap < 0 || gap > 100000 || !['right', 'left', 'down', 'up'].includes(side)) {
      await confirmModal({ title: 'Datos no válidos', bodyHtml: '<p>Introduce una separación entera en milímetros igual o superior a cero.</p>', okText: 'Entendido', hideCancel: true });
      return;
    }
    const copy = JSON.parse(JSON.stringify(row));
    copy.id = uid(); copy.nom = nextRowName(of);
    if (side === 'right') { copy.x = b.x + b.w + gap; copy.y = b.y; }
    if (side === 'left') { copy.x = b.x - b.w - gap; copy.y = b.y; }
    if (side === 'down') { copy.x = b.x; copy.y = b.y + b.h + gap; }
    if (side === 'up') { copy.x = b.x; copy.y = b.y - b.h - gap; }
    const cb = boxOf(copy), { L, A } = of.nave;
    const outside = cb.x < 0 || cb.y < 0 || cb.x + cb.w > L || cb.y + cb.h > A;
    const collision = of.filas.find((other) => overlap(cb, boxOf(other)));
    if (outside || collision) {
      const reason = outside
        ? 'La copia no cabe en la nave con esa separación. No se ha modificado la posición ni la distancia.'
        : 'La posición calculada se solapa con ' + collision.nom + '. No se ha movido ninguna fila ni se ha reducido la separación.';
      await confirmModal({ title: 'No se puede duplicar en esa posición', bodyHtml: '<p>' + esc(reason) + '</p><p>Prueba otro lado o una separación distinta.</p>', okText: 'Entendido', hideCancel: true });
      return;
    }
    pushSnap();
    of.filas.push(copy); setSel(copy.id); alzRowId = copy.id; touch(of); render();
  }

  function rotateRow() {
    const of = getOf(), row = selRow(); if (!row) return;
    pushSnap();
    const b = boxOf(row), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    row.dir = row.dir === 'H' ? 'V' : 'H';
    const nb = boxOf(row);
    row.x = Math.round((cx - nb.w / 2) / 100) * 100; row.y = Math.round((cy - nb.h / 2) / 100) * 100;
    keepInside(of, row);
    touch(of); render();
  }

  /* ============================================================
     Render de interfaz
     ============================================================ */
  function renderHeader(of) {
    const setVal = (el, v) => { if (el && document.activeElement !== el) el.value = v; };
    setVal($('#ofNombre'), of.nombre); setVal($('#ofCliente'), of.cliente); setVal($('#ofCodigo'), of.codigo || '');
    $$('[data-nave]').forEach((el) => setVal(el, of.nave[el.dataset.nave]));
    $$('[data-of="descripcion"]').forEach((el) => setVal(el, of.descripcion || ''));
  }

  function estadoInfo(of) {
    if (of.estado === 'VALIDADO' && !of.revalidar) return { cls: 'validado', text: 'VALIDADO', mini: 'Validado' };
    if (of.estado === 'VALIDADO' && of.revalidar) return { cls: 'preliminar', text: 'VALIDADO · REVISAR', mini: 'Validado · revisar' };
    return { cls: 'preliminar', text: 'PRELIMINAR', mini: 'Preliminar' };
  }

  function renderEstadoUI(of) {
    const inf = estadoInfo(of), badge = $('#estadoBadge'), btn = $('#btnEstado');
    badge.className = 'badge ' + inf.cls; badge.textContent = inf.text;
    if (of.estado === 'VALIDADO' && !of.revalidar) { btn.textContent = 'Volver a preliminar'; btn.className = 'btn primary'; }
    else if (of.estado === 'VALIDADO' && of.revalidar) { btn.textContent = 'Revalidar proyecto técnico'; btn.className = 'btn primary'; }
    else { btn.textContent = 'Convertir en proyecto técnico'; btn.className = 'btn primary'; }
  }

  function renderList() {
    const ul = $('#listaOfertas'); ul.innerHTML = '';
    store.ofertas.forEach((o) => {
      const li = document.createElement('li');
      const inf = estadoInfo(o);
      li.innerHTML = `<button class="offer-item${o.id === store.actualId ? ' active' : ''}" type="button" data-of-id="${esc(o.id)}">
        <span class="oi-name">${esc(o.nombre || 'Sin nombre')}</span>
        <span class="oi-meta">${esc(o.codigo || '')} · ${esc(o.cliente || 'Sin cliente')} · ${o.filas.length} fila(s)</span>
        <span class="badge mini ${inf.cls}">${esc(inf.mini)}</span>
      </button>`;
      ul.appendChild(li);
    });
  }

  function renderToolbarInfo(of) {
    const st = sumStats(of);
    $('#tbInfo').textContent = `${of.filas.length} fila(s) · ${st.mods} módulos · ${fmtM(st.linear)} m lineales · huella ${nf2.format(st.area)} m² (${nf1.format(st.ocup)} % de la nave)`;
  }

  function renderFilaCalc(of) {
    const row = selRow(); if (!row) return;
    const box = $('#filaCalc'); const r = rowStats(row), sys = r.sys, g = minGaps(of, row);
    const warn = [];
    if (row.alto > of.nave.H - 300) warn.push('Altura sin holgura bajo cubierta');
    if (r.box.x < 0 || r.box.y < 0 || r.box.x + r.box.w > of.nave.L || r.box.y + r.box.h > of.nave.A) warn.push('La fila sobresale de la nave');
    if (row.carga > sys.lim.cargaMax) warn.push('Carga por nivel por encima del máximo orientativo');
    if (row.largo < sys.lim.largo[0] || row.largo > sys.lim.largo[1] || row.fondo < sys.lim.fondo[0] || row.fondo > sys.lim.fondo[1] || row.alto < sys.lim.alto[0] || row.alto > sys.lim.alto[1]) warn.push('Dimensiones fuera del rango orientativo del sistema');
    let catLine = '';
    if (MODO_PROYECTO && row.tipo === 'selectivo') {
      const c = capRecord(row);
      ['pb', 'pl'].forEach((k) => { if (c[k] && !c[k].ok) warn.push(c[k].cap == null ? 'Perfil fuera de la tabla del fabricante' : (k === 'pb' ? 'Bastidor' : 'Larguero') + ' por debajo de la carga pedida'); });
      catLine = (c.pb || c.pl) ? '<div>Tabla Record: ' + ['pb', 'pl'].filter((k) => c[k]).map((k) => (k === 'pb' ? 'bastidor ' : 'par de largueros ') + (c[k].cap == null ? 'sin dato' : fmt(c[k].cap) + ' kg (pide ' + fmt(c[k].need) + ')')).join(' · ') + '</div>' : '';
    }
    const pal = row.tipo === 'selectivo' || row.tipo === 'compacto';
    if (pal) { const g = geoAlz(row); catLine += `<div>${row.niveles} niveles = suelo + ${Math.max(0, row.niveles - 1)} largueros · unidad de carga h ≈ ${fmt(g.levels[g.levels.length - 1].hl)} mm${g.hu0 > g.levels[g.levels.length - 1].hl ? ' (limitada por el vano)' : ''}</div>`; }
    box.innerHTML = catLine +
      `<div>Longitud: <b>${fmt(r.largoTotal)} mm</b> (${fmtM(r.largoTotal)} m) · Fondo <b>${fmt(row.fondo)} mm</b></div>` +
      `<div>Capacidad estimada: <b>${fmt(r.cap)} kg</b> (${row.niveles} niveles × ${fmt(row.carga)} kg)</div>` +
      `<div>Peso material estimado: <b>${fmtKg(r.peso)} kg</b> · Huella <b>${nf2.format(r.area)} m²</b></div>` +
      `<div>Separación libre mínima: <b>${g ? fmt(g.d) + ' mm (' + esc(g.t) + ')' : '—'}</b></div>` +
      (warn.length ? `<div class="warn"><strong class="warn">Avisos:</strong> ${warn.map(esc).join(' · ')}</div>` : '');
  }

  function renderProps(of) {
    const row = selRow();
    $('#propsVacio').classList.toggle('hidden', !!row);
    $('#propsFila').classList.toggle('hidden', !row);
    if (!row) return;
    $('#filaSelectedName').textContent = row.nom;
    const setVal = (sel, v) => { const el = $(sel); if (el && document.activeElement !== el) el.value = v; };
    setVal('[data-fila="nom"]', row.nom); setVal('[data-fila="tipo"]', row.tipo); setVal('[data-fila="dir"]', row.dir);
    setVal('[data-fila="n"]', row.n); setVal('[data-fila="largo"]', row.largo); setVal('[data-fila="fondo"]', row.fondo);
    setVal('[data-fila="alto"]', row.alto); setVal('[data-fila="niveles"]', row.niveles); setVal('[data-fila="carga"]', row.carga);
    ['puntal', 'larguero', 'hu', 'ucw'].forEach((k) => setVal(`[data-fila="${k}"]`, row[k] || ''));
    $('#catSel').classList.toggle('hidden', !MODO_PROYECTO || row.tipo !== 'selectivo');
    const palletField = $('#campoFormatoPalet'), palletSelect = $('#selFormatoPalet');
    if (palletField && palletSelect) {
      palletField.classList.toggle('hidden', !['selectivo','compacto'].includes(row.tipo));
      const width = String(row.ucw || 1200);
      palletSelect.value = ['800','1000','1200'].includes(width) ? width : 'otro';
    }
    setVal('[data-fila="pb"]', row.pb || ''); setVal('[data-fila="pl"]', row.pl || '');
    renderFilaCalc(of);
  }

  function renderAlzSelect(of) {
    const cur = alzRowId || selId || (of.filas[0] && of.filas[0].id);
    const opts = of.filas.map((f) => `<option value="${esc(f.id)}">${esc(f.nom)} — ${esc(sysOf(f).nombre)}</option>`).join('');
    ['#selAlzado','#selPerfil'].forEach((q) => { const sel = $(q); if (!sel) return; sel.innerHTML = opts; if (cur && of.filas.some((f) => f.id === cur)) sel.value = cur; });
  }

  function svgPerfilOf(f) {
    const sys = sysOf(f), D = Math.max(300, Number(f.fondo) || 1000), H = Math.max(1200, Number(f.alto) || 2500);
    /* Perfil de presentación: escala gráfica normalizada en X para que profundidades
       pequeñas no desaparezcan frente a alturas grandes. Las cotas conservan el valor real. */
    const DW = Math.max(D, H * 0.82), px = Math.max(DW * 0.10, 180), py = Math.max(H * 0.09, 220);
    const x0 = px, x1 = px + DW, y0 = py, y1 = py + H;
    const fs = Math.max(78, Math.min(DW, H) * 0.052), out = [];
    const line = (a,b,c,d,color='#33475f',width=18) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${(DW+px*2.2).toFixed(0)} ${(H+py*2.15).toFixed(0)}" class="doc-planta doc-profile" role="img" aria-label="Perfil lateral esquemático de ${esc(f.nom)}">`);
    out.push(`<text x="${px}" y="${py*.52}" font-size="${fs}" font-weight="700" fill="#22374f" font-family="Inter,Arial,sans-serif">PERFIL · ${esc(f.nom)} · ${esc(sys.nombre)}</text>`);
    out.push(line(x0-px*.12,y1,x1+px*.12,y1,'#22374f',Math.max(16,fs*.14)));
    if (f.tipo === 'cantilever') {
      const colX=x0+DW*.2, levels=Math.max(2,Math.min(8,Number(f.niveles)||4));
      out.push(`<rect x="${colX-45}" y="${y0}" width="90" height="${H}" fill="${RACK.frame}"/>`);
      for(let i=1;i<=levels;i++){const yy=y1-H*i/(levels+1);out.push(line(colX,yy,x1,yy,RACK.beam,Math.max(28,fs*.22)),`<circle cx="${colX}" cy="${yy}" r="38" fill="#fff" stroke="#33475f" stroke-width="16"/>`);}
    } else {
      const pw=Math.max(65,DW*.035);
      out.push(`<rect x="${x0}" y="${y0}" width="${pw}" height="${H}" rx="5" fill="${RACK.frame}"/><rect x="${x1-pw}" y="${y0}" width="${pw}" height="${H}" rx="5" fill="${RACK.frame}"/>`);
      const bays=Math.max(3,Math.min(8,Number(f.niveles)||4)), step=H/bays;
      for(let i=0;i<bays;i++){const ya=y1-i*step,yb=y1-(i+1)*step;out.push(line(x0+pw,ya,x1-pw,yb,RACK.brace,Math.max(18,fs*.12)),line(x1-pw,ya,x0+pw,yb,RACK.brace,Math.max(18,fs*.12)));if(i>0)out.push(line(x0+pw,ya,x1-pw,ya,RACK.brace,Math.max(22,fs*.15)));}
      out.push(`<text x="${x0+DW*.5}" y="${y0+H*.52}" text-anchor="middle" font-size="${fs*.82}" fill="#5b6c82" font-family="Inter,Arial,sans-serif">Arriostramiento esquemático</text>`);
    }
    const dy=y1+py*.38, dx=x1+px*.30, lw=Math.max(10,fs*.055);
    out.push(line(x0,dy,x1,dy,'#5b6c82',lw),line(x0,dy-fs*.18,x0,dy+fs*.18,'#5b6c82',lw),line(x1,dy-fs*.18,x1,dy+fs*.18,'#5b6c82',lw));
    out.push(`<text x="${x0+DW/2}" y="${dy+fs*.62}" text-anchor="middle" font-size="${fs*.86}" fill="${RACK.frame}" font-family="Inter,Arial,sans-serif">Profundidad real: ${fmt(D)} mm</text>`);
    out.push(line(dx,y0,dx,y1,'#5b6c82',lw),line(dx-fs*.18,y0,dx+fs*.18,y0,'#5b6c82',lw),line(dx-fs*.18,y1,dx+fs*.18,y1,'#5b6c82',lw));
    out.push(`<text x="${dx+fs*.72}" y="${y0+H/2}" text-anchor="middle" font-size="${fs*.86}" fill="${RACK.frame}" transform="rotate(90 ${dx+fs*.72} ${y0+H/2})" font-family="Inter,Arial,sans-serif">Altura: ${fmt(H)} mm</text>`);
    out.push(`<text x="${px}" y="${y1+py*1.28}" font-size="${fs*.62}" fill="#8a5a00" font-family="Inter,Arial,sans-serif">ESQUEMA NORMALIZADO · NO A ESCALA · COTAS REALES EN mm</text>`);
    out.push('</svg>'); return out.join('');
  }

  function renderPerfil(of) {
    renderAlzSelect(of);
    const f=of.filas.find((r)=>r.id===(alzRowId||selId))||of.filas[0], host=$('#perfilView');
    if(!f){host.innerHTML='<p class="empty">Añade una fila para generar el perfil lateral.</p>';$('#perfilInfo').textContent='';return;}
    alzRowId=f.id;$('#selPerfil').value=f.id;host.innerHTML=svgPerfilOf(f);
    $('#perfilInfo').textContent=`${f.nom} · Profundidad ${fmt(f.fondo)} mm · Altura ${fmt(f.alto)} mm`;
  }

  function renderMateriales(of) {
    const wrap = $('#matWrap');
    if (!of.filas.length) { wrap.innerHTML = '<p class="empty">Añade filas en la pestaña Planta para obtener las mediciones y materiales estimados.</p>'; return; }
    const st = sumStats(of), mats = materiales(of);
    const validado = of.estado === 'VALIDADO' && !of.revalidar;
    const note = validado
      ? `<p class="mat-note ok"><b>Proyecto VALIDADO (${fdate(of.validadoEn)}).</b> Medición definitiva del diseño revisado. Las capacidades son orientativas y deben confirmarse con los cálculos estructurales y la documentación del fabricante.</p>`
      : `<p class="mat-note warn"><b>Diseño PRELIMINAR.</b> Mediciones y materiales estimados para la oferta comercial; no usar para fabricación ni ejecución hasta la validación técnica.</p>`;
    let perRow = '<table class="mat"><thead><tr><th>Fila</th><th>Sistema</th><th>Módulos</th><th>Módulo L×F×H (mm)</th><th>Niveles</th><th>Carga kg/nivel</th><th>Longitud (m)</th><th>Huella (m²)</th><th>Capacidad (kg)</th><th>Peso est. (kg)</th></tr></thead><tbody>';
    of.filas.forEach((f) => {
      const r = rowStats(f);
      perRow += `<tr><td><b>${esc(f.nom)}</b></td><td>${esc(r.sys.nombre)}</td><td>${f.n}</td><td>${fmt(f.largo)}×${fmt(f.fondo)}×${fmt(f.alto)}</td><td>${f.niveles}</td><td>${fmt(f.carga)}</td><td>${fmtM(r.largoTotal)}</td><td>${nf2.format(r.area)}</td><td>${fmt(r.cap)}</td><td>${fmtKg(r.peso)}</td></tr>`;
    });
    perRow += `</tbody><tfoot><tr><td colspan="2">Total</td><td>${st.mods}</td><td></td><td></td><td></td><td>${fmtM(st.linear)}</td><td>${nf2.format(st.area)}</td><td>${fmt(st.cap)}</td><td>${fmtKg(st.peso)}</td></tr></tfoot></table>`;

    const inp = (k, f, v, t, w) => `<input${f === 'desc' ? ' list="dlPiezas"' : ''} data-mk="${esc(k)}" data-f="${f}" type="${t}" value="${esc(v)}"${t === 'number' ? ` min="0" step="${f === 'precio' ? '0.01' : '1'}"` : ''} style="width:${w}">`;
    let agg = '<table class="mat"><thead><tr><th>Ref.</th><th>Descripción (editable)</th><th>Filas</th><th>UD</th><th>Cantidad</th><th>Peso unit. (kg)</th><th>Precio unit. (€)</th><th>Importe (€)</th><th>Proveedor (interno)</th></tr></thead><tbody>';
    mats.forEach((m) => {
      agg += `<tr${m.edit ? ' class="edited"' : ''}><td>${esc(m.ref)}</td><td style="text-align:left">${inp(m.key, 'desc', m.desc, 'text', '100%')}</td><td>${esc(m.filas)}</td><td>${esc(m.ud)}</td><td>${inp(m.key, 'cant', m.cant, 'number', '80px')}</td>` +
        `<td>${m.extra ? inp(m.key, 'kgu', m.kgu, 'number', '70px') : fmtKg(m.cant ? m.kg / m.cant : 0)}</td><td>${inp(m.key, 'precio', m.precio, 'number', '90px')}</td><td>${fmtEUR(m.cant * m.precio)}</td><td>${inp(m.key, 'proveedor', m.proveedor || '', 'text', '120px')}${m.extra ? ` <button class="btn small danger" type="button" data-mact="del" data-mk="${esc(m.key)}">✕</button>` : ''}</td></tr>`;
    });
    const pesoMat = mats.reduce((s, m) => s + m.kg, 0);
    agg += `</tbody><tfoot><tr><td colspan="4">Total materiales</td><td>${fmt(mats.reduce((s, m) => s + m.cant, 0))} ud</td><td>${fmtKg(pesoMat)} kg</td><td></td><td>${fmtEUR(mats.reduce((sum, m) => sum + m.cant * m.precio, 0))}</td><td></td></tr></tfoot></table>` +
      `<div class="btn-row" style="margin-top:8px"><button class="btn small" type="button" data-mact="add">+ Añadir línea</button><button class="btn small ghost" type="button" data-mact="reset">Restaurar cantidades calculadas</button></div>`;

    const e = Object.assign({ transporte: 0, montaje: 0, otros: 0, descuento: 0, iva: 21 }, of.economia || {}), q = quoteTotals(of, mats);
    const econInput = (k, label, value, unit) => `<label class="field"><span>${label} (${unit})</span><input type="number" min="0" step="0.01" data-econ="${k}" value="${esc(value)}"></label>`;
    const econPanel = `<h3 class="mat-h">Presupuesto económico</h3><p class="hint">Introduce precios de venta sin IVA. Los precios unitarios del despiece se multiplican por las cantidades; transporte, montaje y otras partidas se añaden como importes globales.</p>
      <div class="grid2">${econInput('transporte','Transporte',e.transporte,'€')}${econInput('montaje','Montaje',e.montaje,'€')}${econInput('otros','Otras partidas',e.otros,'€')}${econInput('descuento','Descuento',e.descuento,'%')}${econInput('iva','IVA',e.iva,'%')}</div>
      <div class="quote-summary"><div><span>Materiales</span><b>${fmtEUR(q.material)}</b></div><div><span>Transporte</span><b>${fmtEUR(q.transporte)}</b></div><div><span>Montaje</span><b>${fmtEUR(q.montaje)}</b></div><div><span>Otras partidas</span><b>${fmtEUR(q.otros)}</b></div><div><span>Subtotal</span><b>${fmtEUR(q.bruto)}</b></div><div><span>Descuento (${nf1.format(q.descuentoPct)} %)</span><b>− ${fmtEUR(q.descuento)}</b></div><div><span>Base imponible</span><b>${fmtEUR(q.base)}</b></div><div><span>IVA (${nf1.format(q.ivaPct)} %)</span><b>${fmtEUR(q.iva)}</b></div><div class="grand"><span>Total oferta</span><b>${fmtEUR(q.total)}</b></div></div>`;
    const anyPrice = hasAnyPrice(of, mats), missingPrices = anyPrice && mats.some((m) => Number(m.cant) > 0 && !m.precioDefinido && !(Number(m.precio) > 0));
    const priceNotice = missingPrices ? '<p class="mat-note warn"><b>Precios pendientes:</b> hay líneas con cantidad y sin precio unitario. Revisa el despiece antes de emitir la oferta económica.</p>' : '';
    wrap.innerHTML = `<datalist id="dlPiezas">${PIEZAS.map((p) => `<option value="${esc(p)}">`).join('')}</datalist>` + note + priceNotice +
      `<h3 class="mat-h">Resumen</h3><div class="doc-stats" style="margin-bottom:14px">` +
      `<div class="doc-stat"><span>Longitud lineal</span><strong>${fmtM(st.linear)} m</strong></div>` +
      `<div class="doc-stat"><span>Huella ocupada</span><strong>${nf2.format(st.area)} m²</strong></div>` +
      `<div class="doc-stat"><span>Ocupación de la nave</span><strong>${nf1.format(st.ocup)} %</strong></div>` +
      `<div class="doc-stat"><span>Capacidad estimada</span><strong>${fmt(st.cap)} kg</strong></div>` +
      `<div class="doc-stat"><span>Peso estimado</span><strong>${fmtKg(st.peso)} kg</strong></div></div>` +
      `<h3 class="mat-h">Medición por fila</h3><div class="table-wrap">${perRow}</div>` +
      `<h3 class="mat-h">Despiece de materiales (editable: cantidades, precios, descripciones y proveedor interno)</h3><p class="hint">Las referencias y pesos son estimativos. El proveedor es un dato interno y no se incorpora al documento de oferta. Introduce los precios comerciales confirmados por GSA.</p><div class="table-wrap">${agg}</div>${econPanel}`;
  }

  /* ============================================================
     Documento de oferta (HTML + SVG)
     ============================================================ */
  function sl(x1, y1, x2, y2, stroke, w, extra) { return `<line x1="${x1.toFixed(0)}" y1="${y1.toFixed(0)}" x2="${x2.toFixed(0)}" y2="${y2.toFixed(0)}" stroke="${stroke}" stroke-width="${w.toFixed(1)}"${extra || ''}/>`; }

  function svgPlantaOf(of) {
    const L = of.nave.L, A = of.nave.A;
    const pad = Math.max(L, A) * 0.075, fs = Math.max(L, A) * 0.014;
    const out = [];
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(-pad).toFixed(0)} ${(-pad).toFixed(0)} ${(L + pad * 2).toFixed(0)} ${(A + pad * 2).toFixed(0)}" class="doc-planta" role="img" aria-label="Planta de la distribución">`);
    out.push(`<rect x="0" y="0" width="${L}" height="${A}" fill="#f6f9fc" stroke="#22374f" stroke-width="${(fs * 0.14).toFixed(1)}"/>`);
    /* cota largo */
    const yD = A + pad * 0.45;
    out.push(sl(0, yD, L, yD, '#5b6c82', fs * 0.08), sl(0, yD - fs * 0.25, 0, yD + fs * 0.25, '#5b6c82', fs * 0.08), sl(L, yD - fs * 0.25, L, yD + fs * 0.25, '#5b6c82', fs * 0.08));
    out.push(`<text x="${(L / 2).toFixed(0)}" y="${(yD - fs * 0.3).toFixed(0)}" text-anchor="middle" font-size="${(fs * 0.9).toFixed(1)}" fill="#33475f" font-family="Inter, Arial, sans-serif" font-weight="600">${esc(fmt(L))} mm (${fmtM(L)} m)</text>`);
    /* cota ancho */
    const xD = -pad * 0.45;
    out.push(sl(xD, 0, xD, A, '#5b6c82', fs * 0.08), sl(xD - fs * 0.25, 0, xD + fs * 0.25, 0, '#5b6c82', fs * 0.08), sl(xD - fs * 0.25, A, xD + fs * 0.25, A, '#5b6c82', fs * 0.08));
    out.push(`<text x="${(xD - fs * 0.3).toFixed(0)}" y="${(A / 2).toFixed(0)}" text-anchor="middle" font-size="${(fs * 0.9).toFixed(1)}" fill="#33475f" font-family="Inter, Arial, sans-serif" font-weight="600" transform="rotate(-90 ${(xD - fs * 0.3).toFixed(0)} ${(A / 2).toFixed(0)})">${esc(fmt(A))} mm (${fmtM(A)} m)</text>`);
    /* filas */
    of.filas.forEach((f) => {
      const sys = sysOf(f), b = boxOf(f);
      const transform = f.dir === 'H' ? `translate(${b.x} ${b.y})` : `translate(${b.x+b.w} ${b.y}) rotate(90)`;
      out.push(`<g transform="${transform}">${shapesSvg(rackPlan(f))}</g>`);
      const dim = `${fmtM(f.n * f.largo)} × ${fmtM(f.fondo)} m`;
      if (f.dir === 'H') out.push(`<text x="${(b.x + b.w / 2).toFixed(0)}" y="${(b.y - fs * 0.35).toFixed(0)}" text-anchor="middle" font-size="${(fs * 0.7).toFixed(1)}" fill="#33475f" font-family="Inter, Arial, sans-serif">${dim}</text>`);
      else out.push(`<text x="${(b.x + b.w + fs * 0.9).toFixed(0)}" y="${(b.y + b.h / 2).toFixed(0)}" text-anchor="middle" font-size="${(fs * 0.7).toFixed(1)}" fill="#33475f" font-family="Inter, Arial, sans-serif" transform="rotate(-90 ${(b.x + b.w + fs * 0.9).toFixed(0)} ${(b.y + b.h / 2).toFixed(0)})">${dim}</text>`);
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2, lfs = Math.min(fs, Math.min(b.w, b.h) * 0.42);
      const tr = f.dir === 'V' ? ` transform="rotate(-90 ${cx} ${cy})"` : '';
      out.push(`<text x="${cx}" y="${(cy + lfs * 0.35).toFixed(0)}"${tr} text-anchor="middle" font-size="${lfs.toFixed(1)}" font-weight="700" fill="#ffffff" font-family="Inter, Arial, sans-serif">${esc(f.nom)}</text>`);
    });
    out.push('</svg>');
    return out.join('');
  }

  /* Geometría del alzado a escala real (mm): perfiles, cotas de largueros y unidades de carga.
     Palet (selectivo/compacto): el nivel 1 apoya en el suelo y el resto sobre largueros; la altura de la
     unidad de carga se limita al vano disponible. Resto de sistemas: un nivel por balda/brazo. */
  function geoAlz(f) {
    const H = f.alto, N = Math.max(1, f.niveles), pal = f.tipo === 'selectivo' || f.tipo === 'compacto';
    const pw = f.puntal || (pal ? 100 : 60), bh = f.larguero || (pal ? 120 : 40), hu0 = f.hu || (pal ? 1500 : 0);
    const ucw = Math.max(200, Math.min(f.ucw || 1200, f.largo - 100)), np = Math.max(1, Math.floor((f.largo + 75) / (ucw + 75))), gp = (f.largo - np * ucw) / (np + 1);
    const levels = [];
    if (pal) {
      /* la unidad de carga se ajusta para que los N niveles repartan toda la altura del bastidor */
      const hmax = N > 1 ? ((H - 150) / (N - 1) - bh - 150) * ((N - 1) / N) : H - 150;
      const hl = Math.max(300, Math.min(hu0, hmax)), s = N > 1 ? Math.max(300, (H - 150 - hl) / (N - 1)) : 0;
      for (let k = 0; k < N; k++) levels.push({ base: k * s, beam: k > 0, hl });
    } else {
      const hl = Math.min((H / N) * 0.55, H * 0.14);
      for (let k = 1; k <= N; k++) levels.push({ base: (H * k) / N, beam: true, hl });
    }
    return { pw, bh, ucw, np, gp, levels, pal, hu0 };
  }

  function svgAlzadoOf(f) {
    const sys = sysOf(f), total = f.n * f.largo, H = f.alto, g = geoAlz(f);
    const top = Math.max(0, ...g.levels.map((l) => l.base + l.hl - H));      /* carga que sobresale del bastidor */
    const pad = Math.max(total, H) * 0.07, fs = Math.max(total, H) * 0.022;
    const out = [];
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(-pad * 1.1).toFixed(0)} ${(-(pad * 0.85 + top + fs * 1.6)).toFixed(0)} ${(total + pad * 2.1).toFixed(0)} ${(H + pad * 1.85 + top + fs * 1.6).toFixed(0)}" class="doc-planta" role="img" aria-label="Alzado de ${esc(f.nom)}">`);
    out.push(sl(-pad * 0.25, H, total + pad * 0.25, H, '#22374f', fs * 0.16));
    for (let i = 0; i <= f.n; i++) out.push(`<rect x="${(i * f.largo - g.pw / 2).toFixed(0)}" y="0" width="${g.pw}" height="${H}" fill="${RACK.frame}"/>`);
    g.levels.forEach((l) => {
      const y = H - l.base;
      if (l.beam) out.push(`<rect x="0" y="${y.toFixed(0)}" width="${total}" height="${g.bh}" fill="${RACK.beam}"/>`);
      for (let i = 0; i < f.n; i++) {
        for (let q = 0; q < g.np; q++) {
          const bx = i * f.largo + g.gp + q * (g.ucw + g.gp), pb = Math.min(150, l.hl * 0.3);
          out.push(shapesSvg(loadShapes(bx,y-l.hl,g.ucw,l.hl,g.pal)));
          if (g.ucw * 0.5 > fs * 2) out.push(`<text x="${(bx + g.ucw / 2).toFixed(0)}" y="${(y - l.hl / 2 + fs * 0.3).toFixed(0)}" text-anchor="middle" font-size="${Math.min(fs * 0.75, l.hl * 0.25).toFixed(1)}" fill="#ffffff" font-family="Inter, Arial, sans-serif">${fmt(f.carga / g.np)} kg</text>`);
        }
      }
      if (l.base > 0) out.push(`<text x="${(-pad * 0.2).toFixed(0)}" y="${(y + fs * 0.3).toFixed(0)}" text-anchor="end" font-size="${(fs * 0.8).toFixed(1)}" fill="#5b6c82" font-family="Inter, Arial, sans-serif">+${fmt(l.base)}</text>`);
    });
    /* cota longitud */
    const yD = H + pad * 0.45;
    out.push(sl(0, yD, total, yD, '#5b6c82', fs * 0.07), sl(0, yD - fs * 0.2, 0, yD + fs * 0.2, '#5b6c82', fs * 0.07), sl(total, yD - fs * 0.2, total, yD + fs * 0.2, '#5b6c82', fs * 0.07));
    out.push(`<text x="${(total / 2).toFixed(0)}" y="${(yD + fs * 0.95).toFixed(0)}" text-anchor="middle" font-size="${(fs * 0.85).toFixed(1)}" fill="#33475f" font-family="Inter, Arial, sans-serif">${f.n} × ${fmt(f.largo)} = ${fmt(total)} mm (${fmtM(total)} m)</text>`);
    /* cota altura */
    const xD = total + pad * 0.45;
    out.push(sl(xD, 0, xD, H, '#5b6c82', fs * 0.07), sl(xD - fs * 0.2, 0, xD + fs * 0.2, 0, '#5b6c82', fs * 0.07), sl(xD - fs * 0.2, H, xD + fs * 0.2, H, '#5b6c82', fs * 0.07));
    out.push(`<text x="${(xD + fs * 0.95).toFixed(0)}" y="${(H / 2).toFixed(0)}" text-anchor="middle" font-size="${(fs * 0.85).toFixed(1)}" fill="#33475f" font-family="Inter, Arial, sans-serif" transform="rotate(-90 ${(xD + fs * 0.95).toFixed(0)} ${(H / 2).toFixed(0)})">${fmt(H)} mm</text>`);
    /* título */
    out.push(`<text x="${(-pad * 0.25).toFixed(0)}" y="${(-(pad * 0.32 + top + fs * 1.6)).toFixed(0)}" font-size="${(fs * 1.05).toFixed(1)}" font-weight="700" fill="#22374f" font-family="Inter, Arial, sans-serif">ALZADO ${esc(f.nom)} · ${esc(sys.nombre)}</text>`);
    out.push(`<text x="${(-pad * 0.25).toFixed(0)}" y="${(-(pad * 0.32 + top)).toFixed(0)}" font-size="${(fs * 0.85).toFixed(1)}" fill="#5b6c82" font-family="Inter, Arial, sans-serif">${f.niveles} niveles · ${fmt(f.carga)} kg/nivel · puntal ${g.pw} · larguero ${g.bh}${g.pal ? ' · UC ' + fmt(g.ucw) + '×' + fmt(g.levels[g.levels.length - 1].hl) : ''}</text>`);
    out.push('</svg>');
    return out.join('');
  }

  function stampOf(of) {
    if (of.estado === 'VALIDADO' && !of.revalidar) return `<div class="stamp val">PROYECTO VALIDADO<small>Configuración revisada el ${fdate(of.validadoEn)}</small></div>`;
    if (of.estado === 'VALIDADO' && of.revalidar) return `<div class="stamp prel">VALIDACIÓN CADUCADA<small>Modificado tras la revisión del ${fdate(of.validadoEn)} · pendiente de revalidar</small></div>`;
    return `<div class="stamp prel">OFERTA PRELIMINAR<small>Estimación comercial · no apta para fabricación ni ejecución</small></div>`;
  }

  /* ============================================================
     Logo y datos de empresa (comunes a todas las ofertas, editables)
     ============================================================ */
  const logoActual = () => store.empresa.logo || (store.empresa.sinLogo ? '' : LOGO_GSA);
  const empLine = (e) => [e.nombre, e.direccion, e.telefono && 'Tel. ' + e.telefono, e.email, e.web].filter(Boolean).join(' · ');
  const empFoot = () => esc(empLine(store.empresa) || 'GSA');
  function empHead() {
    const e = store.empresa, line = empLine(e);
    return (logoActual() ? `<img class="doc-logo-img" src="${esc(logoActual())}" alt="Logo">` : '<span class="doc-logo">GSA</span>') + (line ? `<p class="doc-emp">${esc(line)}</p>` : '');
  }
  function logoPng(url) {                                  /* dataURL PNG → bytes y tamaño (para el Word) */
    if (!url) return null;
    const s = atob(url.split(',')[1]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const dv = new DataView(u.buffer); return { data: u, w: dv.getUint32(16), h: dv.getUint32(20) };
  }
  function logoFromFile(file) {                            /* reduce a ≤600 px de ancho y guarda como PNG */
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          if (!im.width || !im.height) { rej(new Error('size')); return; }
          const k = Math.min(1, 600 / im.width, 350 / im.height), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/png'));
        };
        im.onerror = () => rej(new Error('img')); im.src = fr.result;
      };
      fr.onerror = () => rej(new Error('read')); fr.readAsDataURL(file);
    });
  }

  function docMaterialGroups(of, mats) {
    const groups = Object.keys(SISTEMAS).map((tipo) => {
      const rows = of.filas.filter((f) => f.tipo === tipo);
      return rows.length ? { tipo, title: SISTEMAS[tipo].nombre, rows, items: [] } : null;
    }).filter(Boolean);
    const shared = { title: 'Materiales compartidos y partidas manuales', items: [] };
    mats.forEach((m) => {
      const names = String(m.filas || '').split(', ').filter(Boolean);
      const owners = groups.filter((g) => names.some((n) => g.rows.some((f) => f.nom === n)));
      if (owners.length === 1) owners[0].items.push(m);
      else shared.items.push(m);
    });
    const out = groups.filter((g) => g.items.length);
    if (shared.items.length) out.push(shared);
    return out;
  }

  function docHtml(of) {
    const st = sumStats(of), mats = materiales(of), includePrices = hasAnyPrice(of, mats);
    const val = of.estado === 'VALIDADO' && !of.revalidar;
    const templateKey = GsaPlantillas.resolve(of);
    const templateValues = GsaPlantillas.values(of, store.empresa, fdate);
    const titles = GsaPlantillas.headings[templateKey];
    const clientLogo = of.documento?.logoCliente || '';
    const brandLogo = store.empresa.logo || (store.empresa.sinLogo ? '' : GsaDiseno.logo);
    let h = `<div class="template-cover gsa-cover" style="--gsa-watermark:url('${GsaDiseno.marca}')">
      <div class="gsa-cover-main">
        <div class="gsa-cover-brand-block">${brandLogo ? `<img class="gsa-cover-brand" src="${esc(brandLogo)}" alt="GSA">` : ''}</div>
        <div class="gsa-cover-title"><p>OFERTA</p><strong>${esc(of.codigo)}</strong></div>
        <div class="gsa-cover-project">
          <div class="gsa-client">${clientLogo ? `<img class="gsa-client-logo" src="${esc(clientLogo)}" alt="Logotipo del cliente">` : ''}
          <p>PARA</p><h2>${esc(of.cliente || 'Cliente pendiente')}</h2></div>
          <h1>${esc(templateValues.titulo)}</h1>
        </div>
        <div class="gsa-cover-footer"><p>${esc(templateValues.fecha)}</p>
          <p class="gsa-cover-company">${esc(store.empresa.nombre)}</p></div>
      </div>
      <div class="gsa-cover-side"><img src="${GsaDiseno.lateral}" alt=""></div>
    </div>`;
    h += `<header class="doc-head"><div>${empHead()}<h1>${esc(titles[0])}</h1>
      <p class="doc-sub">${esc(of.nombre || 'Propuesta de almacenaje')}</p></div>${stampOf(of)}</header>`;
    h += `<section class="doc-ident"><h2>Identificación de la oferta</h2><table class="doc-table doc-titleblock"><tbody>
      <tr><th>Código de oferta</th><td><b>${esc(of.codigo || '—')}</b></td><th>Fecha</th><td>${fdate(of.fecha)}</td></tr>
      <tr><th>Cliente</th><td colspan="3">${esc(of.cliente || '—')}</td></tr>
      ${templateValues.contacto ? `<tr><th>Contacto</th><td colspan="3">${esc(templateValues.contacto)}</td></tr>` : ''}
      ${[templateValues.direccion, templateValues.localidad, templateValues.provincia].some(Boolean) ? `<tr><th>Dirección</th><td colspan="3">${esc([templateValues.direccion, templateValues.localidad, templateValues.provincia].filter(Boolean).join(', '))}</td></tr>` : ''}
      <tr><th>Estado documental</th><td colspan="3">${val ? 'Proyecto validado · sujeto a confirmación técnica final' : 'Oferta preliminar · no apta para fabricación ni ejecución'}</td></tr>
    </tbody></table></section>`;

    h += `<section><h2>1. Datos de la nave</h2><div class="doc-stats">
      <div class="doc-stat"><span>Largo × ancho</span><strong>${fmtM(of.nave.L)} × ${fmtM(of.nave.A)} m</strong></div>
      <div class="doc-stat"><span>Superficie</span><strong>${nf1.format(st.naveArea)} m²</strong></div>
      <div class="doc-stat"><span>Altura libre</span><strong>${fmtM(of.nave.H)} m</strong></div>
      <div class="doc-stat"><span>Filas / módulos</span><strong>${of.filas.length} / ${st.mods}</strong></div>
      <div class="doc-stat"><span>Ocupación</span><strong>${nf1.format(st.ocup)} % (${nf2.format(st.area)} m²)</strong></div>
      <div class="doc-stat"><span>Capacidad estimada</span><strong>${fmt(st.cap)} kg</strong></div>
    </div></section>`;

    if ((of.descripcion || '').trim()) h += `<section><h2>2. Descripción de la solución</h2><p class="doc-desc">${esc(of.descripcion)}</p></section>`;
    const installation = of.documento?.plantillaDatos || {};
    if (['entreplanta', 'vario'].includes(templateKey)) {
      const fields = [['Dimensiones', installation.dimensiones], ['Superficie', installation.superficie],
        ['Altura total', installation.altura], ['Altura libre', installation.alturaLibre],
        ['Carga de uso', installation.carga], ['Material / alcance', installation.material]];
      if (fields.some(([, v]) => v)) h += `<section><h2>Características de la instalación</h2><table class="doc-table"><tbody>${fields.filter(([, v]) => v).map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section>`;
    }

    h += '<section id="templateReferences"></section>';
    h += `<section><h2>3. Distribución propuesta (planta)</h2>`;
    h += rackLegend();
    h += of.filas.length ? svgPlantaOf(of) + `<p class="doc-cap">Planta esquemática a escala. Cotas en milímetros. Las filas se identifican con su código (F1, F2…).</p>` : '<p class="doc-cap">Sin filas definidas.</p>';
    if (of.filas.length) {
      h += `<h3>Relación de filas</h3><table class="doc-table"><thead><tr><th>Fila</th><th>Sistema</th><th>Descripción del sistema</th><th>Módulos</th><th>Módulo L×F×H (mm)</th><th>Niveles</th><th>Carga kg/nivel</th><th>Longitud (m)</th></tr></thead><tbody>`;
      of.filas.forEach((f) => { h += `<tr><td><b>${esc(f.nom)}</b></td><td>${esc(sysOf(f).nombre)}</td><td style="text-align:left">${esc(sysOf(f).desc)}</td><td>${f.n}</td><td>${fmt(f.largo)}×${fmt(f.fondo)}×${fmt(f.alto)}</td><td>${f.niveles}</td><td>${fmt(f.carga)}</td><td>${fmtM(f.n * f.largo)}</td></tr>`; });
      h += `</tbody></table>`;
    }
    h += `</section>`;

    if (of.filas.length) {
      h += `<section><h2>4. Alzados y perfiles laterales por fila</h2>`;
      of.filas.forEach((f) => { h += `<div class="doc-elevation"><h3>${esc(f.nom)} · ${esc(sysOf(f).nombre)}</h3><p class="doc-cap">${esc(sysOf(f).desc)}</p><p class="doc-cap">Proyección europea (primer diedro) · representación esquemática, no a escala de fabricación · cotas en mm · tolerancias por definir en proyecto técnico.</p>${svgAlzadoOf(f)}<h3>Perfil lateral · ${esc(f.nom)}</h3>${svgPerfilOf(f)}</div>`; });
      h += `<p class="doc-cap">Alzados esquemáticos orientativos. Las dimensiones y capacidades deberán verificarse en el proyecto técnico.</p></section>`;
    }

    h += `<section><h2>${esc(titles[1])}</h2>`;
    if (of.filas.length) {
      const groups = docMaterialGroups(of, mats);
      groups.forEach((g) => {
        h += `<h3>${esc(g.title)}</h3><table class="doc-table"><thead><tr><th>Ref.</th><th>Descripción estimada</th><th>Filas</th><th>UD</th><th>Cantidad</th>${includePrices ? '<th>Precio ud. (€)</th><th>Importe (€)</th>' : ''}<th>Peso total (kg)</th></tr></thead><tbody>`;
        g.items.forEach((m) => { h += `<tr><td>${esc(m.ref)}</td><td>${esc(m.desc)}</td><td>${esc(m.filas)}</td><td>${esc(m.ud)}</td><td>${fmt(m.cant)}</td>${includePrices ? `<td>${m.precioDefinido ? fmtEUR(m.precio) : 'Pendiente'}</td><td>${m.precioDefinido ? fmtEUR(m.cant * m.precio) : '—'}</td>` : ''}<td>${fmtKg(m.kg)}</td></tr>`; });
        h += `</tbody></table>`;
      });
      h += `<div class="doc-stats">
        <div class="doc-stat"><span>Longitud lineal</span><strong>${fmtM(st.linear)} m</strong></div>
        <div class="doc-stat"><span>Módulos</span><strong>${st.mods}</strong></div>
        <div class="doc-stat"><span>Peso estimado</span><strong>${fmtKg(st.peso)} kg</strong></div>
        <div class="doc-stat"><span>Capacidad estimada</span><strong>${fmt(st.cap)} kg</strong></div></div>`;
    } else h += '<p class="doc-cap">Sin materiales definidos.</p>';
    h += `</section>`;

    const q = quoteTotals(of, mats), missingPrices = mats.filter((m) => !m.precioDefinido).length;
    if (includePrices) h += `<section><h2>${esc(titles[2])}</h2>${missingPrices ? `<p class="doc-cap"><b>PRESUPUESTO PARCIAL:</b> faltan precios unitarios en ${missingPrices} línea(s). Los importes y el total que siguen no constituyen una oferta económica completa.</p>` : ''}<table class="doc-table"><tbody>
      <tr><th>Materiales${missingPrices ? ' (parcial)' : ''}</th><td>${fmtEUR(q.material)}</td></tr><tr><th>Transporte</th><td>${fmtEUR(q.transporte)}</td></tr><tr><th>Montaje</th><td>${fmtEUR(q.montaje)}</td></tr><tr><th>Otras partidas</th><td>${fmtEUR(q.otros)}</td></tr>
      <tr><th>Subtotal${missingPrices ? ' parcial' : ''}</th><td>${fmtEUR(q.bruto)}</td></tr><tr><th>Descuento (${nf1.format(q.descuentoPct)} %)</th><td>− ${fmtEUR(q.descuento)}</td></tr><tr><th>Base imponible${missingPrices ? ' parcial' : ''}</th><td>${fmtEUR(q.base)}</td></tr><tr><th>IVA (${nf1.format(q.ivaPct)} %)</th><td>${fmtEUR(q.iva)}</td></tr><tr class="quote-total"><th>${missingPrices ? 'TOTAL PARCIAL · NO OFERTA CERRADA' : 'TOTAL OFERTA'}</th><td><b>${fmtEUR(q.total)}</b></td></tr>
    </tbody></table><p class="doc-cap">Importes en euros. Precios comerciales introducidos por el usuario; no se asignan tarifas automáticas.</p></section>`;
    if (of.documento && (of.documento.datosFiscales || of.documento.condicionesVenta)) h += `<section><h2>Datos fiscales y condiciones de venta</h2>${of.documento.datosFiscales ? `<p><b>Datos fiscales:</b><br>${esc(of.documento.datosFiscales)}</p>` : ''}${of.documento.condicionesVenta ? `<p><b>Condiciones de venta:</b><br>${esc(of.documento.condicionesVenta)}</p>` : ''}</section>`;
    h += `<section><h2>${esc(titles[3])}</h2><table class="doc-table"><tbody><tr><th>Cliente</th><td>${esc(of.cliente || '')}</td></tr><tr><th>Oferta</th><td>${esc(of.codigo || '')}</td></tr><tr><th>Firma y fecha</th><td>&nbsp;</td></tr></tbody></table></section>`;
    h += `<section><h2>${esc(titles[4])}</h2>`;
    if (val) h += `<p>Documento correspondiente a un <b>proyecto técnico validado</b> el ${fdate(of.validadoEn)}. Las capacidades indicadas son orientativas y deberán confirmarse con los cálculos estructurales y la documentación del fabricante antes de la fabricación o ejecución.</p>`;
    else if (of.estado === 'VALIDADO') h += `<p class="doc-cap"><b>Validación caducada:</b> el diseño fue modificado después de su revisión técnica del ${fdate(of.validadoEn)}. El documento se emite como preliminar hasta la revalidación.</p><p>Diseño preliminar de uso comercial: las dimensiones, cantidades y materiales son estimativos y no deben utilizarse para fabricación, suministro o ejecución hasta la validación técnica del proyecto.</p>`;
    else h += `<p>Esta oferta es un <b>diseño preliminar</b> de uso comercial. Las dimensiones, cantidades y materiales son estimativos y deberán confirmarse en el proyecto técnico (estudio de cargas, normativa aplicable y validación técnica) antes de cualquier fabricación, suministro o ejecución.</p>`;
    h += `</section>`;
    h += `<footer class="doc-foot">${empFoot()} · ${esc(of.codigo || '')} · Documento generado el ${fdate(new Date().toISOString())} · ${val ? 'Proyecto validado' : 'Diseño preliminar'}</footer>`;
    return h;
  }

  function renderDoc(of) {
    $('#doc').style.setProperty('--gsa-watermark', `url('${GsaDiseno.marca}')`);
    $('#doc').innerHTML = `<img class="print-watermark" src="${GsaDiseno.marca}" alt="">` + docHtml(of);
    const chk = $('#chkIncludePrices');
    if (chk) chk.checked = !!(of.documento && of.documento.incluirPrecios);
    if ($('#selPlantilla')) $('#selPlantilla').value = of.documento?.plantilla || 'auto';
    if ($('#tplActiva')) $('#tplActiva').textContent = 'Plantilla aplicada: ' + GsaPlantillas.names[GsaPlantillas.resolve(of)];
    const holder = $('#templateReferences');
    GsaPlantillas.references(of).then(refs => {
      if (!holder || !holder.isConnected || !refs.length) return;
      holder.innerHTML = '<h3>Ilustraciones de referencia de la plantilla</h3>' +
        refs.map(i => `<p><img class="template-illustration" src="${i.url}" alt="Ilustración de referencia"></p>`).join('') +
        '<p class="doc-cap">Ilustraciones de referencia. La distribución específica figura en los planos de esta oferta.</p>';
    }).catch(() => { if (holder && holder.isConnected) holder.textContent = 'No se pudieron cargar las ilustraciones de la plantilla.'; });
  }

  /* ============================================================
     Planos de ejecución y despiece (solo proyecto VALIDADO vigente)
     Los pesos y cargas son estimaciones: requieren validación del fabricante.
     ============================================================ */
  const ejecOk = (of) => of.estado === 'VALIDADO' && !of.revalidar;
  const eje = (i) => { let s = '', n = i; do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0); return s; };

  function cargasBastidor(f) {                       /* kg estimados, sin coeficientes de seguridad ni sismo */
    const q = f.carga * f.niveles;                   /* bastidor interior: media carga de cada módulo contiguo */
    return { interior: q, extremo: q / 2, posteInt: q / 2, posteExt: q / 4 };
  }

  function svgEjesOf(f) {                            /* detalle de replanteo de la fila, ejes y cotas parciales */
    const T = f.n * f.largo, fs = Math.max(T, f.fondo * 4) * 0.02, pad = fs * 6;
    const o = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${T + pad * 2} ${f.fondo + pad * 2.4}" class="doc-planta" role="img" aria-label="Ejes de ${esc(f.nom)}">`];
    o.push(`<rect x="0" y="0" width="${T}" height="${f.fondo}" fill="${sysOf(f).color}" fill-opacity=".18" stroke="#0e2b4a" stroke-width="${fs * .15}"/>`);
    for (let i = 0; i <= f.n; i++) {
      const x = i * f.largo;
      o.push(sl(x, -fs * 2.2, x, f.fondo + fs * 1.2, '#c0392b', fs * .12, ` stroke-dasharray="${fs} ${fs * .4}"`));
      o.push(`<circle cx="${x}" cy="${-fs * 3.4}" r="${fs * 1.1}" fill="#fff" stroke="#c0392b" stroke-width="${fs * .12}"/><text x="${x}" y="${-fs * 3.4 + fs * .4}" text-anchor="middle" font-size="${fs * 1.1}" font-weight="700" fill="#c0392b" font-family="Inter, Arial, sans-serif">${eje(i)}</text>`);
      if (i < f.n) o.push(`<text x="${x + f.largo / 2}" y="${f.fondo + fs * 3.2}" text-anchor="middle" font-size="${fs}" fill="#33475f" font-family="Inter, Arial, sans-serif">${fmt(f.largo)}</text>`);
    }
    o.push(`<text x="${T / 2}" y="${f.fondo / 2 + fs * .35}" text-anchor="middle" font-size="${fs * 1.1}" font-weight="700" fill="#22374f" font-family="Inter, Arial, sans-serif">${esc(f.nom)} · fondo ${fmt(f.fondo)} mm</text></svg>`);
    return o.join('');
  }

  function ejecHtml(of) {
    const stamp = `<div class="stamp val">EJECUCIÓN · BORRADOR TÉCNICO<small>Proyecto validado el ${fdate(of.validadoEn)} · pendiente de visto bueno del fabricante</small></div>`;
    let h = `<header class="doc-head"><div>${empHead()}<h1>Planos de ejecución y despiece</h1>
      <p class="doc-sub">${esc(of.codigo || '')} · ${fdate(of.fecha)} · Cliente: <b>${esc(of.cliente || '—')}</b></p><p class="doc-sub">${esc(of.nombre || '')}</p></div>${stamp}</header>`;
    if (!ejecOk(of)) {
      const cad = of.estado === 'VALIDADO';
      return h.replace(stamp, `<div class="stamp prel">NO DISPONIBLE<small>${cad ? 'Validación caducada' : 'Oferta preliminar'}</small></div>`) +
        `<p class="aviso">${cad ? 'El diseño se modificó tras la validación. Revalida el proyecto para emitir de nuevo los planos de ejecución.' : 'Los planos de ejecución y el despiece solo se emiten con el proyecto en estado VALIDADO. Usa «Convertir en proyecto técnico» y supera las comprobaciones.'}</p>`;
    }
    if (!of.filas.length) return h + '<p class="aviso">Sin filas definidas.</p>';

    /* Lámina E-0: replanteo general */
    h += `<section><h2>E-0 · Replanteo general</h2>${svgPlantaOf(of)}
      <table class="doc-table"><thead><tr><th>Fila</th><th>Origen X (mm)</th><th>Origen Y (mm)</th><th>Dist. muro izq.</th><th>Dist. muro der.</th><th>Dist. muro sup.</th><th>Dist. muro inf.</th></tr></thead><tbody>`;
    of.filas.forEach((f) => { const b = boxOf(f); h += `<tr><td><b>${esc(f.nom)}</b></td><td>${fmt(f.x)}</td><td>${fmt(f.y)}</td><td>${fmt(b.x)}</td><td>${fmt(of.nave.L - b.x - b.w)}</td><td>${fmt(b.y)}</td><td>${fmt(of.nave.A - b.y - b.h)}</td></tr>`; });
    h += `</tbody></table><p class="doc-cap">Origen = esquina superior izquierda de la fila. Cotas en milímetros respecto a la esquina superior izquierda de la nave.</p></section>`;

    /* Láminas por fila */
    of.filas.forEach((f, k) => {
      const r = rowStats(f), cg = cargasBastidor(f), sys = r.sys;
      h += `<section class="lamina"><h2>E-${k + 1} · ${esc(f.nom)} · ${esc(sys.nombre)}</h2>
        <h3>Ejes y replanteo</h3>${svgEjesOf(f)}
        <table class="doc-table"><thead><tr><th>Eje</th><th>Cota desde eje A (mm)</th><th>X nave (mm)</th><th>Y nave (mm)</th></tr></thead><tbody>`;
      for (let i = 0; i <= f.n; i++) { const d = i * f.largo; h += `<tr><td><b>${eje(i)}</b></td><td>${fmt(d)}</td><td>${fmt(f.dir === 'H' ? f.x + d : f.x)}</td><td>${fmt(f.dir === 'H' ? f.y : f.y + d)}</td></tr>`; }
      h += `</tbody></table><h3>Alzado</h3>${svgAlzadoOf(f)}
        <table class="doc-table"><thead><tr><th>Nivel</th>${Array.from({ length: f.niveles }, (_, i) => `<th>N${i + 1}</th>`).join('')}</tr></thead><tbody><tr><td>Cota viga (mm)</td>${geoAlz(f).levels.map((l) => `<td>${fmt(l.base)}</td>`).join('')}</tr></tbody></table>
        <h3>Despiece de la fila</h3><table class="doc-table"><thead><tr><th>Pos.</th><th>Ref.</th><th>Descripción</th><th>Cant.</th><th>kg/ud</th><th>kg total</th></tr></thead><tbody>`;
      r.comps.forEach((c, i) => { h += `<tr><td>${k + 1}.${i + 1}</td><td>${esc(c.ref)}</td><td style="text-align:left">${esc(c.desc)}</td><td>${fmt(c.cant)}</td><td>${nf1.format(c.kg)}</td><td>${fmtKg(c.cant * c.kg)}</td></tr>`; });
      h += `</tbody></table><div class="doc-stats">
        <div class="doc-stat"><span>Peso fila</span><strong>${fmtKg(r.peso)} kg</strong></div>
        <div class="doc-stat"><span>Carga bastidor interior</span><strong>${fmt(cg.interior)} kg</strong></div>
        <div class="doc-stat"><span>Carga bastidor extremo</span><strong>${fmt(cg.extremo)} kg</strong></div>
        <div class="doc-stat"><span>Reacción por poste / placa</span><strong>${fmt(cg.posteExt)} – ${fmt(cg.posteInt)} kg</strong></div></div>${catDoc(f)}</section>`;
    });

    /* Despiece general */
    const mats = materiales(of);
    h += `<section class="lamina"><h2>Despiece general de fabricación</h2><table class="doc-table"><thead><tr><th>Pos.</th><th>Ref.</th><th>Descripción</th><th>Filas</th><th>Cant.</th><th>kg total</th></tr></thead><tbody>`;
    mats.forEach((m, i) => { h += `<tr><td>P-${String(i + 1).padStart(2, '0')}</td><td>${esc(m.ref)}</td><td style="text-align:left">${esc(m.desc)}</td><td>${esc(m.filas)}</td><td>${fmt(m.cant)}</td><td>${fmtKg(m.kg)}</td></tr>`; });
    h += `</tbody></table></section>
      <section><h2>Pendiente antes de fabricar / ejecutar</h2><p class="aviso">Pesos, cargas por bastidor y reacciones son estimaciones de oferta (sin coeficientes de seguridad, acciones sísmicas ni estado de la solera). Este borrador no sustituye al cálculo estructural.</p>
      <ul class="chk"><li>☐ Cálculo estructural y capacidades confirmados por el fabricante (normativa aplicable, p. ej. UNE-EN 15512)</li>
      <li>☐ Referencias de fabricante asignadas a cada posición</li><li>☐ Solera y anclajes verificados in situ</li><li>☐ Cotas de la nave comprobadas en obra</li><li>☐ Visto bueno del técnico responsable</li></ul></section>`;
    return h + `<footer class="doc-foot">${empFoot()} · ${esc(of.codigo || '')} · Ejecución · generado el ${fdate(new Date().toISOString())}</footer>`;
  }

  /* ============================================================
     Exportación a Word (.docx real, sin dependencias): ZIP sin compresión + WordprocessingML
     ============================================================ */
  const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zipStore(files) {
    const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
    files.forEach((f) => {
      const nm = enc.encode(f.name), crc = crc32(f.data), sz = f.data.length;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, sz, true); lh.setUint32(22, sz, true); lh.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(lh.buffer), nm, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, sz, true); ch.setUint32(24, sz, true); ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      cd.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + sz;
    });
    const cdLen = cd.reduce((s, a) => s + a.length, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdLen, true); end.setUint32(16, off, true);
    const all = parts.concat(cd, [new Uint8Array(end.buffer)]), out = new Uint8Array(all.reduce((s, a) => s + a.length, 0));
    let p = 0; all.forEach((a) => { out.set(a, p); p += a.length; });
    return out;
  }

  function svgToPng(svg, W) {
    return new Promise((res, rej) => {
      const vb = (/viewBox="([^"]+)"/.exec(svg) || [])[1]; if (!vb) { rej(new Error('viewBox')); return; }
      const v = vb.trim().split(/\s+/).map(Number), H = Math.round(W * v[3] / v[2]);
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0, W, H);
        c.toBlob((b) => (b ? b.arrayBuffer().then((a) => res({ data: new Uint8Array(a), w: W, h: H })) : rej(new Error('png'))), 'image/png');
      };
      im.onerror = () => rej(new Error('svg'));
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', `<svg width="${W}" height="${H}" `));
    });
  }

  function buildDocx(of, im) {
    const enc = new TextEncoder(), st = sumStats(of), mats = materiales(of), media = [];
    const run = (t, o) => `<w:r><w:rPr>${o.b ? '<w:b/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}<w:sz w:val="${o.sz || 20}"/></w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
    const para = (t, o) => { o = o || {}; return `<w:p><w:pPr>${o.keep ? '<w:keepNext/>' : ''}<w:spacing w:before="${o.before || 0}" w:after="${o.after == null ? 80 : o.after}"/>${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}</w:pPr>${String(t).split('\n').map((l, i) => (i ? '<w:r><w:br/></w:r>' : '') + run(l, o)).join('')}</w:p>`; };
    const tbl = (head, rows) => {
      const weight = (h) => {
        const x = String(h).toLowerCase();
        if (x.includes('descripción') || x.includes('descripcion')) return 30;
        if (x.includes('sistema')) return 14;
        if (x.includes('módulo l') || x.includes('modulo l')) return 15;
        if (x.includes('filas')) return 10;
        if (x.includes('ref.')) return 7;
        if (x === 'ud') return 5;
        if (x.includes('cantidad') || x.includes('módulos') || x.includes('modulos')) return 8;
        if (x.includes('niveles')) return 7;
        if (x.includes('carga')) return 10;
        if (x.includes('longitud')) return 9;
        if (x.includes('precio') || x.includes('importe')) return 10;
        if (x.includes('peso')) return 10;
        if (x.includes('campo') || x.includes('concepto')) return 24;
        if (x.includes('dato') || x.includes('valor')) return 76;
        return 12;
      };
      const weights = head.map(weight), sum = weights.reduce((a,v)=>a+v,0);
      const widths = weights.map(v=>Math.round(v/sum*9600));
      widths[widths.length-1] += 9600-widths.reduce((a,v)=>a+v,0);
      const borders = ['top','left','bottom','right','insideH','insideV'].map((x)=>`<w:${x} w:val="single" w:sz="4" w:space="0" w:color="BBBBBB"/>`).join('');
      return `<w:tbl><w:tblPr><w:tblW w:w="9600" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${borders}</w:tblBorders></w:tblPr><w:tblGrid>${widths.map((w)=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>` +
        [head].concat(rows).map((row,ri)=>`<w:tr>${ri===0?'<w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>':'<w:trPr><w:cantSplit/></w:trPr>'}${row.map((cell,i)=>`<w:tc><w:tcPr><w:tcW w:w="${widths[i]||600}" w:type="dxa"/>${ri===0?'<w:shd w:val="clear" w:color="auto" w:fill="F3E7E8"/>':''}</w:tcPr>${para(cell,{sz:16,b:ri===0,after:20})}</w:tc>`).join('')}</w:tr>`).join('')+'</w:tbl>'+para('',{after:60});
    };
    const pic = (o, maxW, maxH, jc) => {
      const n = media.push(o.data); let cx = maxW, cy = Math.round(maxW * o.h / o.w); if (cy > maxH) { cy = maxH; cx = Math.round(maxH * o.w / o.h); }
      return `<w:p><w:pPr><w:spacing w:after="80"/><w:jc w:val="${jc || 'center'}"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Imagen ${n}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="imagen${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId${n + 10}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    };
    const H = (t) => para(t, { b: true, sz: 24, color: '780E13', before: 200, after: 80, keep: true });
    const est = of.estado === 'VALIDADO'
      ? (of.revalidar ? ['VALIDACIÓN CADUCADA', `Modificado tras la revisión del ${fdate(of.validadoEn)} · pendiente de revalidar`] : ['PROYECTO VALIDADO', `Configuración revisada el ${fdate(of.validadoEn)}`])
      : ['OFERTA PRELIMINAR', 'Estimación comercial · no apta para fabricación ni ejecución'];
    const emp = store.empresa, eline = empLine(emp);
    const coverTitle = GsaPlantillas.values(of, emp, fdate).titulo;
    const side = im.lateral ? pic(im.lateral, 950000, 6600000) : para('', {});
    const left = (im.logo ? pic(im.logo, 2500000, 1200000, 'left') : '') +
      para('OFERTA', { b: true, sz: 56, color: '707070', before: 750, after: 40 }) +
      para(of.codigo || '', { sz: 32, color: '707070', after: 420 }) +
      (im.cliente ? pic(im.cliente, 2900000, 1350000, 'left') : '') +
      para('PARA', { sz: 22, color: '707070', before: 240 }) +
      para(of.cliente || 'Cliente pendiente', { b: true, sz: 38, color: '780E13', after: 280 }) +
      para(coverTitle, { b: true, sz: 40, color: '404040', after: 340 }) +
      para(fdate(of.fecha), { sz: 20, color: '606060' }) +
      para(emp.nombre || 'GSA', { sz: 18, color: 'C00000', before: 300 });
    let b = '<!--GSA:cover-->' + `<w:tbl><w:tblPr><w:tblW w:w="9600" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders></w:tblPr>
      <w:tblGrid><w:gridCol w:w="7600"/><w:gridCol w:w="2000"/></w:tblGrid>
      <w:tr><w:trPr><w:trHeight w:val="13000" w:hRule="atLeast"/><w:cantSplit/></w:trPr>
      <w:tc><w:tcPr><w:tcW w:w="7600" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${left}</w:tc>
      <w:tc><w:tcPr><w:tcW w:w="2000" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="FFFFFF"/><w:vAlign w:val="center"/></w:tcPr>${side}</w:tc></w:tr></w:tbl>` + para('', { after: 0 });
    b += '<!--GSA:technical-->' + H('Identificación de la oferta') + tbl(['Campo', 'Dato'], [
      ['Código de oferta', of.codigo || '—'], ['Fecha', fdate(of.fecha)], ['Cliente', of.cliente || '—'],
      ['Estado documental', est[0] + ' · ' + est[1]]
    ]);
    const coverData = GsaPlantillas.values(of, store.empresa, fdate);
    const customerFields = [['Contacto', coverData.contacto], ['Dirección', coverData.direccion],
      ['Código postal y localidad', coverData.localidad], ['Provincia', coverData.provincia]].filter(([, v]) => v);
    if (customerFields.length) b += tbl(['Campo', 'Dato'], customerFields);
    b += H('1. Datos de la nave') + tbl(['Dato', 'Valor'], [
      ['Largo × ancho', `${fmtM(of.nave.L)} × ${fmtM(of.nave.A)} m`], ['Superficie', `${nf1.format(st.naveArea)} m²`], ['Altura libre', `${fmtM(of.nave.H)} m`],
      ['Filas / módulos', `${of.filas.length} / ${st.mods}`], ['Ocupación', `${nf1.format(st.ocup)} % (${nf2.format(st.area)} m²)`], ['Capacidad estimada', `${fmt(st.cap)} kg`]]);
    if ((of.descripcion || '').trim()) b += H('2. Descripción de la solución') + para(of.descripcion.trim(), { sz: 20 });
    if (['entreplanta', 'vario'].includes(GsaPlantillas.resolve(of))) {
      const d = of.documento?.plantillaDatos || {};
      const fields = [['Dimensiones', d.dimensiones], ['Superficie', d.superficie], ['Altura total', d.altura],
        ['Altura libre', d.alturaLibre], ['Carga de uso', d.carga], ['Material / alcance', d.material]].filter(([, v]) => v);
      if (fields.length) b += H('Características de la instalación') + tbl(['Campo', 'Dato'], fields);
    }
    if (im.referencias?.length) {
      b += para('Ilustraciones de referencia de la plantilla', { b: true, sz: 19, keep: true });
      im.referencias.forEach(i => { b += pic(i, 4800000, 3000000); });
      b += para('Ilustraciones de referencia. La distribución específica figura en los planos de esta oferta.', { sz: 16, color: '5B6C82' });
    }
    b += H('3. Distribución propuesta (planta)');
    b += para('Colores de los esquemas · Azul: bastidores · Gris: arriostramientos · Naranja: vigas y brazos · Marrón: unidades de carga y palets.', { sz: 16, color: '5B6C82' });
    if (im.planta) b += pic(im.planta, 6000000, 5200000) + para('Planta esquemática a escala. Cotas en milímetros.', { sz: 16, color: '5B6C82' });
    b += tbl(['Fila', 'Sistema', 'Descripción del sistema', 'Módulos', 'Módulo L×F×H (mm)', 'Niveles', 'Carga kg/nivel', 'Longitud (m)'],
      of.filas.map((f) => [f.nom, sysOf(f).nombre, sysOf(f).desc, String(f.n), `${fmt(f.largo)}×${fmt(f.fondo)}×${fmt(f.alto)}`, String(f.niveles), fmt(f.carga), fmtM(f.n * f.largo)]));
    if (of.filas.length) {
      b += H('4. Alzados por fila y sistema');
      of.filas.forEach((f, i) => { b += para(`${f.nom} · ${sysOf(f).nombre}`, { b: true, sz: 20, color: '1F4E79', before: 120, keep: true }) + para(sysOf(f).desc, { sz: 17, color: '5B6C82' }) + para('Proyección europea (primer diedro) · esquema no constructivo · cotas en mm · tolerancias a definir en proyecto técnico.', { sz: 15, color: '5B6C82' }) + pic(im.alz[i], 6000000, 3600000) + para('Perfil lateral · ' + f.nom, { b: true, sz: 18, color: '1F4E79', before: 80, keep: true }) + pic(im.perfil[i], 4200000, 4200000); });
    }
    const includePrices = hasAnyPrice(of, mats);
    b += '<!--GSA:materials-->';
    docMaterialGroups(of, mats).forEach((g) => {
      b += para(g.title, { b: true, sz: 19, color: '1F4E79', before: 120, keep: true });
      b += tbl(['Ref.', 'Descripción', 'Filas', 'UD', 'Cantidad'].concat(includePrices ? ['Precio ud.', 'Importe'] : []).concat(['Peso kg']), g.items.map((m) => [m.ref, m.desc, m.filas, m.ud, fmt(m.cant)].concat(includePrices ? [m.precioDefinido ? fmtEUR(m.precio) : 'Pendiente', m.precioDefinido ? fmtEUR(m.cant * m.precio) : '—'] : []).concat([fmtKg(m.kg)])));
    });
    b +=
      para(`Peso total de materiales: ${fmtKg(mats.reduce((s, m) => s + m.kg, 0))} kg · Longitud lineal: ${fmtM(st.linear)} m`, { sz: 18, b: true });
    b += '<!--GSA:economic-->';
    const q = quoteTotals(of, mats), missingPrices = mats.filter((m) => !m.precioDefinido).length;
    if (includePrices) {
      if (missingPrices) b += para(`PRESUPUESTO PARCIAL: faltan precios unitarios en ${missingPrices} línea(s). Los importes siguientes no constituyen una oferta económica completa.`, { b: true, color: '8A5A00', sz: 18 });
      b += H('6. Resumen económico') + tbl(['Concepto', 'Importe'], [
        [missingPrices ? 'Materiales (parcial)' : 'Materiales', fmtEUR(q.material)], ['Transporte', fmtEUR(q.transporte)], ['Montaje', fmtEUR(q.montaje)], ['Otras partidas', fmtEUR(q.otros)],
        [missingPrices ? 'Subtotal parcial' : 'Subtotal', fmtEUR(q.bruto)], [`Descuento (${nf1.format(q.descuentoPct)} %)`, '− ' + fmtEUR(q.descuento)], [missingPrices ? 'Base imponible parcial' : 'Base imponible', fmtEUR(q.base)],
        [`IVA (${nf1.format(q.ivaPct)} %)`, fmtEUR(q.iva)], [missingPrices ? 'TOTAL PARCIAL · NO OFERTA CERRADA' : 'TOTAL OFERTA', fmtEUR(q.total)]
      ]);
    }
    if (!includePrices) b += para('Importe pendiente de completar.', { sz: 18 });
    b += '<!--GSA:conformity-->' + tbl(['Campo', 'Dato'], [
      ['Oferta', of.codigo || ''], ['Cliente', of.cliente || ''],
      ['Contacto', coverData.contacto], ['Dirección', [coverData.direccion, coverData.localidad, coverData.provincia].filter(Boolean).join(', ')],
      ['Importe', includePrices && !missingPrices ? fmtEUR(q.total) : 'Pendiente'],
      ['Firma y fecha del cliente', '']
    ]);
    b += '<!--GSA:conditions-->';
    if (of.documento && (of.documento.datosFiscales || of.documento.condicionesVenta)) b += H('Datos fiscales y condiciones de venta') + para([of.documento.datosFiscales, of.documento.condicionesVenta].filter(Boolean).join('\n\n'), { sz: 18 });
    b += H((includePrices ? '7' : '6') + '. Alcance y observaciones') + para(of.estado === 'VALIDADO' && !of.revalidar
      ? `Proyecto técnico validado el ${fdate(of.validadoEn)}. Las capacidades indicadas son orientativas y deberán confirmarse con los cálculos estructurales y la documentación del fabricante antes de la fabricación o ejecución.`
      : 'Diseño preliminar de uso comercial. Dimensiones, cantidades y materiales son estimativos y deberán confirmarse en el proyecto técnico antes de cualquier fabricación, suministro o ejecución.', { sz: 20 });
    const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${ns}><w:body>${b}<w:sectPr>${eline ? '<w:footerReference w:type="default" r:id="rId3"/>' : ''}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
    const ftr = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${ns}><w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="BBBBBB"/></w:pBdr><w:jc w:val="center"/></w:pPr>${run(eline, { sz: 15, color: '5B6C82' })}</w:p></w:ftr>`;
    const rels = (eline ? '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : '') + media.map((_, i) => `<Relationship Id="rId${i + 11}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image${i + 1}.png"/>`).join('');
    const files = [
      { name: '[Content_Types].xml', data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' + (eline ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '') + '</Types>') },
      { name: '_rels/.rels', data: enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>') },
      { name: 'word/document.xml', data: enc.encode(doc) },
      { name: 'word/_rels/document.xml.rels', data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`) }
    ].concat(eline ? [{ name: 'word/footer1.xml', data: enc.encode(ftr) }] : [], media.map((d, i) => ({ name: `word/media/image${i + 1}.png`, data: d })));
    return zipStore(files);
  }
  window.__gsa = { buildDocx, svgPlantaOf, svgAlzadoOf, svgPerfilOf, getOf: () => getOf(), setSel: (i) => { setSel(getOf().filas[i].id); alzRowId = selId; render(); } };   /* enganche para pruebas */

  function renderEjec(of) { $('#docEj').innerHTML = ejecHtml(of); }

  /* ============================================================
     Render global
     ============================================================ */
  function render() {
    const of = getOf(); if (!of) return;
    if (selId && !of.filas.some((f) => f.id === selId)) selId = null;
    renderHeader(of); renderList(); renderEstadoUI(of); renderToolbarInfo(of); renderProps(of); updateUndoBtn();
    if (tabActiva === 'planta') { drawPlanta(); }
    else if (tabActiva === 'alzado') { renderAlzSelect(of); drawAlzado(); }
    else if (tabActiva === 'perfil') { renderPerfil(of); }
    else if (tabActiva === 'materiales') { renderMateriales(of); }
    else if (tabActiva === 'oferta') { renderDoc(of); }
    else if (tabActiva === 'ejecucion') { renderEjec(of); }
  }

  function setTab(tab) {
    if (tab === 'ejecucion' && !MODO_PROYECTO) tab = 'planta';
    tabActiva = tab;
    $$('.tab').forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false'));
    ['planta', 'alzado', 'perfil', 'materiales', 'oferta', 'ejecucion'].forEach((t) => $('#tab-' + t).classList.toggle('hidden', t !== tab));
    render();
  }

  /* ============================================================
     Modal
     ============================================================ */
  let modalResolve = null;
  function confirmModal(opt) {
    return new Promise((resolve) => {
      modalResolve = resolve;
      $('#modalTitle').textContent = opt.title || '';
      $('#modalBody').innerHTML = opt.bodyHtml || '';
      const ok = $('#modalOk'), cancel = $('#modalCancel');
      ok.textContent = opt.okText || 'Confirmar';
      ok.className = 'btn ' + (opt.danger ? 'danger' : 'primary');
      ok.disabled = !!opt.okDisabled;
      cancel.textContent = opt.cancelText || 'Cancelar';
      cancel.style.display = opt.hideCancel ? 'none' : '';
      $('#modal').classList.remove('hidden');
      ok.focus();
    });
  }
  function closeModal(v) {
    $('#modal').classList.add('hidden');
    const r = modalResolve; modalResolve = null;
    if (r) r(v);
  }
  $('#modalOk').addEventListener('click', () => closeModal(true));
  $('#modalCancel').addEventListener('click', () => closeModal(false));
  $('#modal').addEventListener('click', (e) => { if (e.target === $('#modal')) closeModal(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#modal').classList.contains('hidden')) closeModal(false); });

  /* ============================================================
     Eventos: cabecera, pestañas, ofertas
     ============================================================ */
  let codigoAnterior = '';
  $('#ofCodigo').addEventListener('focus', () => { codigoAnterior = getOf()?.codigo || ''; });
  $('#ofCodigo').addEventListener('input', (e) => {
    const of = getOf(); if (!of) return;
    of.codigo = e.target.value; save(); renderList();
  });
  $('#ofCodigo').addEventListener('blur', (e) => {
    const of = getOf(); if (!of) return;
    of.codigo = e.target.value.trim() || codigoAnterior || of.codigo || 'Oferta';
    e.target.value = of.codigo; save(); renderList();
    if (tabActiva === 'oferta') renderDoc(of);
  });
  $('#ofNombre').addEventListener('input', (e) => { const of = getOf(); of.nombre = e.target.value; save(); renderList(); });
  $('#ofCliente').addEventListener('input', (e) => { const of = getOf(); of.cliente = e.target.value; save(); renderList(); });
  $$('[data-nave]').forEach((el) => el.addEventListener('change', () => {
    const of = getOf(), k = el.dataset.nave;
    const min = k === 'H' ? 2000 : 3000;
    const v = Math.round(Number(el.value) || 0);
    if (v < min) { el.value = of.nave[k]; return; }
    pushSnap(); of.nave[k] = v; touch(of); render();
  }));
  $$('[data-of="descripcion"]').forEach((el) => el.addEventListener('input', () => {
    const of = getOf(); of.descripcion = el.value; save();
  }));

  if (!MODO_PROYECTO) $('[data-tab="ejecucion"]').classList.add('hidden');
  $$('.tab').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));

  $('#btnNueva').addEventListener('click', () => {
    const o = newOffer(); store.ofertas.push(o); store.actualId = o.id;
    selId = null; alzRowId = null; undoStack = []; needFit = true; save(); render();
  });
  $('#btnDupOf').addEventListener('click', () => {
    const of = getOf(); if (!of) return;
    store.seq = (store.seq || 0) + 1;
    const year = new Date().getFullYear(), code = 'OF-' + year + '-' + String(store.seq).padStart(3, '0');
    const copy = JSON.parse(JSON.stringify(of));
    copy.id = uid(); copy.codigo = code; copy.nombre = (of.nombre || 'Oferta') + ' (copia)';
    copy.fecha = new Date().toISOString().slice(0, 10);
    copy.filas.forEach((f) => { f.id = uid(); });
    copy.estado = 'PRELIMINAR'; copy.revalidar = false; copy.validadoEn = null; copy.validaciones = [];
    store.ofertas.push(copy); store.actualId = copy.id; selId = copy.filas[0] ? copy.filas[0].id : null; alzRowId = selId; undoStack = []; needFit = true; save(); render();
  });
  $('#btnDelOf').addEventListener('click', async () => {
    if (store.ofertas.length <= 1) { await confirmModal({ title: 'No se puede eliminar', bodyHtml: '<p>Debe existir al menos una oferta.</p>', okText: 'Entendido', hideCancel: true }); return; }
    const of = getOf();
    const ok = await confirmModal({ title: 'Eliminar oferta', bodyHtml: `<p>¿Eliminar <b>${esc(of.nombre || of.codigo)}</b>? Esta acción no se puede deshacer.</p>`, okText: 'Eliminar', danger: true });
    if (!ok) return;
    store.ofertas = store.ofertas.filter((o) => o.id !== of.id);
    store.actualId = store.ofertas[0].id; selId = store.ofertas[0].filas[0] ? store.ofertas[0].filas[0].id : null; alzRowId = selId; undoStack = []; needFit = true; save(); render();
  });
  $('#listaOfertas').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-of-id]'); if (!btn) return;
    store.actualId = btn.dataset.ofId; const active = getOf(); selId = active.filas[0] ? active.filas[0].id : null; alzRowId = selId; undoStack = []; needFit = true; save(); render();
  });

  /* ---- Botón de estado ---- */
  $('#btnEstado').addEventListener('click', async () => {
    const of = getOf();
    if (of.estado === 'VALIDADO' && !of.revalidar) {
      const ok = await confirmModal({
        title: 'Volver a diseño preliminar',
        bodyHtml: `<p>Esta oferta es un <b>proyecto técnico VALIDADO</b> el ${fdate(of.validadoEn)}.</p><p>Si vuelves a PRELIMINAR, la documentación se emitirá de nuevo como oferta comercial estimativa y deberá revalidarse antes de usarse como plano de ejecución.</p>`,
        okText: 'Volver a preliminar', danger: true
      });
      if (!ok) return;
      of.estado = 'PRELIMINAR'; of.revalidar = false; save(); render(); return;
    }
    const auto = MODO_PROYECTO ? autoPerfiles(of) : []; if (auto.length) save();
    const checks = validar(of);
    if (auto.length) checks.push({ ok: true, msg: `Perfiles de Record asignados automáticamente en ${auto.join(', ')} (el más ligero que cubre la carga; revisables en el panel de la fila)` });
    const allOk = checks.every((c) => c.ok);
    const html = `<p>Comprobación técnica antes de ${of.revalidar ? 'revalidar' : 'convertir en proyecto técnico'}:</p>
      <ul class="checks">${checks.map((c) => `<li class="${c.ok ? 'ok' : 'bad'}">${c.ok ? '✓' : '✗'} ${esc(c.msg)}</li>`).join('')}</ul>
      ${allOk ? '<p>Al validar, la oferta pasará a estado <b>VALIDADO</b> y la documentación se emitirá como proyecto técnico validado.</p>' : '<p class="msg">Corrige los puntos indicados antes de validar el proyecto.</p>'}`;
    const ok = await confirmModal({ title: of.revalidar ? 'Revalidar proyecto técnico' : 'Convertir en proyecto técnico', bodyHtml: html, okText: 'Validar proyecto', okDisabled: !allOk });
    if (!ok) return;
    of.estado = 'VALIDADO'; of.revalidar = false; of.validadoEn = new Date().toISOString();
    of.validaciones = (of.validaciones || []).concat([{ fecha: of.validadoEn }]).slice(-20);
    save(); render();
  });

  /* ---- Planta: barra de herramientas ---- */
  $('#btnAddRow').addEventListener('click', addRow);
  $('#btnZoomIn').addEventListener('click', () => { zoomCenter(1.25); });
  $('#btnZoomOut').addEventListener('click', () => { zoomCenter(1 / 1.25); });
  $('#btnFit').addEventListener('click', () => { needFit = true; drawPlanta(); });
  $('#btnUndo').addEventListener('click', undo);
  function zoomCenter(f) {
    const { w, h } = sizeCanvas(cvP); const cx = w / 2, cy = h / 2, wp = s2w(cx, cy);
    view.k = clamp(view.k * f, 0.0002, 2); view.x = cx - wp.x * view.k; view.y = cy - wp.y * view.k; drawPlanta();
  }

  /* ---- Propiedades de la fila ---- */
  $$('[data-fila]').forEach((el) => {
    const key = el.dataset.fila;
    const evt = (el.tagName === 'SELECT' || el.type === 'number') ? 'change' : 'input';
    el.addEventListener(evt, () => {
      const of = getOf(), row = selRow(); if (!row) return;
      if (key === 'nom') {
        const v = el.value.trim().slice(0, 24) || row.nom;
        if (v !== row.nom) { pushSnap(); row.nom = v; touch(of); render(); }
        return;
      }
      if (key === 'puntal' || key === 'larguero' || key === 'hu' || key === 'ucw') {
        pushSnap(); const v = Math.round(Number(el.value));
        if (el.value === '' || !isFinite(v) || v <= 0) delete row[key]; else row[key] = clamp(v, Number(el.min) || 1, Number(el.max) || 99999);
        touch(of); render(); return;
      }
      if (key === 'pb' || key === 'pl') { pushSnap(); row[key] = el.value; touch(of); render(); return; }
      if (key === 'tipo') {
        const sys = SISTEMAS[el.value]; if (!sys || el.value === row.tipo) return;
        pushSnap();
        row.tipo = el.value;
        const d = sys.def;
        /* adapta las medidas del módulo al sistema elegido manteniendo n y posición */
        row.largo = d.largo; row.fondo = d.fondo; row.alto = clamp(d.alto, sys.lim.alto[0], Math.min(sys.lim.alto[1], Math.max(sys.lim.alto[0], of.nave.H - 300)));
        row.niveles = clamp(d.niveles, 1, sys.lim.nivelesMax); row.carga = d.carga;
        row.dir = row.dir || 'H';
        if (el.value === 'compacto') row.dir = 'V';
        keepInside(of, row); touch(of); render();
        return;
      }
      if (key === 'dir') { if (el.value !== row.dir) { pushSnap(); const b = boxOf(row), cx = b.x + b.w / 2, cy = b.y + b.h / 2; row.dir = el.value; const nb = boxOf(row); row.x = Math.round((cx - nb.w / 2) / 100) * 100; row.y = Math.round((cy - nb.h / 2) / 100) * 100; keepInside(of, row); touch(of); render(); } return; }
      /* numéricos */
      const min = Number(el.min), max = Number(el.max);
      let v = Math.round(Number(el.value)); if (!isFinite(v)) v = row[key];
      v = clamp(v, isFinite(min) ? min : -Infinity, isFinite(max) ? max : Infinity);
      if (v === row[key]) { el.value = v; return; }
      pushSnap(); row[key] = v; keepInside(of, row); touch(of); render();
    });
  });
  $('#selFormatoPalet').addEventListener('change', (e) => {
    const row = selRow(), of = getOf();
    if (!row || !['selectivo','compacto'].includes(row.tipo)) return;
    if (e.target.value === 'otro') { $('[data-fila="ucw"]').focus(); return; }
    const width = Number(e.target.value);
    if (width === (row.ucw || 1200)) return;
    pushSnap(); row.ucw = width; touch(of); render();
  });
  $('#btnGirar').addEventListener('click', rotateRow);
  $('#btnDup').addEventListener('click', duplicateRow);
  $('#btnDel').addEventListener('click', deleteRow);
  $('#btnDeselect').addEventListener('click', () => { setSel(null); renderProps(getOf()); drawPlanta(); });

  /* ---- Alzado ---- */
  $('#selAlzado').addEventListener('change', (e) => { alzRowId = e.target.value; selId = alzRowId; render(); });
  $('#selPerfil').addEventListener('change', (e) => { alzRowId = e.target.value; selId = alzRowId; render(); });

  /* ---- Oferta ---- */
  $('#matWrap').addEventListener('change', (e) => {
    const t = e.target, of = getOf(); if (!of || !t.dataset.mk || !t.dataset.f) return;
    of.mat = of.mat || {}; of.mat.ajustes = of.mat.ajustes || {}; of.mat.extras = of.mat.extras || [];
    of.mat.precios = of.mat.precios || {}; of.mat.proveedores = of.mat.proveedores || {};
    pushSnap();
    const k = t.dataset.mk, f = t.dataset.f, num = Math.max(0, Number(t.value) || 0);
    if (k[0] === 'x') { const x = of.mat.extras.find((z, i) => (z.id || ('x' + i)) === k); if (x) { x[f] = f === 'desc' || f === 'proveedor' ? t.value : num; if (f === 'precio') x.precioIntroducido = true; } }
    else if (f === 'precio') { of.mat.precios[k] = num; }
    else if (f === 'proveedor') { of.mat.proveedores[k] = t.value.trim(); }
    else { const a = of.mat.ajustes[k] = of.mat.ajustes[k] || {}; if (f === 'desc') { if (t.value.trim()) a.desc = t.value.trim(); else delete a.desc; } else a.cant = Math.round(num); }
    if (f === 'precio' || f === 'proveedor') save(); else touch(of);
    const wasFocused = t === document.activeElement;
    const active = document.activeElement;
    const activeField = active && active.closest ? active.closest('#matWrap [data-mk][data-f]') : null;
    const restore = activeField ? { key: activeField.dataset.mk, field: activeField.dataset.f,
      selection: activeField.type === 'text' ? [activeField.selectionStart, activeField.selectionEnd] : null } :
      (wasFocused ? { key: k, field: f, selection: (t.type === 'text' ? [t.selectionStart, t.selectionEnd] : null) } : null);
    render();
    if (restore) {
      const next = $(`#matWrap [data-mk="${CSS.escape(restore.key)}"][data-f="${restore.field}"]`);
      if (next) { next.focus(); if (restore.selection && next.setSelectionRange) next.setSelectionRange(restore.selection[0], restore.selection[1]); }
    }
  });
  $('#matWrap').addEventListener('change', (e) => {
    const t = e.target, of = getOf(); if (!of || !t.dataset.econ) return;
    of.economia = Object.assign({ transporte: 0, montaje: 0, otros: 0, descuento: 0, iva: 21 }, of.economia || {});
    const k = t.dataset.econ, v = Number(t.value), max = k === 'descuento' || k === 'iva' ? 100 : 100000000;
    if (!isFinite(v) || v < 0 || v > max) { render(); return; }
    pushSnap();
    of.economia[k] = v; of.economia._entered = Object.assign({}, of.economia._entered || {}, { [k]: true }); save(); render();
  });
  $('#matWrap').addEventListener('click', (e) => {
    const bt = e.target.closest('[data-mact]'), of = getOf(); if (!bt || !of) return;
    of.mat = of.mat || {}; of.mat.ajustes = of.mat.ajustes || {}; of.mat.extras = of.mat.extras || [];
    pushSnap();
    if (bt.dataset.mact === 'add') of.mat.extras.push({ id: 'x' + uid(), ref: 'EXT', desc: 'Nueva línea', ud: 'ud', cant: 1, kgu: 0, precio: 0, proveedor: '' });
    else if (bt.dataset.mact === 'del') { const i = of.mat.extras.findIndex((z, n) => (z.id || ('x' + n)) === bt.dataset.mk); if (i >= 0) of.mat.extras.splice(i, 1); }
    else if (bt.dataset.mact === 'reset') of.mat.ajustes = {};
    touch(of); render();
  });
  function offerJson(of) {
    return { format: 'gsa-oferta', schemaVersion: 1, exportedAt: new Date().toISOString(), offer: JSON.parse(JSON.stringify(of)) };
  }
  function downloadJson(of) {
    const data = JSON.stringify(offerJson(of), null, 2);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = (of.codigo || 'oferta-gsa') + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 3000);
  }
  async function saveOfferFile() {
    const of = getOf(); if (!of) return;
    const data = JSON.stringify(offerJson(of), null, 2), name = (of.codigo || 'oferta-gsa') + '.json';
    if (window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: 'Oferta GSA (JSON)', accept: { 'application/json': ['.json'] } }] });
        const writable = await handle.createWritable(); await writable.write(new Blob([data], { type: 'application/json' })); await writable.close();
        return;
      } catch (err) { if (err && err.name === 'AbortError') return; }
    }
    downloadJson(of);
  }
  async function importOfferFile(file) {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming = parsed && parsed.format === 'gsa-oferta' ? parsed.offer : parsed;
      if (!incoming || typeof incoming !== 'object' || !Array.isArray(incoming.filas) || !incoming.nave || !incoming.id) throw new Error('El archivo no contiene una oferta GSA válida.');
      const copy = JSON.parse(JSON.stringify(incoming));
      copy.filas.forEach((f) => { if (!f.id) f.id = uid(); });
      copy.documento = Object.assign({ incluirPrecios: false, datosFiscales: '', condicionesVenta: '' }, copy.documento || {});
      copy.economia = Object.assign({ transporte: 0, montaje: 0, otros: 0, descuento: 0, iva: 21 }, copy.economia || {});
      copy.mat = Object.assign({ ajustes: {}, precios: {}, extras: [], proveedores: {}, lineas: [] }, copy.mat || {});
      copy.mat.ajustes = copy.mat.ajustes || {}; copy.mat.precios = copy.mat.precios || {};
      copy.mat.extras = Array.isArray(copy.mat.extras) ? copy.mat.extras : [];
      copy.mat.proveedores = copy.mat.proveedores || {}; copy.mat.lineas = Array.isArray(copy.mat.lineas) ? copy.mat.lineas : [];
      copy.estado = copy.estado === 'VALIDADO' ? 'VALIDADO' : 'PRELIMINAR';
      const existing = store.ofertas.some((o) => o.id === copy.id);
      if (existing) {
        /* Importación no destructiva: nunca reemplaza una oferta local con el mismo identificador. */
        copy.id = uid();
        copy.codigo = (copy.codigo || 'OF') + '-IMP-' + Date.now().toString().slice(-4);
        copy.nombre = (copy.nombre || 'Oferta') + ' (copia importada)';
      }
      store.ofertas.push(copy);
      store.actualId = copy.id; selId = null; alzRowId = null; undoStack = []; needFit = true;
      save(); render();
      await confirmModal({ title: 'Oferta cargada', bodyHtml: `<p>Se ha importado <b>${esc(copy.codigo || copy.nombre || 'la oferta')}</b> como una oferta independiente. Ninguna oferta local ha sido sobrescrita.</p>`, okText: 'Continuar', hideCancel: true });
    } catch (err) {
      await confirmModal({ title: 'No se pudo cargar la oferta', bodyHtml: `<p>${esc(err.message || 'El archivo JSON no es válido.')}</p>`, okText: 'Entendido', hideCancel: true });
    }
  }
  $('#btnSaveJson').addEventListener('click', saveOfferFile);
  $('#btnLoadJson').addEventListener('click', () => $('#fileLoadJson').click());
  $('#fileLoadJson').addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; importOfferFile(f); e.target.value = ''; });
  $('#chkIncludePrices').addEventListener('change', (e) => {
    const of = getOf(); if (!of) return;
    of.documento = Object.assign({ incluirPrecios: false, datosFiscales: '', condicionesVenta: '' }, of.documento || {});
    of.documento.incluirPrecios = !!e.target.checked; save(); renderDoc(of);
  });
  $('#btnDocDatos').addEventListener('click', async () => {
    const of = getOf(); if (!of) return;
    of.documento = Object.assign({ incluirPrecios: false, datosFiscales: '', condicionesVenta: '' }, of.documento || {});
    const pending = confirmModal({ title: 'Datos fiscales y condiciones de venta', okText: 'Guardar', bodyHtml:
      `<label class="field"><span>Datos fiscales / identificación de facturación</span><textarea id="docFiscal" rows="4">${esc(of.documento.datosFiscales)}</textarea></label>
       <label class="field"><span>Condiciones de venta, pago, plazo y validez</span><textarea id="docCondiciones" rows="6">${esc(of.documento.condicionesVenta)}</textarea></label>
       <p class="hint">Estos textos se incorporan al documento PDF/Word. Completa únicamente condiciones aprobadas por GSA.</p>` });
    if (!(await pending)) return;
    of.documento.datosFiscales = $('#docFiscal').value.trim();
    of.documento.condicionesVenta = $('#docCondiciones').value.trim();
    save(); renderDoc(of);
  });
  $('#btnLogoCliente').addEventListener('click', async () => {
    const of = getOf(); if (!of) return;
    let logo = of.documento?.logoCliente || '';
    const pending = confirmModal({ title: 'Logotipo del cliente', okText: 'Guardar', bodyHtml:
      `<p class="hint">Se mostrará en la primera página de esta oferta. El archivo se guarda en este navegador y en la copia JSON.</p>
       <label class="field"><span>Imagen del logotipo</span><input id="clienteLogoFile" type="file" accept="image/png,image/jpeg,image/webp"></label>
       <img id="clienteLogoPrev" class="${logo ? '' : 'hidden'}" style="max-width:220px;max-height:120px;object-fit:contain" ${logo ? `src="${esc(logo)}"` : ''} alt="Vista previa">
       <button id="clienteLogoDel" type="button" class="btn small">Quitar logotipo</button>
       <p id="clienteLogoError" class="hint"></p>` });
    $('#clienteLogoFile').addEventListener('change', async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try { logo = await logoFromFile(file); const img = $('#clienteLogoPrev'); img.src = logo; img.classList.remove('hidden'); $('#clienteLogoError').textContent = ''; }
      catch (_) { $('#clienteLogoError').textContent = 'No se pudo leer la imagen.'; }
    });
    $('#clienteLogoDel').addEventListener('click', () => { logo = ''; $('#clienteLogoPrev').classList.add('hidden'); $('#clienteLogoFile').value = ''; });
    if (!(await pending)) return;
    of.documento = of.documento || {}; of.documento.logoCliente = logo; save(); renderDoc(of);
  });
  $('#btnEmpresa').addEventListener('click', async () => {
    const e = store.empresa; let logo = logoActual();
    const fld = (id, lb, v) => `<label class="field"><span>${lb}</span><input id="${id}" type="text" autocomplete="off" value="${esc(v)}"></label>`;
    const p = confirmModal({ title: 'Logo y datos de empresa', okText: 'Guardar', bodyHtml:
      fld('empNombre', 'Nombre de la empresa', e.nombre) + fld('empDir', 'Dirección', e.direccion) +
      `<div class="grid2">${fld('empTel', 'Teléfono', e.telefono)}${fld('empMail', 'Email', e.email)}</div>${fld('empWeb', 'Web', e.web)}` +
      `<div class="emp-logo"><img id="empPrev" alt="" ${logo ? `src="${esc(logo)}"` : 'class="hidden"'}><input id="empFile" type="file" accept="image/*"><button id="empDel" class="btn small ghost" type="button">Quitar logo</button></div>` +
      '<p class="hint">Se aplican a todas las ofertas: documento, PDF y Word. El logo se guarda reducido en este navegador.</p>' });
    const prev = $('#empPrev');
    $('#empFile').addEventListener('change', async (ev) => {
      const f = ev.target.files[0]; if (!f) return;
      try { logo = await logoFromFile(f); prev.src = logo; prev.classList.remove('hidden'); } catch (err) { ev.target.value = ''; }
    });
    $('#empDel').addEventListener('click', () => { logo = ''; prev.classList.add('hidden'); $('#empFile').value = ''; });
    if (!(await p)) return;
    store.empresa = { nombre: $('#empNombre').value.trim(), direccion: $('#empDir').value.trim(), telefono: $('#empTel').value.trim(), email: $('#empMail').value.trim(), web: $('#empWeb').value.trim(), logo: logo === LOGO_GSA ? '' : logo, sinLogo: !logo };
    save(); render();
  });
  $('#selPlantilla').addEventListener('change', (e) => {
    const of = getOf(); if (!of) return;
    of.documento = of.documento || {}; of.documento.plantilla = e.target.value; save(); renderDoc(of);
  });
  $('#btnPlantillaDatos').addEventListener('click', async () => {
    const of = getOf(); if (!of) return;
    const d = of.documento?.plantillaDatos || {};
    const fields = [['contacto', 'Persona de contacto'], ['direccion', 'Dirección del cliente'],
      ['localidad', 'Código postal y localidad'], ['provincia', 'Provincia'], ['responsable', 'Firmante de GSA'],
      ['titulo', 'Título de la oferta (opcional)'], ['dimensiones', 'Dimensiones de instalación'],
      ['superficie', 'Superficie de instalación'], ['altura', 'Altura total'], ['alturaLibre', 'Altura libre'],
      ['carga', 'Carga de uso'], ['material', 'Material o alcance']];
    const body = '<p class="hint">Los datos se guardan con esta oferta. Las características adicionales se incluyen en las plantillas de entreplanta y material vario.</p><div class="grid2">' +
      fields.map(([k, label]) => `<label class="field"><span>${esc(label)}</span><input id="tpl-${k}" type="text" value="${esc(d[k] || '')}"></label>`).join('') + '</div>';
    if (!(await confirmModal({ title: 'Datos de plantilla', okText: 'Guardar', bodyHtml: body }))) return;
    of.documento = of.documento || {};
    of.documento.plantillaDatos = Object.fromEntries(fields.map(([k]) => [k, $('#tpl-' + k).value.trim()]));
    save(); renderDoc(of);
  });
  $('#btnWord').addEventListener('click', async () => {
    const of = getOf(), btn = $('#btnWord'); if (!of) return;
    const old = btn.textContent; btn.disabled = true; btn.textContent = 'Generando Word…';
    try {
      const im = { logo: logoPng(store.empresa.logo || (store.empresa.sinLogo ? '' : GsaDiseno.logo)),
        cliente: logoPng(of.documento?.logoCliente || ''), lateral: logoPng(GsaDiseno.lateral), planta: of.filas.length ? await svgToPng(svgPlantaOf(of), 1800) : null, alz: [], perfil: [],
        referencias: await GsaPlantillas.references(of) };
      for (const f of of.filas) { im.alz.push(await svgToPng(svgAlzadoOf(f), 1400)); im.perfil.push(await svgToPng(svgPerfilOf(f), 1200)); }
      const word = await GsaPlantillas.apply(buildDocx(of, im), of, store.empresa, fdate, zipStore, !!im.logo);
      const url = URL.createObjectURL(new Blob([word], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
      const a = document.createElement('a'); a.href = url; a.download = (of.codigo || 'oferta') + '.docx'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch (err) {
      await confirmModal({ title: 'No se pudo generar el Word', bodyHtml: '<p>El navegador no pudo preparar los dibujos. Prueba con «Imprimir / Guardar PDF» o con otro navegador.</p>', okText: 'Entendido', hideCancel: true });
    } finally { btn.disabled = false; btn.textContent = old; }
  });
  const printAs = (mode) => { document.body.dataset.print = mode; window.print(); setTimeout(() => { delete document.body.dataset.print; }, 500); };
  $('#btnPrint').addEventListener('click', async () => {
    const of = getOf(); if (!of) return;
    try {
      await GsaPlantillas.references(of);
      renderDoc(of);
      await Promise.resolve();
      await Promise.allSettled(Array.from(document.querySelectorAll('#doc img')).map(i => i.decode()));
      printAs('of');
    } catch (err) {
      await confirmModal({ title: 'No se pudo cargar la plantilla', bodyHtml: '<p>Comprueba la conexión y vuelve a intentarlo.</p>', okText: 'Entendido', hideCancel: true });
    }
  });
  $('#btnPrintEj').addEventListener('click', () => { renderEjec(getOf()); printAs('ej'); });
  window.addEventListener('beforeprint', () => { const of = getOf(); if (of && !document.body.dataset.print) renderDoc(of); });

  /* ---- Redimensionado ---- */
  let rzT = null;
  window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (tabActiva === 'planta') drawPlanta(); else if (tabActiva === 'alzado') drawAlzado(); else if (tabActiva === 'perfil') renderPerfil(getOf()); }, 120); });

  /* ---- Atajos de teclado globales ---- */
  document.addEventListener('keydown', (e) => {
    const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo(); }
  });

  /* ---- Selectores de sistema (nueva fila y fila seleccionada) ---- */
  function fillTipoSelects() {
    const opts = Object.keys(SISTEMAS).map((k) => `<option value="${k}">${esc(SISTEMAS[k].nombre)}</option>`).join('');
    const sel = $('#selNuevoTipo'); if (sel && !sel.options.length) sel.innerHTML = opts;
    const selF = $('#selSistema'); if (selF && !selF.options.length) selF.innerHTML = opts;
  }
  function renderTipoSelect() {
    fillTipoSelects();
    const sel = $('#selNuevoTipo'); if (sel) sel.value = tipoNuevo;
  }
  const selNT = $('#selNuevoTipo');
  if (selNT) selNT.addEventListener('change', (e) => { tipoNuevo = e.target.value; });

  /* ============================================================
     Datos de ejemplo y rutas directas (#demo, #alzado …)
     ============================================================ */
  function seedDemo() {
    const o = newOffer();
    o.filas = [];
    o.nombre = 'Oferta de ejemplo · nave 40 × 24 m';
    o.cliente = 'Cliente de demostración';
    o.descripcion = 'Suministro e instalación de estantería metálica según la distribución propuesta.\n' +
      '• 3 líneas de pallet selectivo convencional (5 módulos cada una, 4 niveles).\n' +
      '• 1 línea de pallet compacto tipo drive-in (3 módulos) para referencias de gran rotación.\n' +
      '• 1 línea de estantería ligera de picking (6 módulos).\n' +
      '• Incluye suministro, transporte y montaje.\n' +
      '• Plazo estimado de entrega: 4-5 semanas desde la aceptación de la oferta.\n' +
      '• Validez de la oferta: 30 días.\n\n' +
      'Notas: cantidades y materiales son estimativos hasta la revisión técnica del proyecto.';
    const add = (tipo, nom, x, y, n, extra) => {
      const sys = SISTEMAS[tipo], d = sys.def;
      const f = { id: uid(), nom, tipo, dir: tipo === 'compacto' ? 'V' : 'H', x, y, n, largo: d.largo, fondo: d.fondo, alto: d.alto, niveles: d.niveles, carga: d.carga };
      Object.assign(f, extra || {});
      o.filas.push(f);
    };
    add('selectivo', 'F1', 2000, 1500, 5);
    add('selectivo', 'F2', 2000, 7600, 5);
    add('selectivo', 'F3', 2000, 13700, 5);
    add('compacto', 'F4', 32000, 2000, 3);
    add('ligera', 'F5', 19000, 16000, 6);
    store.ofertas.push(o);
    store.actualId = o.id;
    return o;
  }

  function applyHash() {
    const parts = String(location.hash || '').replace(/^#/, '').toLowerCase().split(/[|,]/).filter(Boolean);
    if (!parts.length) return;
    if (parts.indexOf('demo') >= 0) {
      const cur = getOf();
      if (!cur || !cur.filas.length) seedDemo();
    }
    parts.forEach((p) => {
      if (['planta', 'alzado', 'perfil', 'materiales', 'oferta', 'ejecucion'].indexOf(p) >= 0) tabActiva = p;
      if (p === 'validado') {
        /* coloca la oferta mostrada en estado VALIDADO para mostrar la documentación definitiva */
        const of = getOf();
        if (of && of.filas.length) { of.estado = 'VALIDADO'; of.revalidar = false; of.validadoEn = new Date().toISOString(); }
      }
    });
    save();
  }

  /* ============================================================
     Arranque
     ============================================================ */
  const optsCat = (cols) => '<option value="">— sin seleccionar —</option>' + cols.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  $('[data-fila="pb"]').innerHTML = optsCat(CAT.bastidor.cols); $('[data-fila="pl"]').innerHTML = optsCat(CAT.larguero.cols);
  load();
  renderTipoSelect();
  applyHash();
  setTab(tabActiva);
  window.addEventListener('hashchange', () => { applyHash(); selId = null; alzRowId = null; needFit = true; setTab(tabActiva); });
})();
