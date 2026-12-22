/* =========================================================
   COBROS ONLINE (Mercado Pago / Openpay) y CLUB VIP — base compartida.
   Sitio real (Hostinger con PHP): CONFIG.API_COBROS = "api/" → habla con el servidor de cobros.
   Vacío: demo simulada que guarda todo en este navegador (no cobra ni guarda claves).
   ========================================================= */
(() => {
  const C = window.CONFIG || {};
  const P = window.Planes;
  const API = C.API_COBROS ? String(C.API_COBROS).replace(/\/?$/, "/") : "";
  const demo = !API;
  const PFX = C.DEMO_CLAVE ? C.DEMO_CLAVE + "_" : "";
  const K = { st: PFX + "ey_demo_cobros_v1", libro: PFX + "ey_demo_club_libro_v1", ped: PFX + "ey_demo_cobros_pedidos_v1", venc: "ey_demo_club_vencido" };
  const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const pro = () => !P || P.tiene("pro");

  /* ---------------- demo: estado local ---------------- */
  if (demo) {
    const q = new URLSearchParams(location.search).get("club");
    if (["vencido", "free", "al_dia"].includes(q)) guardar(K.venc, q === "al_dia" ? false : q);
  }
  function st() {
    const viejo = P ? P.mp() : {};
    const s = leer(K.st, null) || {
      ajustes: {
        mp: { activo: viejo.activo !== false, link: viejo.link || "" },
        openpay: { activo: true, manual: false },
        club: { activo: true, texto: "", minimo: 0 }
      },
      cred: { mp: { cuenta: "TIENDA_DEMO (demo@tienda.com)", fin: "4821", desde: new Date().toISOString() }, openpay: null }
    };
    return s;
  }
  // Demo del Club VIP de saltodigital.site: al día (Pro), "vencido" (Pro en mora) o "free" (Club VIP Free)
  const licDemo = () => {
    const v = leer(K.venc, false), d = new Date();
    d.setDate(d.getDate() + (v === "vencido" || v === true ? -3 : 20));
    const motivo = v === "free" ? "no_pro" : v ? "pago_mora" : null;
    return { conectado: true, activo: !motivo, motivo, comercio: C.NOMBRE || "Tu negocio", plan: v === "free" ? "club_free" : "total",
      estado_pago: v && v !== "free" ? "mora" : "al_dia", hasta: v === "free" ? null : d.toISOString().slice(0, 10),
      programa: "Club VIP", meta: 5, premio: C.DEMO_PREMIO || "Un regalo de la casa", link_alta: "demo", whatsapp_salto: "" };
  };
  function publicoDe(s, lic) {
    const a = s.ajustes, ok = pro();
    const mpCk = ok && !!s.cred.mp, opCk = ok && !!s.cred.openpay;
    let club = null;
    if (lic.activo && a.club.activo && lic.link_alta) club = { link: lic.link_alta, programa: lic.programa, meta: lic.meta, premio: lic.premio, texto: a.club.texto, minimo: a.club.minimo, automatico: mpCk || opCk };
    return {
      mp: { activo: ok && a.mp.activo, checkout: mpCk, link: ok ? a.mp.link : "" },
      openpay: { activo: ok && a.openpay.activo, checkout: opCk, manual: ok && a.openpay.manual },
      club
    };
  }

  /* ---------------- servidor real ---------------- */
  async function pedirApi(ruta, { metodo = "GET", cuerpo, admin = false, vivo = false } = {}) {
    const h = { Accept: "application/json" };
    if (cuerpo) h["Content-Type"] = "application/json";
    if (admin) { const t = window.Datos && window.Datos.token ? await window.Datos.token() : ""; if (t) h.Authorization = "Bearer " + t; }
    let r, j = {};
    try { r = await fetch(API + ruta, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined, cache: "no-store", credentials: "same-origin", keepalive: vivo }); }
    catch { throw new Error("No hay conexión con el servidor. Revisá internet y probá de nuevo."); }
    try { j = await r.json(); } catch {}
    if (!r.ok) throw new Error(j.error || "El servidor no respondió. Probá de nuevo.");
    return j;
  }

  /* ---------------- demo: validaciones parecidas al servidor ---------------- */
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  async function accionDemo(accion, d) {
    await espera(450);
    const s = st(), lic = licDemo();
    if (accion === "ajustes") {
      const n = d.ajustes || {};
      if (n.mp) s.ajustes.mp = { ...s.ajustes.mp, ...n.mp };
      if (n.openpay) s.ajustes.openpay = { ...s.ajustes.openpay, ...n.openpay };
      if (n.club) {
        if (n.club.activo && !lic.activo) throw new Error("Tu Club VIP no está activo para el catálogo (necesita Club VIP Pro al día).");
        s.ajustes.club = { activo: !!n.club.activo, texto: String(n.club.texto || "").slice(0, 90), minimo: Math.max(0, Math.round(+n.club.minimo || 0)) };
      }
    } else if (accion === "mp_conectar") {
      const t = String(d.access_token || "").trim();
      if (!/^(APP_USR|TEST)-[A-Za-z0-9-]{20,200}$/.test(t)) throw new Error("Ese no parece un Access Token de Mercado Pago. Tiene que empezar con APP_USR-");
      s.cred.mp = { cuenta: "TIENDA_DEMO (demo@tienda.com)", fin: t.slice(-4), desde: new Date().toISOString() }; // en la demo no se guarda la clave
    } else if (accion === "op_conectar") {
      const id = String(d.client_id || "").trim(), sec = String(d.client_secret || "").trim();
      if (!/^\S{4,200}$/.test(id) || !/^\S{8,300}$/.test(sec)) throw new Error("Pegá el client_id y el client_secret completos, sin espacios.");
      s.cred.openpay = { fin: id.slice(-4), ambiente: d.ambiente === "pruebas" ? "pruebas" : "produccion", desde: new Date().toISOString() };
    } else if (accion === "desconectar") s.cred[d.pasarela] = null;
    guardar(K.st, s);
    return estadoDemo();
  }
  const estadoDemo = () => { const s = st(); return { plan: P ? P.plan : "pro", ajustes: s.ajustes, mp: s.cred.mp, openpay: s.cred.openpay, club: licDemo() }; };

  /* ---------------- demo: pagos y sellos simulados ---------------- */
  function pagarDemo(pasarela, d) {
    const ped = leer(K.ped, {});
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
    const pub = publicoDe(st(), licDemo());
    ped[id] = { id, pasarela, total: d.total, items: d.items, estado: "creado", club_tel: pub.club ? datoClub(d.cliente?.club) : "" };
    guardar(K.ped, ped);
    return { url: `${location.pathname}?pedido=${id}&pago=sim`, pedido: id, total: d.total };
  }
  // Dato del socio: código de tarjeta (CVIP-…) o celular (solo dígitos)
  function datoClub(v) {
    const t = String(v || "").trim().toUpperCase();
    if (/^CVIP-[A-Z0-9]{4,8}$/.test(t)) return t;
    const d = t.replace(/\D/g, ""); return d.length >= 8 ? d : "";
  }
  // Simula lo que hace tu plataforma: suma 1 sello; el premio queda disponible para canjear con el escáner
  function sellarDemo(p) {
    const s = st(), lic = licDemo(), club = s.ajustes.club;
    if (!p.club_tel || !club.activo) return null;
    if (!lic.activo) return { sumados: 0, motivo: lic.motivo };
    if (Number(p.total) < Number(club.minimo || 0)) return { sumados: 0, motivo: "minimo" };
    const libro = leer(K.libro, {}), meta = lic.meta;
    const sellos = (libro[p.club_tel] || 0) + 1;
    libro[p.club_tel] = sellos >= meta + 1 ? 1 : sellos; guardar(K.libro, libro); // en la demo, el premio se "canjea" en la compra siguiente
    const ahora = libro[p.club_tel];
    return { encontrado: true, nombre: "", codigo: /^CVIP-/.test(p.club_tel) ? p.club_tel : "CVIP-DEMO25", sumados: 1, sellos: ahora, meta, premio: lic.premio, premio_disponible: ahora >= meta };
  }
  function demoResolver(id, aprobado) {
    const ped = leer(K.ped, {}), p = ped[id]; if (!p) return null;
    if (p.estado !== "pagado") {
      p.estado = aprobado ? "pagado" : "sin_pago";
      if (aprobado) { p.ref = String(Date.now()).slice(-9); p.medio = "tarjeta"; p.club = sellarDemo(p); }
    }
    ped[id] = p; guardar(K.ped, ped); return p;
  }

  window.Cobros = {
    demo, api: pedirApi,
    /* catálogo */
    async publico() { if (demo) return publicoDe(st(), licDemo()); try { return await pedirApi("publico.php"); } catch { return { mp: {}, openpay: {}, club: null }; } },
    async pagar(pasarela, datos) { if (demo) { await espera(600); return pagarDemo(pasarela, datos); } return pedirApi("pagar.php", { metodo: "POST", cuerpo: { pasarela, ...datos } }); },
    async pedido(id) {
      if (demo) { const p = leer(K.ped, {})[id]; if (!p) throw new Error("No encontramos ese pedido."); return p; }
      return pedirApi("pedido.php?id=" + encodeURIComponent(id));
    },
    demoResolver,
    /* panel */
    async estado() { if (demo) { await espera(200); return estadoDemo(); } return pedirApi("admin.php", { admin: true }); },
    async accion(accion, datos = {}) { if (demo) return accionDemo(accion, datos); return pedirApi("admin.php", { metodo: "POST", cuerpo: { accion, ...datos }, admin: true }); },
    demoEstado(v) { guardar(K.venc, v || false); },
    datoClub
  };
})();
