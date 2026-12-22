/* Panel → Ajustes → "Cobros online" (Mercado Pago y Openpay) y "Tu club vip".
   El dueño del negocio pega sus claves siguiendo los pasos; se guardan en el servidor del catálogo
   (Hostinger), nunca en el navegador. En la demo todo es simulado y las claves no se guardan. */
(() => {
  const K = window.Cobros, P = window.Planes, panel = document.getElementById("panelAj");
  if (!K || !panel) return;
  const { el } = window.Util;
  const avisar = (t) => (window.Admin ? window.Admin.avisar(t) : alert(t));
  const pro = !P || P.tiene("pro");
  const boxCobros = el("div", { class: "cob-zona", "data-sec": "cobros" });
  const boxClub = el("div", { class: "cob-zona", "data-sec": "club" });
  if (pro) panel.prepend(boxCobros);
  panel.prepend(boxClub);

  const URL_MP = "https://www.mercadopago.com.ar/developers/panel/app";
  const URL_MP_LINK = "https://www.mercadopago.com.ar/herramientas-para-vender/link-de-pago";
  const URL_OP = "https://www.openpayargentina.com.ar/soluciones/apicheckout";
  const b = (t) => el("b", { text: t });
  const pasos = (...items) => el("ol", { class: "pro-pasos" }, ...items.map((t) => el("li", {}, el("span", {}, ...(Array.isArray(t) ? t : [t])))));
  const linkExt = (href, texto) => el("a", { class: "btn claro", href, target: "_blank", rel: "noopener noreferrer", text: texto });
  const dmy = (iso) => { if (!iso) return ""; const [a, m, d] = String(iso).slice(0, 10).split("-"); return `${d}/${m}/${a}`; };
  const interruptor = (texto, valor, alCambiar) => { const c = el("input", { type: "checkbox" }); c.checked = !!valor; c.onchange = () => alCambiar(c); return el("label", { class: "interruptor" }, el("span", { text: texto }), c); };
  function claveCampo(ph, etiqueta) {
    const i = el("input", { type: "password", autocomplete: "off", spellcheck: "false", autocapitalize: "none", placeholder: ph, "aria-label": etiqueta });
    const ver = el("button", { type: "button", class: "clave-ver", text: "Ver" });
    ver.onclick = () => { const o = i.type === "password"; i.type = o ? "text" : "password"; ver.textContent = o ? "Ocultar" : "Ver"; };
    return { i, caja: el("label", { class: "campo" }, el("span", { text: etiqueta }), el("div", { class: "clave-campo" }, i, ver)) };
  }

  let E = null;
  async function hacer(accion, datos, ok) { E = await K.accion(accion, datos); pintar(); if (ok) avisar(ok); }
  async function ocupado(btn, texto, fn) {
    const antes = btn.textContent; btn.disabled = true; btn.textContent = texto;
    try { await fn(); } catch (e) { avisar(e.message || "No se pudo guardar."); } finally { if (btn.isConnected) { btn.disabled = false; btn.textContent = antes; } }
  }
  async function cargar() {
    try { E = await K.estado(); pintar(); }
    catch (e) { const m = el("p", { class: "aj-bloqueado", text: e.message || "No se pudo leer la configuración de cobros." }); boxCobros.replaceChildren(m.cloneNode(true)); boxClub.replaceChildren(m); }
  }
  function pintar() {
    if (pro) boxCobros.replaceChildren(
      el("p", { class: "ayuda cob-intro", text: "Elegí con qué cobrar desde el carrito: Mercado Pago, Openpay o los dos. Con el cobro automático el cliente paga el total exacto y el pedido te llega marcado como pagado." }),
      K.demo ? el("p", { class: "cob-demo", text: "Demo: es una simulación. No se cobra nada y las claves que pegues no se guardan." }) : null,
      tarjetaMp(), tarjetaOp());
    boxClub.replaceChildren(...club());
  }

  /* =================== MERCADO PAGO =================== */
  function tarjetaMp() {
    const a = E.ajustes.mp, c = E.mp;
    const estado = c ? "Cobro automático" : a.link ? "Tu link cargado" : "Sin conectar";
    const link = el("input", { type: "url", inputmode: "url", placeholder: "https://mpago.la/tunegocio", value: a.link || "", "aria-label": "Tu link de Mercado Pago" });
    const gLink = el("button", { type: "button", class: "btn salvia", text: "Guardar link" });
    gLink.onclick = () => ocupado(gLink, "Guardando…", async () => {
      const v = link.value.trim();
      if (v && !/^https:\/\/(mpago\.la|mpago\.li|link\.mercadopago\.com\.ar|(www\.)?mercadopago\.com\.ar)\/\S+$/i.test(v)) throw new Error("Pegá el link tal cual te lo da Mercado Pago (empieza con https://mpago.la/ o https://link.mercadopago.com.ar/).");
      await hacer("ajustes", { ajustes: { mp: { link: v } } }, v ? "Link de Mercado Pago guardado ✓" : "Link quitado");
    });
    let auto;
    if (c) {
      const des = el("button", { type: "button", class: "btn claro", text: "Desconectar" });
      des.onclick = () => { if (confirm("¿Desconectar el cobro automático de Mercado Pago? El botón vuelve a usar tu link (si lo cargaste).")) ocupado(des, "Desconectando…", () => hacer("desconectar", { pasarela: "mp" }, "Mercado Pago desconectado")); };
      auto = [el("p", { class: "pro-conectado", text: `Conectado con la cuenta ${c.cuenta || "de Mercado Pago"}` }),
        el("p", { class: "ayuda", text: `Access Token terminado en ••••${c.fin}${c.desde ? " · desde el " + dmy(c.desde) : ""}. La plata de cada venta entra directo a esta cuenta.` }), des];
    } else {
      const tk = claveCampo("APP_USR-0000000000000000-000000-…", "Access Token de producción");
      const con = el("button", { type: "button", class: "btn mp-btn", text: "Probar y conectar" });
      con.onclick = () => ocupado(con, "Probando con Mercado Pago…", async () => {
        if (!tk.i.value.trim()) { tk.i.focus(); throw new Error("Pegá tu Access Token primero."); }
        await hacer("mp_conectar", { access_token: tk.i.value.trim() }, "¡Listo! Mercado Pago conectado ✓");
      });
      auto = [
        el("p", { class: "ayuda", text: "El cliente toca “Pagar con Mercado Pago”, paga el total exacto con tarjeta, dinero en cuenta o transferencia, y el pedido te llega marcado como pagado. Lo conectás vos en 5 pasos:" }),
        pasos(
          "Abrí Mercado Pago Developers e iniciá sesión con la cuenta del negocio (la misma donde querés recibir la plata).",
          ["Tocá ", b("Crear aplicación"), ". Nombre: ", b("Catálogo web"), ". Cuando te pregunte qué vas a integrar, elegí ", b("Pagos online"), " y después ", b("Checkout Pro"), "."],
          ["Dentro de la aplicación abrí ", b("Credenciales de producción"), ". Si te lo pide, completá el rubro y la dirección de tu catálogo y tocá ", b("Activar credenciales"), "."],
          ["Copiá el ", b("Access Token"), " con el botón de copiar (empieza con APP_USR-)."],
          "Pegalo acá abajo y tocá “Probar y conectar”. Si está bien, aparece el nombre de tu cuenta."),
        el("div", { class: "pro-fila" }, linkExt(URL_MP, "Abrir Mercado Pago Developers ↗")),
        tk.caja, con,
        el("p", { class: "ayuda pro-nota", text: "Tu Access Token se guarda en el servidor privado del catálogo, no en esta página: tus clientes nunca lo ven. No lo mandes por WhatsApp ni se lo pases a nadie. Mercado Pago cobra su comisión por cada venta." })];
    }
    return el("div", { class: "pro-card" },
      el("div", { class: "pro-card-cab" }, el("b", { text: "Mercado Pago" }), el("span", { class: c || a.link ? "pro-ok" : "pro-pend", text: estado })),
      el("details", { class: "pro-op", open: c ? "" : null },
        el("summary", {}, el("b", { text: "Cobro automático" }), el("span", { class: "pro-tag", text: "Recomendado" })), ...auto),
      el("details", { class: "pro-op", open: !c && a.link ? "" : null },
        el("summary", {}, el("b", { text: "Tu link de Mercado Pago" }), el("span", { class: "pro-tag", text: "Más simple" })),
        el("p", { class: "ayuda", text: "El link único de tu negocio: el cliente lo abre y escribe el monto. Sirve para empezar hoy, pero no confirma el pago solo." }),
        pasos("Abrí Mercado Pago (app o web) con la cuenta del negocio.", ["Entrá a ", b("Link de pago"), " y elegí ", b("“Tu link”"), "."], "Copiá el link, pegalo acá y tocá “Guardar link”."),
        el("div", { class: "pro-fila" }, linkExt(URL_MP_LINK, "Abrir Link de pago ↗")),
        el("label", { class: "campo" }, el("span", { text: "Tu link" }), link), gLink,
        c ? el("p", { class: "ayuda pro-nota", text: "Con el cobro automático conectado, el carrito usa el cobro automático y no este link." }) : null),
      interruptor("Mostrar “Pagar con Mercado Pago” en el carrito", a.activo, (x) => ocupado(x, "", () => hacer("ajustes", { ajustes: { mp: { activo: x.checked } } }, x.checked ? "Mercado Pago visible en el carrito ✓" : "Mercado Pago oculto en el carrito"))));
  }

  /* =================== OPENPAY =================== */
  function tarjetaOp() {
    const a = E.ajustes.openpay, c = E.openpay;
    const estado = c ? (c.ambiente === "pruebas" ? "Conectado (pruebas)" : "Cobro automático") : a.manual ? "Link a mano" : "Sin conectar";
    let auto;
    if (c) {
      const des = el("button", { type: "button", class: "btn claro", text: "Desconectar" });
      des.onclick = () => { if (confirm("¿Desconectar el cobro automático de Openpay?")) ocupado(des, "Desconectando…", () => hacer("desconectar", { pasarela: "openpay" }, "Openpay desconectado")); };
      auto = [el("p", { class: "pro-conectado", text: c.ambiente === "pruebas" ? "Conectado en modo PRUEBAS: no se cobra de verdad" : "Conectado con tu cuenta de Openpay" }),
        el("p", { class: "ayuda", text: `client_id terminado en ••••${c.fin}${c.desde ? " · desde el " + dmy(c.desde) : ""}.${c.ambiente === "pruebas" ? " Cuando termines de probar, desconectá y conectá con las credenciales de Producción." : ""}` }), des];
    } else {
      const id = el("input", { type: "text", autocomplete: "off", spellcheck: "false", autocapitalize: "none", placeholder: "Ej: 7f3c9a…", "aria-label": "client_id" });
      const sec = claveCampo("Tu clave privada", "client_secret (clave privada)");
      const amb = el("select", { "aria-label": "Ambiente" }, el("option", { value: "produccion", text: "Producción (cobros reales)" }), el("option", { value: "pruebas", text: "Pruebas (no cobra)" }));
      const con = el("button", { type: "button", class: "btn salvia", text: "Probar y conectar" });
      con.onclick = () => ocupado(con, "Probando con Openpay…", async () => {
        if (!id.value.trim() || !sec.i.value.trim()) throw new Error("Pegá el client_id y el client_secret.");
        await hacer("op_conectar", { client_id: id.value.trim(), client_secret: sec.i.value.trim(), ambiente: amb.value }, "¡Listo! Openpay conectado ✓");
      });
      auto = [
        el("p", { class: "ayuda", text: "El cliente toca “Pagar con Openpay”, paga con tarjeta de crédito o débito en la página segura de Openpay, y el pedido te llega marcado como pagado. Con tarjetas BBVA podés ofrecer cuotas o descuentos." }),
        pasos(
          ["Entrá a tu cuenta de ", b("Openpay"), " con el usuario del negocio y buscá ", b("Checkout API"), "."],
          ["Generá las credenciales. Si no te aparece la opción, escribí a ", b("soporte@openpayargentina.com.ar"), " y pedí: “credenciales de Checkout API (client_id y client_secret) para mi tienda online”."],
          ["Copiá el ", b("client_id"), " (clave pública) y el ", b("client_secret"), " (clave privada)."],
          "Pegalos acá, dejá “Producción” y tocá “Probar y conectar”."),
        el("div", { class: "pro-fila" }, linkExt(URL_OP, "Abrir Openpay Checkout API ↗")),
        el("label", { class: "campo" }, el("span", { text: "client_id (clave pública)" }), id), sec.caja,
        el("label", { class: "campo" }, el("span", { text: "Ambiente" }), amb), con,
        el("p", { class: "ayuda pro-nota", text: "La clave privada se guarda en el servidor privado del catálogo y nunca se muestra en el catálogo. Openpay cobra su comisión por cada venta." })];
    }
    return el("div", { class: "pro-card" },
      el("div", { class: "pro-card-cab" }, el("b", { text: "Openpay (BBVA)" }), el("span", { class: c || a.manual ? "pro-ok" : "pro-pend", text: estado })),
      el("details", { class: "pro-op", open: c ? "" : null },
        el("summary", {}, el("b", { text: "Cobro automático (Checkout API)" }), el("span", { class: "pro-tag", text: "Recomendado" })), ...auto),
      el("details", { class: "pro-op", open: !c && a.manual ? "" : null },
        el("summary", {}, el("b", { text: "Link de pago por WhatsApp" }), el("span", { class: "pro-tag", text: "Sin claves" })),
        el("p", { class: "ayuda", text: "El link de Openpay se arma con el monto de cada venta, así que en este modo se lo mandás vos al cliente:" }),
        pasos("El cliente elige “Pagar con Openpay” y te llega el pedido por WhatsApp con ese aviso.", ["Abrí la app de Openpay → ", b("Link de pago"), " → escribí el total del pedido."], "Mandale el link por WhatsApp. El pago lo ves en la app."),
        interruptor("Ofrecer Openpay mandando el link a mano", a.manual, (x) => ocupado(x, "", () => hacer("ajustes", { ajustes: { openpay: { manual: x.checked } } }, x.checked ? "Listo: “Pagar con Openpay” con link a mano ✓" : "Link a mano desactivado"))),
        c ? el("p", { class: "ayuda pro-nota", text: "Con el cobro automático conectado, el carrito usa el cobro automático." }) : null),
      interruptor("Mostrar “Pagar con Openpay” en el carrito", a.activo, (x) => ocupado(x, "", () => hacer("ajustes", { ajustes: { openpay: { activo: x.checked } } }, x.checked ? "Openpay visible en el carrito ✓" : "Openpay oculto en el carrito"))));
  }

  /* =================== TU CLUB VIP (plataforma saltodigital.site) =================== */
  function club() {
    const e = E.club || {}, a = E.ajustes.club, ck = !!(E.mp || E.openpay) && pro;
    const PILL = {
      null: ["pro-ok", `Club VIP Pro al día${e.hasta ? " · hasta el " + dmy(e.hasta) : ""}`],
      no_pro: ["pro-pend", "Tu plan es Club VIP Free"], pago_mora: ["pro-mal", `Mensualidad vencida${e.hasta ? " (" + dmy(e.hasta) + ")" : ""}`],
      pago_pausado: ["pro-mal", "Club VIP pausado"], pago_baja: ["pro-mal", "Club VIP dado de baja"], club_inactivo: ["pro-pend", "Tu tarjeta está desactivada"],
      sin_clave: ["pro-pend", "Falta conectar"], clave_invalida: ["pro-mal", "La conexión venció"], sin_respuesta: ["pro-pend", "Sin respuesta del Club VIP"], sin_comercio: ["pro-mal", "Comercio no encontrado"],
    };
    const pill = PILL[e.activo ? null : e.motivo] || PILL.sin_clave;
    const out = [el("div", { class: "club-cab" }, el("span", { class: "club-ico", "aria-hidden": "true", text: "★" }),
      el("div", {}, el("b", { text: e.programa || "Club VIP" }), el("span", { class: pill[0], text: pill[1] })))];
    out.push(el("p", { class: "ayuda", text: "Tu tarjeta del Club VIP de Salto Digital, conectada al catálogo: cada compra pagada online suma el sello sola y la tarjeta del celular se actualiza al instante. El premio se canjea como siempre, con el escáner." }));

    if (e.meta) out.push(el("div", { class: "club-tarjeta-info" },
      el("div", {}, el("small", { text: "Tu tarjeta" }), el("b", { text: `${e.meta} sellos` })),
      el("div", {}, el("small", { text: "Premio" }), el("b", { text: e.premio || "—" })),
      el("p", { class: "ayuda", text: "Los sellos, el premio y el link de alta se cambian en tu panel del Club VIP (saltodigital.site/panel). Acá se actualizan solos." })));

    if (!e.activo) {
      const txt = {
        no_pro: ["Conectá el club al catálogo con Club VIP Pro", "Con el plan Free el club funciona en tu local. Para que las compras del catálogo sumen sellos solas, pasá a Club VIP Pro.", "Hola Salto Digital, quiero pasar a Club VIP Pro para conectarlo a mi catálogo."],
        pago_mora: ["El club está pausado", "La mensualidad del Club VIP Pro no está al día. Mientras tanto el botón del club no se ve en el catálogo y no se suman sellos. Al regularizar se vuelve a activar solo, con los sellos de tus clientes intactos.", "Hola Salto Digital, quiero regularizar la mensualidad de mi Club VIP Pro."],
        pago_pausado: ["El club está pausado", "Tu Club VIP está pausado. Cuando se reactive, el catálogo vuelve a sumar sellos solo.", "Hola Salto Digital, quiero reactivar mi Club VIP."],
        pago_baja: ["El club está dado de baja", "Tu Club VIP fue dado de baja.", "Hola Salto Digital, quiero volver a activar mi Club VIP."],
        club_inactivo: ["Tu tarjeta está desactivada", "Activala desde tu panel del Club VIP y el catálogo la toma sola.", null],
        sin_clave: ["Falta conectar tu Club VIP", "La conexión la hace Salto Digital una sola vez. Escribinos y la dejamos lista.", "Hola Salto Digital, quiero conectar mi Club VIP al catálogo."],
        clave_invalida: ["La conexión dejó de funcionar", "Salto Digital tiene que generar una conexión nueva.", "Hola Salto Digital, la conexión del Club VIP con mi catálogo dejó de funcionar."],
        sin_respuesta: ["No pudimos consultar tu Club VIP", "Probá en unos minutos. Si sigue igual, avisanos.", "Hola Salto Digital, el catálogo no puede consultar mi Club VIP."],
      }[e.motivo] || ["Club VIP no disponible", "Escribinos y lo revisamos.", "Hola Salto Digital, necesito ayuda con el Club VIP del catálogo."];
      const caja = el("div", { class: "club-bloqueo" }, el("b", { text: txt[0] }), el("p", { text: txt[1] }));
      if (txt[2]) {
        const wa = el("a", { class: "btn wsp", target: "_blank", rel: "noopener", href: e.whatsapp_salto ? `https://wa.me/${e.whatsapp_salto}?text=${encodeURIComponent(txt[2])}` : "#", text: "Hablar con Salto Digital" });
        if (!e.whatsapp_salto) wa.onclick = (ev) => { ev.preventDefault(); avisar("Demo: acá se abre el WhatsApp de Salto Digital."); };
        caja.append(wa);
      }
      out.push(caja);
    }

    const f = el("fieldset", { class: "club-form" }); if (!e.activo) f.disabled = true;
    const texto = el("input", { type: "text", maxlength: "90", placeholder: "Sumate al club vip y ganá premios con tus compras", value: a.texto || "" });
    const minimo = el("input", { type: "number", min: "0", step: "500", inputmode: "numeric", value: a.minimo || 0 });
    const chk = el("input", { type: "checkbox" }); chk.checked = !!a.activo && !!e.activo;
    const datos = () => ({ activo: chk.checked, texto: texto.value.trim(), minimo: Math.max(0, Math.round(+minimo.value || 0)) });
    const guardarClub = (btn, ok) => ocupado(btn, btn.tagName === "BUTTON" ? "Guardando…" : "", async () => {
      try { await hacer("ajustes", { ajustes: { club: datos() } }, ok); } catch (er) { chk.checked = !!a.activo; throw er; }
    });
    chk.onchange = () => guardarClub(chk, chk.checked ? "Club vip conectado al catálogo ✓" : "Club vip desconectado del catálogo");
    const guardar = el("button", { type: "button", class: "btn salvia", text: "Guardar" });
    guardar.onclick = () => guardarClub(guardar, "Club vip guardado ✓");
    f.append(
      el("label", { class: "interruptor club-perilla" }, el("span", {}, el("b", { text: "Mostrar el club en mi catálogo" }), el("small", { text: "Botón “Sumate al club”, celular del socio en el carrito y sellos automáticos al pagar." })), chk),
      el("div", { class: "club-reglas" },
        el("label", { class: "campo" }, el("span", {}, "Texto del botón ", el("small", { class: "ayuda", text: "(opcional)" })), texto),
        el("label", { class: "campo" }, el("span", { text: "Compra mínima para sumar sello ($)" }), minimo)),
      e.activo && el("p", { class: ck ? "club-auto ok" : "club-auto", text: ck ? "✓ Sellos automáticos activos: se suman cuando Mercado Pago u Openpay confirman el pago."
        : pro ? "Para que los sellos se sumen solos, conectá el cobro automático en Cobros online (Mercado Pago u Openpay). Sin eso, el botón “Sumate al club” igual aparece y los sellos se suman con el escáner, como siempre."
        : "Los sellos automáticos necesitan el cobro automático (plan Pro del catálogo). Con tu plan, el botón “Sumate al club” aparece y los sellos se suman con el escáner." }) || "",
      guardar);
    out.push(f);

    out.push(el("details", { class: "pro-op" },
      el("summary", {}, el("b", { text: "Cómo funciona, paso a paso" })),
      pasos("Tu cliente toca “Sumate al club” en el catálogo y guarda la tarjeta en su celular.",
        "Arma el pedido, pone su celular o el código de su tarjeta (CVIP-…) y paga con Mercado Pago u Openpay.",
        "Cuando la pasarela confirma el pago, tu Club VIP suma el sello (con sus reglas: sello doble, tiempo mínimo entre sellos, puntos) y la tarjeta del celular se actualiza.",
        "Si completa la tarjeta, el pedido te llega por WhatsApp con el aviso del premio. Lo canjeás con el escáner al entregar o cuando retira.")));
    if (K.demo) {
      const est = e.activo ? "al_dia" : e.motivo === "no_pro" ? "free" : "vencido";
      const fila = el("div", { class: "club-demo-fila" }, el("small", { text: "Demo — ver cómo queda:" }),
        ...[["al_dia", "Pro al día"], ["vencido", "Pro vencido"], ["free", "Plan Free"]].map(([k, t]) => {
          const b = el("button", { type: "button", class: "enlace club-demo" + (k === est ? " activo" : ""), text: t });
          b.onclick = () => { K.demoEstado(k === "al_dia" ? false : k); cargar(); };
          return b;
        }));
      out.push(fila);
    }
    return out;
  }

  cargar();
  // sitio real: si el panel todavía no tenía sesión, se vuelve a leer al abrir Ajustes
  document.addEventListener("click", (e) => { if (!E && e.target.closest && e.target.closest("#tabAj, .aj-item")) cargar(); });
})();
