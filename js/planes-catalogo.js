/* Funciones de los planes Pro y Max en el catálogo (ver planes-base.js). */
(() => {
  const P = window.Planes; if (!P) return;
  const { el } = window.Util;
  const $ = (id) => document.getElementById(id);
  const C = () => window.Catalogo;
  const svg = (d, extra = "") => { const s = document.createElement("span"); s.className = "ic-plan"; s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`; return s; };

  /* ---------- barra "Demo de planes" + links al pie ---------- */
  if (P.demo) {
    // Para cambiar de plan se usan los links del pie de página (sin barra arriba del banner).
    const pie = document.querySelector(".pie .envoltura > div:last-child");
    if (pie) pie.append(el("p", { class: "chico plan-pie" }, "Ver demo: ",
      ...P.ORDEN.flatMap((k, i) => [i ? " · " : "", k === P.plan ? el("b", { text: "Plan " + P.NOMBRES[k] }) : el("a", { href: P.link("index.html", k), text: "Plan " + P.NOMBRES[k] })])));
    const adm = document.querySelector('.pie a[href="admin.html"]'); if (adm) adm.href = P.link("admin.html", P.plan);
  }

  /* ---------- estadísticas: registrar lo que pasa (Pro y Max) ---------- */
  if (P.tiene("pro")) {
    document.addEventListener("ey:listo", () => P.registrar("visita"));
    document.addEventListener("ey:vista", (e) => P.registrar("vista", e.detail));
    document.addEventListener("ey:agregado", (e) => P.registrar("agregado", e.detail));
    document.addEventListener("ey:pedido", (e) => P.registrar("pedido", e.detail));
  }

  /* ---------- capa (hoja) reutilizable ---------- */
  function capa(id, titulo) {
    const cuerpo = el("div", { class: "hoja-cuerpo" });
    const c = el("div", { class: "capa", id, role: "dialog", "aria-modal": "true", "aria-label": titulo },
      el("div", { class: "hoja" },
        el("div", { class: "hoja-cab" }, el("h2", { text: titulo }),
          el("button", { class: "icono", "data-cerrar": "", "aria-label": "Cerrar", onclick: () => C().cerrar(id) }, svg('<path d="M6 6l12 12M18 6L6 18"/>'))),
        cuerpo));
    c.addEventListener("click", (e) => { if (e.target === c) C().cerrar(id); });
    document.body.append(c);
    return cuerpo;
  }

  /* =========================================================
     PRO — Pagar con Mercado Pago (simulación en la demo)
     ========================================================= */
  if (P.tiene("pro") && P.mp().activo) {
    const btn = el("button", { type: "button", class: "btn mp ancho", id: "pedMp" }, svg('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>'), "Pagar con Mercado Pago");
    const nota = el("p", { class: "ayuda", style: "text-align:center;margin:-2px 0 12px", text: "Tarjeta de crédito o débito, dinero en cuenta o transferencia." });
    const sep = el("div", { class: "o-sep" }, el("span", { text: "o" }));
    const wsp = $("pedEnviar"); wsp.before(btn, nota, sep);

    const cuerpo = capa("capaMp", "Pagar con Mercado Pago");
    let metodo = "Tarjeta de crédito";
    function pintarPago() {
      const total = C().total(), mp = P.mp();
      if (mp.link && !mp.checkout) return pintarLink(total, mp.link);
      const metodos = ["Tarjeta de crédito", "Tarjeta de débito", "Dinero en cuenta de Mercado Pago", "Transferencia bancaria"];
      cuerpo.replaceChildren(
        el("p", { class: "mp-sim", text: "Simulación para la demo: no se cobra nada." }),
        el("div", { class: "mp-total" }, el("span", { text: "Total a pagar" }), el("b", { text: C().plata(total) })),
        el("fieldset", { class: "mp-metodos" }, el("legend", { text: "Elegí cómo pagar" }),
          ...metodos.map((m) => { const r = el("input", { type: "radio", name: "mpMetodo", value: m }); r.checked = m === metodo; r.onchange = () => { metodo = m; }; return el("label", {}, r, el("span", { text: m })); })),
        el("p", { class: "ayuda", text: "Con el plan Pro, este paso abre el checkout oficial de Mercado Pago con el total del pedido, y la plata se acredita en la cuenta de la tienda." }),
        el("button", { type: "button", class: "btn ancho mp", onclick: aprobado }, "Simular pago aprobado"));
    }
    // "Tu link" de Mercado Pago: el cliente copia el total, paga en Mercado Pago y vuelve a mandar el pedido con el comprobante
    function pintarLink(total, url) {
      const monto = String(Math.round(total));
      const copiar = el("button", { type: "button", class: "btn claro ancho", style: "margin-bottom:10px", text: "Copiar monto" });
      copiar.onclick = async () => { try { await navigator.clipboard.writeText(monto); copiar.textContent = "Monto copiado ✓"; } catch { copiar.textContent = `Monto: ${monto}`; } };
      cuerpo.replaceChildren(
        el("div", { class: "mp-total" }, el("span", { text: "Total a pagar" }), el("b", { text: C().plata(total) })),
        el("ol", { class: "mp-pasos" }, el("li", { text: "Copiá el monto." }), el("li", { text: "Pagá en Mercado Pago (tarjeta, dinero en cuenta o transferencia)." }), el("li", { text: "Volvé y enviá el pedido con el comprobante." })),
        copiar,
        el("a", { class: "btn ancho mp", href: url, target: "_blank", rel: "noopener noreferrer", onclick: () => C().emitir("mp_link", { total }) }, "Ir a pagar a Mercado Pago ↗"),
        el("button", { type: "button", class: "btn wsp ancho", style: "margin-top:10px", onclick: () => { C().cerrar("capaMp"); C().abrir("capaPedido"); setTimeout(() => { const c = document.getElementById("comprobante"); if (c) { c.scrollIntoView({ behavior: "smooth", block: "center" }); c.classList.add("resaltar"); setTimeout(() => c.classList.remove("resaltar"), 1600); } }, 250); C().avisar("Subí el comprobante y enviá el pedido."); } }, "Ya pagué: enviar el pedido"));
    }
    function aprobado() {
      const total = C().total();
      const msj = `✅ Pago aprobado con Mercado Pago (${metodo}) — ${C().plata(total)}\n\n${C().mensaje()}`;
      const link = el("a", { class: "btn wsp ancho", href: `https://wa.me/${C().whatsapp()}?text=${encodeURIComponent(msj)}`, target: "_blank", rel: "noopener",
        onclick: () => { C().emitir("pedido", { items: C().lineas().map((l) => ({ id: l.id, cant: l.cant })), total, via: "mercadopago" }); setTimeout(() => { C().vaciar(); C().cerrar("capaMp"); C().avisar("¡Listo! Pedido pagado y enviado."); }, 400); } }, "Enviar pedido y comprobante por WhatsApp");
      cuerpo.replaceChildren(
        el("div", { class: "mp-ok" }, el("div", { class: "mp-check", text: "✓" }), el("h3", { text: "¡Pago aprobado!" }),
          el("p", { text: `${metodo} · ${C().plata(total)}` }), el("p", { class: "ayuda", text: "Simulación de la demo. Con el plan Pro el comprobante llega solo a la cuenta de la tienda." })),
        link);
    }
    btn.onclick = () => {
      if (!C().lineas().length) return;
      if (!C().validarDatos()) return;
      const b = window.PlanBloqueo ? window.PlanBloqueo() : ""; if (b) { C().avisar(b); return; }
      pintarPago(); C().cerrar("capaPedido"); C().abrir("capaMp");
    };
  }

  /* =========================================================
     MAX — revendedores
     ========================================================= */
  if (!P.tiene("max")) return;
  const sesion = () => { const id = P.leer(P.K.ses, ""); const r = P.rev(); const v = r.revendedores.find((x) => x.id === id && x.estado === "activo"); return v ? { r, v, l: P.lista(r, v.lista) } : null; };

  // Precios mayoristas cuando hay un revendedor adentro
  function aplicarPrecios() {
    const s = sesion();
    if (!s) { window.PreciosPlan = null; window.PlanBloqueo = null; window.PlanMensaje = null; }
    else {
      const pct = s.l.pct, U = window.Util;
      window.PreciosPlan = {
        precioFinal: (p) => (U.sinPrecio(p) ? 0 : P.precioMayorista(p, pct)),
        tieneDescuento: (p) => !U.sinPrecio(p) && pct > 0,
        porcentaje: () => pct,
        ahorro: (p) => (U.sinPrecio(p) ? 0 : (Number(p.precio) || 0) - P.precioMayorista(p, pct))
      };
      window.PlanBloqueo = () => { const t = C().total(), m = P.rev().minimo; return t < m ? `El pedido mínimo mayorista es ${C().plata(m)}. Te faltan ${C().plata(m - t)}.` : ""; };
      window.PlanMensaje = () => `🏪 PEDIDO MAYORISTA\nRevendedor: ${s.v.comercio} (${s.l.nombre}, ${pct}% de descuento)`;
    }
    pintarBanda(); if (window.Catalogo) C().repintar();
  }

  // Botón en el encabezado
  const cab = document.querySelector("header.cab .envoltura");
  cab.classList.add("con-rev");
  const der = el("div", { class: "cab-der" });
  const btnRev = el("button", { class: "icono", id: "btnRev", "aria-label": "Revendedores" }, svg('<path d="M3 9.5L4.6 4h14.8L21 9.5M3 9.5h18M3 9.5c0 1.6 1.3 2.8 3 2.8s3-1.2 3-2.8c0 1.6 1.3 2.8 3 2.8s3-1.2 3-2.8c0 1.6 1.3 2.8 3 2.8s3-1.2 3-2.8M4.5 12v8.5h15V12"/><path d="M10 20.5v-4.5h4v4.5"/>'));
  $("btnPedido").before(der); der.append(btnRev, $("btnPedido"));

  // Banda de precios mayoristas
  const banda = el("div", { class: "rev-banda", hidden: "" });
  (document.querySelector(".plan-barra") || document.querySelector("header.cab")).after(banda);
  function pintarBanda() {
    const s = sesion();
    banda.hidden = !s; btnRev.classList.toggle("activo", !!s);
    if (!s) return;
    banda.replaceChildren(el("div", { class: "envoltura" },
      el("span", {}, el("b", { text: "Precios mayoristas" }), ` · ${s.v.comercio} · ${s.l.nombre} (−${s.l.pct}%) · Pedido mínimo ${C()?.plata(s.r.minimo) || ""}`),
      el("button", { type: "button", class: "rev-mi", onclick: () => abrirRev() , text: "Mi cuenta" })));
  }

  // Mínimo en el carrito
  const minimo = el("div", { class: "rev-minimo", hidden: "" });
  $("pedTotales").after(minimo);
  document.addEventListener("ey:carrito", (e) => {
    const s = sesion(); minimo.hidden = !s || !e.detail.unidades;
    if (minimo.hidden) return;
    const t = e.detail.total, m = s.r.minimo, pct = Math.min(100, Math.round((t / m) * 100));
    minimo.replaceChildren(el("div", { class: "rev-min-tit" }, el("span", { text: t >= m ? "✓ Llegaste al pedido mínimo" : `Pedido mínimo mayorista: ${C().plata(m)}` }), el("b", { text: t >= m ? "" : `Faltan ${C().plata(m - t)}` })),
      el("div", { class: "rev-barra" }, el("i", { style: `width:${pct}%` })));
    minimo.classList.toggle("ok", t >= m);
  });

  // Guardar el pedido en el historial del revendedor
  document.addEventListener("ey:pedido", (e) => {
    const s = sesion(); if (!s) return;
    const r = P.rev();
    r.pedidos.push({ id: "pd-" + Date.now().toString(36), revId: s.v.id, fecha: P.hoy(), items: e.detail.items, total: Math.round(e.detail.total) });
    P.guardarRev(r);
  });

  // Hoja de revendedores
  const cuerpo = capa("capaRev", "Revendedores");
  let pestana = "ingresar";
  function abrirRev() { pintarRev(); C().abrir("capaRev"); }
  btnRev.onclick = abrirRev;

  function pintarRev() {
    const s = sesion();
    if (s) return pintarCuenta(s);
    const tabs = el("div", { class: "rev-tabs" },
      el("button", { type: "button", class: pestana === "ingresar" ? "activo" : "", onclick: () => { pestana = "ingresar"; pintarRev(); }, text: "Ingresar" }),
      el("button", { type: "button", class: pestana === "alta" ? "activo" : "", onclick: () => { pestana = "alta"; pintarRev(); }, text: "Quiero ser revendedor" }));
    if (pestana === "ingresar") {
      const u = el("input", { id: "revUsuario", autocomplete: "username", autocapitalize: "none", placeholder: "Ej: almacen" });
      const c = el("input", { id: "revClave", type: "password", autocomplete: "current-password", placeholder: "Tu contraseña" });
      const err = el("p", { class: "error", role: "alert" });
      const form = el("form", { class: "rev-form", onsubmit: (e) => {
        e.preventDefault();
        const r = P.rev(), v = r.revendedores.find((x) => x.usuario && x.usuario === u.value.trim().toLowerCase() && x.clave === c.value);
        if (!v) { err.textContent = "Usuario o contraseña incorrectos."; return; }
        if (v.estado !== "activo") { err.textContent = v.estado === "pendiente" ? "Tu cuenta todavía está en revisión." : "Tu cuenta está pausada. Escribinos por WhatsApp."; return; }
        P.guardar(P.K.ses, v.id); aplicarPrecios(); C().cerrar("capaRev"); C().avisar(`¡Hola, ${v.comercio}! Ya ves tus precios mayoristas.`);
      } },
        el("p", { class: "ayuda", text: "Entrá con tu cuenta para ver tus precios mayoristas y hacer tu pedido." }),
        el("label", { class: "campo" }, el("span", { text: "Usuario" }), u),
        el("label", { class: "campo" }, el("span", { text: "Contraseña" }), c), err,
        el("button", { class: "btn ancho", type: "submit", text: "Ingresar" }),
        P.demo ? el("p", { class: "rev-demo" }, "Demo: usuario ", el("b", { text: "almacen" }), " · clave ", el("b", { text: "1234" })) : null);
      cuerpo.replaceChildren(tabs, form);
      setTimeout(() => u.focus(), 60);
    } else {
      const campos = [["comercio", "Nombre del comercio", "Ej: Almacén La Esquina"], ["responsable", "Tu nombre", "Ej: Ana López"], ["whatsapp", "WhatsApp", "Ej: 261 412-3456"], ["ciudad", "Ciudad", "Ej: Maipú"]];
      const inputs = {};
      const err = el("p", { class: "error", role: "alert" });
      const form = el("form", { class: "rev-form", onsubmit: (e) => {
        e.preventDefault();
        for (const [k, t] of campos) if (!inputs[k].value.trim()) { err.textContent = `Completá: ${t.toLowerCase()}.`; inputs[k].focus(); return; }
        const r = P.rev();
        r.revendedores.push({ id: "r" + Date.now().toString(36), usuario: "", clave: "", ...Object.fromEntries(campos.map(([k]) => [k, inputs[k].value.trim()])), lista: r.listas[0].id, estado: "pendiente", alta: P.hoy() });
        P.guardarRev(r);
        cuerpo.replaceChildren(el("div", { class: "mp-ok" }, el("div", { class: "mp-check", text: "✓" }), el("h3", { text: "¡Solicitud enviada!" }),
          el("p", { text: "Entre Yerbas revisa tu solicitud y te manda tu usuario por WhatsApp." }),
          P.demo ? el("p", { class: "ayuda", text: "Demo: la solicitud aparece en el panel → Revendedores, lista para aprobar." }) : null));
      } },
        el("p", { class: "ayuda", text: "¿Tenés un comercio? Pedí tu cuenta de revendedor y accedé a precios mayoristas." }),
        ...campos.map(([k, t, ph]) => { inputs[k] = el("input", { placeholder: ph, maxlength: "80" }); return el("label", { class: "campo" }, el("span", { text: t }), inputs[k]); }),
        err, el("button", { class: "btn ancho", type: "submit", text: "Enviar solicitud" }));
      cuerpo.replaceChildren(tabs, form);
    }
  }

  function pintarCuenta(s) {
    const prods = C().productos();
    const mios = s.r.pedidos.filter((p) => p.revId === s.v.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    cuerpo.replaceChildren(
      el("div", { class: "rev-hola" }, el("b", { text: s.v.comercio }), el("span", { text: `${s.v.responsable} · ${s.v.ciudad}` })),
      el("div", { class: "rev-datos" },
        el("div", {}, el("small", { text: "Tu lista" }), el("b", { text: `${s.l.nombre} · −${s.l.pct}%` })),
        el("div", {}, el("small", { text: "Pedido mínimo" }), el("b", { text: C().plata(s.r.minimo) }))),
      el("h3", { class: "rev-sub", text: "Mis pedidos" }),
      mios.length ? el("div", { class: "rev-pedidos" }, ...mios.map((pd) => {
        const total = pd.total || P.totalPedido(pd.items, prods, s.l.pct);
        const resumen = pd.items.map((i) => `${i.cant} × ${(prods.find((x) => x.id === i.id) || {}).titulo || "Producto"}`).join(", ");
        return el("div", { class: "rev-pedido" },
          el("div", {}, el("b", { text: `${P.fechaCorta(pd.fecha)} · ${C().plata(total)}` }), el("p", { text: resumen })),
          el("button", { type: "button", class: "btn claro", text: "Repetir", onclick: () => { C().cargarPedido(pd.items); C().cerrar("capaRev"); C().abrir("capaPedido"); C().avisar("Cargamos el mismo pedido. Revisalo y envialo."); } }));
      })) : el("p", { class: "ayuda", text: "Todavía no hiciste pedidos." }),
      el("button", { type: "button", class: "btn claro ancho", style: "margin-top:18px", text: "Cerrar sesión", onclick: () => { P.guardar(P.K.ses, ""); aplicarPrecios(); C().cerrar("capaRev"); C().avisar("Cerraste sesión. Ves los precios al público."); } }));
  }

  document.addEventListener("ey:listo", aplicarPrecios);
})();
