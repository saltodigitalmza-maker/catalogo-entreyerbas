/* Catálogo: "Pagar con Mercado Pago" / "Pagar con Openpay" en el carrito, Club vip
   (botón "Sumate", celular del socio, sellos y premio al volver del pago). Ver cobros-base.js. */
(() => {
  const K = window.Cobros; if (!K) return;
  const { poner, el, plata, sinPrecio } = window.Util;
  const $ = (id) => document.getElementById(id);
  const C = () => window.Catalogo;
  const K_FORM = "ey_pedido_en_pago", K_TEL = "ey_club_tel";
  const NOMBRE = { mp: "Mercado Pago", openpay: "Openpay" };
  const leer = (s, k, d) => { try { return JSON.parse(s.getItem(k)) ?? d; } catch { return d; } };
  const escribir = (s, k, v) => { try { v == null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); } catch {} };
  const svg = (d) => { const s = document.createElement("span"); s.className = "ic-plan"; s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`; return s; };
  function capa(id, titulo) {
    const cuerpo = el("div", { class: "hoja-cuerpo" });
    const c = el("div", { class: "capa", id, role: "dialog", "aria-modal": "true", "aria-label": titulo },
      el("div", { class: "hoja" }, el("div", { class: "hoja-cab" }, el("h2", { text: titulo }),
        el("button", { class: "icono", "aria-label": "Cerrar", onclick: () => C().cerrar(id) }, svg('<path d="M6 6l12 12M18 6L6 18"/>'))), cuerpo));
    c.addEventListener("click", (e) => { if (e.target === c) C().cerrar(id); });
    document.body.append(c);
    return cuerpo;
  }

  /* ---------- vuelta desde la pasarela: ?pedido=…&pago=ok|pendiente|error|sim ---------- */
  const qs = new URLSearchParams(location.search);
  const vuelta = /^[a-f0-9]{24}$/.test(qs.get("pedido") || "") && qs.get("pago") ? { id: qs.get("pedido"), pago: qs.get("pago") } : null;
  const EXTRA = ["pedido", "pago", "collection_id", "collection_status", "payment_id", "status", "external_reference", "payment_type", "merchant_order_id", "preference_id", "site_id", "processing_mode", "merchant_account_id"];
  if (qs.has("pedido") || qs.has("pago")) { EXTRA.forEach((k) => qs.delete(k)); history.replaceState(null, "", location.pathname + (qs.toString() ? "?" + qs : "") + location.hash); }

  let cfg = null;
  const listo = new Promise((r) => document.addEventListener("ey:listo", r, { once: true }));
  Promise.all([K.publico(), listo]).then(([c]) => { cfg = c; armar(); if (vuelta) volver(vuelta); });

  /* ---------- club vip ---------- */
  // Dato del socio: código de tarjeta (CVIP-…) o celular
  const clubDato = () => (K.datoClub ? K.datoClub($("pedClub")?.value) : (($("pedClub")?.value || "").replace(/\D/g, "")));
  const clubEscrito = () => { const v = $("pedClub") ? $("pedClub").value.trim() : ""; return /^cvip-/i.test(v) ? v.toUpperCase() : v; };
  function abrirAlta(e) {
    if (cfg.club.link !== "demo") return;
    e.preventDefault();
    const cuerpo = $("capaClubDemo") ? $("capaClubDemo").querySelector(".hoja-cuerpo") : capa("capaClubDemo", "Sumate al club vip");
    const meta = cfg.club.meta || 8;
    const nom = el("input", { autocomplete: "name", placeholder: "Tu nombre" }), tel = el("input", { type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "Tu celular" });
    poner(cuerpo, el("p", { class: "mp-sim", text: "Demo: así se ve el alta. En tu catálogo se abre la página de tu tarjeta de fidelización." }),
      el("div", { class: "club-tarjeta" }, el("small", { text: (window.CONFIG || {}).NOMBRE || "Tu negocio" }), el("b", { text: "Club vip" }),
        el("div", { class: "club-puntos" }, ...Array.from({ length: meta }, () => el("i"))), el("span", { text: `Premio: ${cfg.club.premio || "sorpresa"}` })),
      el("label", { class: "campo" }, el("span", { text: "Nombre" }), nom), el("label", { class: "campo" }, el("span", { text: "Celular" }), tel),
      el("button", { type: "button", class: "btn ancho cta", onclick: () => {
        const t = tel.value.replace(/\D/g, ""); if (t.length < 8) { tel.focus(); C().avisar("Escribí tu celular con código de área."); return; }
        escribir(localStorage, K_TEL, tel.value.trim()); if ($("pedClub")) $("pedClub").value = tel.value.trim();
        poner(cuerpo, el("div", { class: "mp-ok" }, el("div", { class: "mp-check", text: "★" }), el("h3", { text: "¡Ya sos del club!" }),
          el("p", { class: "ayuda", text: "Simulación: la tarjeta queda guardada en tu celular. Cuando pagues online con tu celular del club, se suman los sellos solos." })),
          el("button", { type: "button", class: "btn ancho cta", onclick: () => C().cerrar("capaClubDemo"), text: "Seguir comprando" }));
      } }, "Guardar mi tarjeta (simulación)"));
    C().abrir("capaClubDemo");
  }
  function armarClub() {
    const c = cfg.club; if (!c) return;
    const sub = c.automatico ? "Pagá online con tu celular del club y el sello se suma solo." : "Sumá sellos con tus compras.";
    const premio = c.premio && c.meta ? ` Con ${c.meta} sellos: ${c.premio}.` : "";
    const ir = el("a", { class: "btn club-ir", href: c.link, target: "_blank", rel: "noopener", text: "Sumarme gratis", onclick: abrirAlta });
    const banner = el("section", { class: "club-banner", "aria-label": "Club vip" },
      el("div", { class: "envoltura club-banner-in" }, el("span", { class: "club-ico", "aria-hidden": "true", text: "★" }),
        el("div", { class: "club-txt" }, el("b", { text: c.texto || "Sumate al club vip y ganá premios con tus compras" }), el("small", { text: sub + premio })), ir));
    const ancla = $("productos"); if (ancla) ancla.before(banner);
    // celular del socio en el pedido
    const tel = el("input", { id: "pedClub", type: "text", inputmode: "text", autocomplete: "tel", autocapitalize: "characters", maxlength: "20", placeholder: "Ej: 261 412-3456 o CVIP-ABC234", value: leer(localStorage, K_TEL, "") || "" });
    tel.addEventListener("change", () => escribir(localStorage, K_TEL, tel.value.trim() || null));
    const caja = el("div", { class: "club-caja" },
      el("label", { class: "campo" }, el("span", {}, "★ Tu celular o código de la tarjeta del club ", el("small", { class: "ayuda", text: "(opcional)" })), tel),
      el("p", { class: "ayuda", text: c.automatico ? "Si pagás online con Mercado Pago u Openpay, el sello se suma solo." : "Lo mandamos con el pedido para sumarte el sello." }),
      el("a", { href: c.link, target: "_blank", rel: "noopener", class: "club-link", text: "¿Todavía no sos socio? Sumate gratis ↗", onclick: abrirAlta }));
    const nombre = document.querySelector(".tel-caja") || $("pedNombre")?.closest(".campo"); if (nombre) nombre.after(caja);
    const prev = window.PlanMensaje;
    window.PlanMensaje = (d) => [prev ? prev(d) : "", clubDato() ? `★ Socio del club vip: ${clubEscrito()}` : ""].filter(Boolean).join("\n");
  }

  /* ---------- botones de pago en el carrito ---------- */
  function armar() {
    armarClub();
    const opciones = [];
    if (cfg.mp?.activo && (cfg.mp.checkout || cfg.mp.link)) opciones.push(el("button", { type: "button", class: "btn mp ancho", onclick: () => pagar("mp") }, svg('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6.5 15h4"/>'), "Pagar con Mercado Pago"));
    if (cfg.openpay?.activo && (cfg.openpay.checkout || cfg.openpay.manual)) opciones.push(el("button", { type: "button", class: "btn op ancho", onclick: () => pagar("openpay") }, svg('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M15 15h3"/>'), "Pagar con Openpay"));
    if (!opciones.length) return;
    const nota = opciones.length > 1 ? "Tarjeta de crédito o débito, dinero en cuenta o transferencia." : cfg.mp?.activo && opciones[0].classList.contains("mp") ? "Tarjeta de crédito o débito, dinero en cuenta o transferencia." : "Tarjeta de crédito o débito.";
    $("pedEnviar").before(el("div", { class: "pagos-online" }, ...opciones), el("p", { class: "ayuda pagos-nota", text: nota }), el("div", { class: "o-sep" }, el("span", { text: "o" })));
  }
  const hoja = () => ($("capaPago") ? $("capaPago").querySelector(".hoja-cuerpo") : capa("capaPago", "Pagar"));
  function abrirHoja(titulo) { const c = hoja(); $("capaPago").querySelector("h2").textContent = titulo; C().cerrar("capaPedido"); C().abrir("capaPago"); return c; }

  async function pagar(p) {
    if (!C().lineas().length || !C().validarDatos()) return;
    const bloqueo = window.PlanBloqueo ? window.PlanBloqueo() : ""; if (bloqueo) { C().avisar(bloqueo); return; }
    if (C().lineas().some((l) => sinPrecio(l.p))) { C().avisar("Hay productos con precio a confirmar: enviá el pedido por WhatsApp."); return; }
    const tel = clubDato();
    if (clubEscrito() && !tel) { $("pedClub").focus(); C().avisar("Revisá el dato del club: tu celular con código de área o el código CVIP de tu tarjeta."); return; }
    const total = C().total();
    if (!cfg[p].checkout) return p === "mp" ? pagarConLink(total) : openpayManual(total);
    const cuerpo = abrirHoja("Pagar con " + NOMBRE[p]);
    poner(cuerpo, el("div", { class: "pago-espera" }, el("span", { class: "giro" }), el("b", { text: `Te llevamos a ${NOMBRE[p]}…` }), el("p", { class: "ayuda", text: "Pagás en su página segura y volvés solo al catálogo." })));
    guardarForm();
    try {
      const ent = window.EnvioPedido ? window.EnvioPedido() : { entrega: "retiro" };
      const r = await K.pagar(p, { items: C().lineas().map((l) => ({ id: l.id, cant: l.cant })), total, entrega: ent.entrega, ubicacion: ent.ubicacion || null, cliente: { nombre: $("pedNombre").value.trim(), club: tel, direccion: ent.direccion || "", ...(window.PedidoExtra ? window.PedidoExtra() : {}) }, ...(window.PedidoExtra ? (({ fbp, fbc }) => ({ fbp, fbc }))(window.PedidoExtra()) : {}) });
      location.href = r.url;
    } catch (e) { C().cerrar("capaPago"); C().abrir("capaPedido"); C().avisar(e.message || "No se pudo iniciar el pago."); }
  }
  // "Tu link" de Mercado Pago: el cliente copia el total, paga y vuelve a mandar el pedido con el comprobante
  function pagarConLink(total) {
    const cuerpo = abrirHoja("Pagar con Mercado Pago"), monto = String(Math.round(total));
    const copiar = el("button", { type: "button", class: "btn claro ancho", style: "margin-bottom:10px", text: "Copiar monto" });
    copiar.onclick = async () => { try { await navigator.clipboard.writeText(monto); copiar.textContent = "Monto copiado ✓"; } catch { copiar.textContent = `Monto: ${monto}`; } };
    poner(cuerpo, el("div", { class: "mp-total" }, el("span", { text: "Total a pagar" }), el("b", { text: plata(total) })),
      el("ol", { class: "mp-pasos" }, el("li", { text: "Copiá el monto." }), el("li", { text: "Pagá en Mercado Pago (tarjeta, dinero en cuenta o transferencia)." }), el("li", { text: "Volvé y enviá el pedido con el comprobante." })),
      copiar,
      el("a", { class: "btn ancho mp", href: cfg.mp.link, target: "_blank", rel: "noopener noreferrer", onclick: () => C().emitir("mp_link", { total }) }, "Ir a pagar a Mercado Pago ↗"),
      el("button", { type: "button", class: "btn wsp ancho", style: "margin-top:10px", onclick: () => { C().cerrar("capaPago"); C().abrir("capaPedido"); setTimeout(() => { const c = $("comprobante"); if (c) { c.scrollIntoView({ behavior: "smooth", block: "center" }); c.classList.add("resaltar"); setTimeout(() => c.classList.remove("resaltar"), 1600); } }, 250); C().avisar("Subí el comprobante y enviá el pedido."); } }, "Ya pagué: enviar el pedido"));
  }
  // Openpay sin claves: el negocio manda el link por WhatsApp
  function openpayManual(total) {
    const cuerpo = abrirHoja("Pagar con Openpay");
    const msj = `💳 Quiero pagar con tarjeta (Openpay): mandame el link de pago por el total, por favor.\n\n${C().mensaje()}`;
    poner(cuerpo, el("div", { class: "mp-total" }, el("span", { text: "Total a pagar" }), el("b", { text: plata(total) })),
      el("ol", { class: "mp-pasos" }, el("li", { text: "Enviá el pedido por WhatsApp." }), el("li", { text: "Te respondemos con el link de pago de Openpay por el total." }), el("li", { text: "Pagás con tarjeta de crédito o débito, desde el celular." })),
      el("a", { class: "btn wsp ancho", href: `https://wa.me/${C().whatsapp()}?text=${encodeURIComponent(msj)}`, target: "_blank", rel: "noopener",
        onclick: () => { C().emitir("pedido", { items: C().lineas().map((l) => ({ id: l.id, cant: l.cant })), total, via: "openpay" }); setTimeout(() => { C().vaciar(); C().cerrar("capaPago"); C().avisar("¡Listo! Te mandamos el link de pago por WhatsApp."); }, 400); } }, "Enviar pedido y pedir el link"));
  }

  /* ---------- datos del formulario: se guardan antes de ir a pagar y vuelven al regresar ---------- */
  const CAMPOS = ["pedNombre", "pedTel", "pedDir", "pedPiso", "pedDepto", "pedNota", "pedClub"];
  function guardarForm() {
    const d = { entrega: document.querySelector("input[name=entrega]:checked")?.value || "Retiro" };
    CAMPOS.forEach((id) => { if ($(id)) d[id] = $(id).value; });
    escribir(sessionStorage, K_FORM, d);
  }
  function recuperarForm() {
    const d = leer(sessionStorage, K_FORM, null); if (!d) return;
    CAMPOS.forEach((id) => { if ($(id) && d[id] != null) $(id).value = d[id]; });
    const r = document.querySelector(`input[name=entrega][value="${d.entrega === "Envío" ? "Envío" : "Retiro"}"]`); if (r) r.checked = true;
    $("pedForm").dispatchEvent(new Event("change", { bubbles: true }));
  }

  /* ---------- resultado del pago ---------- */
  async function volver({ id, pago }) {
    C().emitir("pagoid", { id });
    recuperarForm();
    const cuerpo = abrirHoja("Tu pago");
    if (pago === "sim") return simulacion(id, cuerpo);
    if (pago === "error") return fallo(cuerpo);
    poner(cuerpo, el("div", { class: "pago-espera" }, el("span", { class: "giro" }), el("b", { text: "Confirmando tu pago…" }), el("p", { class: "ayuda", text: "Le estamos preguntando a la pasarela. Tarda unos segundos." })));
    let p = null;
    for (let i = 0; i < 8; i++) {
      try { p = await K.pedido(id); } catch (e) { poner(cuerpo, el("p", { class: "aj-bloqueado", text: e.message })); return; }
      if (p.estado === "pagado") return resultado({ ...p, id }, cuerpo);
      await new Promise((r) => setTimeout(r, 2500));
    }
    if (p && p.estado === "sin_pago") return fallo(cuerpo);
    enProceso(p, cuerpo);
  }
  async function simulacion(id, cuerpo) {
    const p = await K.pedido(id).catch(() => null);
    if (!p) return fallo(cuerpo);
    if (p.estado === "pagado") return resultado(p, cuerpo);
    poner(cuerpo, el("p", { class: "mp-sim", text: `Simulación para la demo: acá se abre la página segura de ${NOMBRE[p.pasarela]}. No se cobra nada.` }),
      el("div", { class: "mp-total" }, el("span", { text: "Total a pagar" }), el("b", { text: plata(p.total) })),
      p.club_tel ? el("p", { class: "ayuda", text: `★ Celular del club: ${p.club_tel}` }) : null,
      el("button", { type: "button", class: "btn ancho mp", onclick: () => resultado(K.demoResolver(id, true), cuerpo) }, "Simular pago aprobado"),
      el("button", { type: "button", class: "btn claro ancho", style: "margin-top:10px", onclick: () => { K.demoResolver(id, false); fallo(cuerpo); } }, "Simular pago rechazado"));
  }
  function fallo(cuerpo) {
    poner(cuerpo, el("div", { class: "mp-ok" }, el("div", { class: "mp-check mal", text: "!" }), el("h3", { text: "El pago no se completó" }), el("p", { class: "ayuda", text: "No se te cobró nada. Podés probar de nuevo o enviar el pedido por WhatsApp." })),
      el("button", { type: "button", class: "btn ancho cta", onclick: () => { C().cerrar("capaPago"); C().abrir("capaPedido"); } }, "Volver al pedido"));
  }
  function enProceso(p, cuerpo) {
    const total = p ? p.total : C().total();
    const msj = `⏳ Pago en proceso con ${NOMBRE[p?.pasarela] || "la pasarela"} — ${plata(total)}\n\n${C().mensaje()}`;
    poner(cuerpo, el("div", { class: "mp-ok" }, el("div", { class: "mp-check", text: "…" }), el("h3", { text: "Tu pago está en proceso" }),
      el("p", { class: "ayuda", text: "Algunos medios (efectivo o transferencia) tardan en acreditarse. Mandanos el pedido y te confirmamos apenas se acredite; si sos del club, el sello se suma solo en ese momento." })),
      enviar(msj, total, p?.pasarela, "Enviar pedido por WhatsApp"));
  }
  function enviar(msj, total, via, texto) {
    return el("a", { class: "btn wsp ancho", href: `https://wa.me/${C().whatsapp()}?text=${encodeURIComponent(msj)}`, target: "_blank", rel: "noopener",
      onclick: () => { C().emitir("pedido", { items: C().lineas().map((l) => ({ id: l.id, cant: l.cant })), total, via: via === "openpay" ? "openpay" : "mercadopago", pagado: true }); escribir(sessionStorage, K_FORM, null); setTimeout(() => { C().vaciar(); C().cerrar("capaPago"); C().avisar("¡Listo! Pedido pagado y enviado."); }, 400); } }, texto);
  }
  function resultado(p, cuerpo) {
    if (!C().lineas().length && Array.isArray(p.items)) C().cargarPedido(p.items);
    C().emitir("pagado", { id: p.id, total: p.total, ref: p.ref || "", pasarela: p.pasarela });
    const cl = p.club, nombre = NOMBRE[p.pasarela] || "la pasarela";
    const lineas = [`✅ PAGADO con ${nombre} — ${plata(p.total)}${p.ref ? ` (operación ${p.ref})` : ""}`];
    let clubBox = null;
    if (cl && cl.sumados > 0) {
      const llenos = Math.min(cl.sellos, cl.meta);
      lineas.push(`★ Club vip: +${cl.sumados} ${cl.sumados > 1 ? "sellos" : "sello"} (${cl.sellos}/${cl.meta})${cl.codigo ? " · tarjeta " + cl.codigo : ""}`);
      if (cl.premio_disponible) lineas.push(`🎁 TARJETA COMPLETA: canjear «${cl.premio}» con el escáner al entregar`);
      (cl.premios_intermedios || []).forEach((t) => lineas.push(`🎁 Premio disponible: ${t}`));
      clubBox = el("div", { class: "club-resultado" + (cl.premio_disponible ? " premio" : "") },
        el("b", { text: cl.premio_disponible ? "🎁 ¡Completaste tu tarjeta!" : `+${cl.sumados} ${cl.sumados > 1 ? "sellos" : "sello"} en tu tarjeta${cl.nombre ? ", " + cl.nombre : ""}` }),
        el("div", { class: "club-puntos" }, ...Array.from({ length: cl.meta }, (_, i) => el("i", { class: i < llenos ? "lleno" : null }))),
        el("p", { text: cl.premio_disponible ? `Tu premio: ${cl.premio}. Mostrá tu tarjeta al recibir o retirar el pedido y te lo canjean.`
          : `Llevás ${cl.sellos} de ${cl.meta}. Te ${cl.meta - cl.sellos === 1 ? "falta 1" : "faltan " + (cl.meta - cl.sellos)} para: ${cl.premio || "el premio"}.` }),
        cl.sello_doble ? el("p", { class: "ayuda", text: `¡${cl.sello_doble}!` }) : null);
    } else if (cl && cl.encontrado === false && cl.motivo === "sin_tarjeta") {
      clubBox = el("div", { class: "club-resultado" }, el("b", { text: "No encontramos tu tarjeta del club" }),
        el("p", { text: "Revisá que el celular o el código sean los de tu tarjeta. Si todavía no sos socio, sumate gratis y la próxima compra suma." }),
        cfg.club?.link ? el("a", { class: "club-link", href: cfg.club.link, target: "_blank", rel: "noopener", text: "Sumarme al club ↗", onclick: abrirAlta }) : null);
    } else if (cl && cl.motivo === "limite_tiempo") clubBox = el("p", { class: "ayuda", text: "Ya sumaste un sello hace poco: el negocio permite uno cada cierto tiempo." });
    else if (cl && cl.motivo === "minimo") clubBox = el("p", { class: "ayuda", text: "Esta compra no llegó al mínimo para sumar sellos del club." });
    poner(cuerpo, el("div", { class: "mp-ok" }, el("div", { class: "mp-check", text: "✓" }), el("h3", { text: "¡Pago aprobado!" }), el("p", { text: `${nombre} · ${plata(p.total)}` })),
      clubBox,
      el("p", { class: "ayuda", style: "text-align:center", text: "Último paso: mandanos el pedido para coordinar la entrega." }),
      enviar(`${lineas.join("\n")}\n\n${C().mensaje()}`, p.total, p.pasarela, "Enviar pedido por WhatsApp"));
  }
})();
