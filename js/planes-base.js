/* =========================================================
   PLANES — Esencial / Pro / Max
   Base compartida por el catálogo y el panel.
   Con CONFIG.DEMO_PLANES = true se puede cambiar de plan desde la
   barra "Demo de planes" (o con ?plan=pro / ?plan=max en la dirección).
   En el sitio real: DEMO_PLANES = false y PLAN = "esencial" | "pro" | "max".
   Los datos de Pro y Max de esta demo se guardan solo en este navegador.
   ========================================================= */
(() => {
  const C = window.CONFIG || {};
  const ORDEN = ["esencial", "pro", "max"];
  const NOMBRES = { esencial: "Esencial", pro: "Pro", max: "Max" };
  const K = { plan: "ey_demo_plan", ev: "ey_demo_eventos_v1", rev: "ey_demo_rev_v1", ses: "ey_demo_rev_sesion", mp: "ey_demo_mp_v1", undo: "ey_demo_precios_undo" };
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  const demo = C.DEMO_PLANES !== undefined ? !!C.DEMO_PLANES : !C.SUPABASE_URL;
  let plan = ORDEN.includes(C.PLAN) ? C.PLAN : "esencial";
  if (demo) {
    const q = new URLSearchParams(location.search).get("plan");
    if (q && ORDEN.includes(q)) guardar(K.plan, q);
    const g = leer(K.plan, "esencial");
    plan = ORDEN.includes(g) ? g : "esencial";
  }
  const tiene = (minimo) => ORDEN.indexOf(plan) >= ORDEN.indexOf(minimo);

  /* ---------- fechas ---------- */
  const dia = (d) => { const x = new Date(d); x.setHours(12, 0, 0, 0); return x.toISOString().slice(0, 10); };
  const hoy = () => dia(new Date());
  const haceDias = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dia(d); };
  const fechaCorta = (iso) => { const [a, m, d] = iso.split("-"); return `${d}/${m}/${a}`; };

  /* ---------- números "al azar" pero siempre iguales (para la demo) ---------- */
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0); };

  /* ---------- eventos del catálogo (estadísticas del Plan Pro) ---------- */
  const evVacio = () => ({ visitas: {}, vistas: {}, agregados: {}, pedidos: [] });
  const ev = () => ({ ...evVacio(), ...leer(K.ev, {}) });
  function registrar(tipo, dato = {}) {
    const e = ev();
    if (tipo === "visita") {
      try { if (sessionStorage.getItem("ey_visita_hoy") === hoy()) return; sessionStorage.setItem("ey_visita_hoy", hoy()); } catch {}
      e.visitas[hoy()] = (e.visitas[hoy()] || 0) + 1;
    } else if (tipo === "vista") e.vistas[dato.id] = (e.vistas[dato.id] || 0) + 1;
    else if (tipo === "agregado") e.agregados[dato.id] = (e.agregados[dato.id] || 0) + (dato.cant || 1);
    else if (tipo === "pedido") { e.pedidos.push({ fecha: hoy(), total: Math.round(dato.total || 0), via: dato.via || "whatsapp" }); e.pedidos = e.pedidos.slice(-300); }
    guardar(K.ev, e);
  }
  // Datos de demostración + lo que se hizo de verdad en este navegador.
  function estadisticas(productos, dias = 30) {
    const e = ev();
    const serie = [];
    for (let i = dias - 1; i >= 0; i--) {
      const f = haceDias(i), d = new Date(f + "T12:00:00");
      const finde = d.getDay() === 0 || d.getDay() === 6;
      const base = 34 + (hash(f) % 22) + (finde ? 14 : 0) + Math.round((dias - i) * 0.6);
      serie.push({ fecha: f, visitas: base + (e.visitas[f] || 0) });
    }
    const vistas = productos.map((p) => ({ p, n: (Number(p.pedidos) || 0) * 9 + (hash(p.id + "v") % 40) + 12 + (e.vistas[p.id] || 0) })).sort((a, b) => b.n - a.n);
    const agregados = productos.map((p) => ({ p, n: (Number(p.pedidos) || 0) * 3 + (hash(p.id + "a") % 9) + 2 + (e.agregados[p.id] || 0) })).sort((a, b) => b.n - a.n);
    const reales = e.pedidos.filter((x) => x.fecha >= haceDias(dias - 1));
    const pedidosWsp = 41 + reales.filter((x) => x.via === "whatsapp").length;
    const pagosMp = 12 + reales.filter((x) => x.via === "mercadopago").length;
    const visitas = serie.reduce((s, x) => s + x.visitas, 0);
    const facturado = 1268400 + reales.reduce((s, x) => s + x.total, 0);
    return { serie, vistas, agregados, pedidosWsp, pagosMp, visitas, facturado, conversion: visitas ? ((pedidosWsp + pagosMp) / visitas) * 100 : 0 };
  }

  /* ---------- revendedores (Plan Max) ---------- */
  function revInicial() {
    const ped = (revId, dias, items) => ({ id: "pd-" + revId + dias, revId, fecha: haceDias(dias), items });
    return {
      listas: [{ id: "A", nombre: "Mayorista A", pct: 20 }, { id: "B", nombre: "Mayorista B", pct: 25 }],
      minimo: 60000,
      revendedores: [
        { id: "r1", usuario: "almacen", clave: "1234", comercio: "Almacén Don Pedro", responsable: "Pedro Gómez", whatsapp: "261 400-0001", ciudad: "Godoy Cruz", lista: "A", estado: "activo", alta: haceDias(96) },
        { id: "r2", usuario: "raices", clave: "1234", comercio: "Dietética Raíces", responsable: "Lucía Ferrer", whatsapp: "261 400-0002", ciudad: "Guaymallén", lista: "B", estado: "activo", alta: haceDias(74) },
        { id: "r3", usuario: "elmate", clave: "1234", comercio: "Kiosco El Mate", responsable: "Martín Sosa", whatsapp: "261 400-0003", ciudad: "Las Heras", lista: "A", estado: "pausado", alta: haceDias(120) },
        { id: "r4", usuario: "", clave: "", comercio: "Mercadito Luján", responsable: "Carla Ríos", whatsapp: "261 400-0004", ciudad: "Luján de Cuyo", lista: "A", estado: "pendiente", alta: haceDias(2) }
      ],
      pedidos: [
        ped("r1", 27, [{ id: "ey-guapa", cant: 10 }, { id: "ey-mula-plateada", cant: 6 }]),
        ped("r1", 13, [{ id: "ey-guapa", cant: 8 }, { id: "ey-hilario", cant: 4 }, { id: "ey-progreso", cant: 6 }]),
        ped("r1", 3, [{ id: "ey-mula-plateada", cant: 10 }, { id: "ey-federal-premium", cant: 4 }]),
        ped("r2", 21, [{ id: "ey-porongo", cant: 8 }, { id: "ey-eco-organico", cant: 8 }, { id: "ey-magia", cant: 6 }]),
        ped("r2", 6, [{ id: "ey-porongo", cant: 6 }, { id: "ey-gurisa", cant: 6 }, { id: "ey-magia", cant: 4 }]),
        ped("r3", 48, [{ id: "ey-progreso", cant: 12 }])
      ]
    };
  }
  const rev = () => { let r = leer(K.rev, null); if (!r || !Array.isArray(r.revendedores)) { r = revInicial(); guardar(K.rev, r); } return r; };
  const guardarRev = (r) => guardar(K.rev, r);
  const lista = (r, id) => r.listas.find((l) => l.id === id) || r.listas[0];
  const precioMayorista = (p, pct) => Math.round((Number(p.precio) || 0) * (1 - pct / 100) / 10) * 10;
  const totalPedido = (items, productos, pct) => items.reduce((s, i) => { const p = productos.find((x) => x.id === i.id); return s + (p ? precioMayorista(p, pct) * i.cant : 0); }, 0);

  window.Planes = {
    demo, plan, nombre: NOMBRES[plan], ORDEN, NOMBRES, tiene, K, leer, guardar,
    hoy, haceDias, fechaCorta, hash,
    registrar, estadisticas,
    rev, guardarRev, lista, precioMayorista, totalPedido,
    mp: () => ({ activo: true, ...leer(K.mp, {}) }),
    guardarMp: (v) => guardar(K.mp, v),
    link: (archivo, p) => `${archivo}?plan=${p}`,
    AYUDA: {
      esencial: "Catálogo, pedido por WhatsApp, alias para transferir y agotados.",
      pro: "Probá “Pagar con Mercado Pago” en el pedido. En el panel: Pedidos con avisos por WhatsApp, imagen para historias, Estadísticas, aumento de precios, lista en PDF e importar Excel.",
      max: "Tocá el ícono de revendedor (arriba a la derecha) y entrá con usuario almacen y clave 1234. En el panel: pestaña Revendedores y Ajustes → Meta Ads."
    }
  };
})();
