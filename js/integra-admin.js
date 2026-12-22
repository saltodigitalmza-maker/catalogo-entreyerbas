/* Panel → pestaña "Pedidos" y "Imagen para historias" (Pro) y Ajustes → "Meta Ads" (Max). Ver integra-base.js. */
(() => {
  const I = window.Integra, P = window.Planes, PA = window.PlanesAdmin;
  if (!I || !PA || !P.tiene("pro")) return;
  const { poner, el, plata, precioFinal, tieneDescuento, porcentaje } = window.Util;
  const C = window.CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const A = () => window.Admin, avisar = (t) => A().avisar(t);
  const ocupado = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { avisar(e.message || "No se pudo guardar."); } finally { if (btn.isConnected) btn.disabled = false; } };

  /* =========================================================
     PEDIDOS
     ========================================================= */
  let lista = [], msj = {}, filtro = "abiertos", sec = null, busca = "";
  const VIA = { whatsapp: "Pedido por WhatsApp", mp: "Pagó con Mercado Pago", openpay: "Pagó con Openpay" };
  const FILTROS = { abiertos: "Pendientes", cobrar: "Sin pagar", entregado: "Entregados", todos: "Todos" };
  const pasa = { abiertos: (p) => !["entregado", "cancelado"].includes(p.gestion), cobrar: (p) => !p.pagado && p.gestion !== "cancelado", entregado: (p) => p.gestion === "entregado", todos: () => true };
  function cuando(iso) {
    const d = new Date(iso), m = Math.round((Date.now() - d) / 60000);
    if (m < 1) return "recién"; if (m < 60) return `hace ${m} min`;
    const hora = d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false }), dias = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
    return dias === 0 ? `hoy ${hora}` : dias === 1 ? `ayer ${hora}` : d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit" }) + " " + hora;
  }
  PA.nuevaPestana("Ped", "Pedidos", (s) => { sec = s; cargar(); }, '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>', "tabEst");
  const globo = el("i", { class: "tab-globo", hidden: "" }); $("tabPed").append(globo);
  const contar = () => { const n = lista.filter((p) => p.gestion === "nuevo").length; globo.textContent = n; globo.hidden = !n; };
  async function traer() { const r = await I.Pedidos.lista(A().productos()); lista = r.pedidos; msj = r.mensajes; contar(); }
  async function cargar() {
    if (!lista.length) poner(sec, el("p", { class: "ayuda", text: "Cargando pedidos…" }));
    try { await traer(); pintar(); } catch (e) { poner(sec, el("p", { class: "error", text: e.message })); }
  }
  // si la sesión ya estaba abierta, el panel puede haberse mostrado antes de cargar este archivo
  const abierto = () => !!(A() && A().ajustes() && A().productos().length);
  document.addEventListener("ey:panel", () => traer().catch(() => {}), { once: true }); if (abierto()) traer().catch(() => {});

  async function cambiar(p, c, ok) {
    const n = await I.Pedidos.cambiar(p.id, c); lista = lista.map((x) => (x.id === p.id ? n : x)); contar(); pintar(); if (ok) avisar(ok); return n;
  }
  // qué aviso toca mandar: el último cambio; si no hubo, "recibido"
  const claveAviso = (p) => (p.aviso === "pago" && !p.pagado ? "recibido" : p.aviso && msj[p.aviso] ? p.aviso : "recibido");
  const TXT = { recibido: "Avisar: pedido recibido", pago: "Avisar: pago recibido", preparando: "Avisar: en preparación", camino: "Avisar: va en camino", listo: "Avisar: listo para retirar", entregado: "Mandar gracias", cancelado: "Avisar: cancelado" };
  const enlaceWsp = (p) => `https://wa.me/${p.telefono}?text=${encodeURIComponent(I.texto(msj[claveAviso(p)], p, A().ajustes()))}`;

  function tarjeta(p) {
    const estados = ["nuevo", "preparando", p.entrega === "envio" ? "camino" : "listo", "entregado", "cancelado"];
    if (!estados.includes(p.gestion)) estados.splice(3, 0, p.gestion);
    const est = el("select", { "aria-label": `Estado del pedido ${I.numero(p.id)}` }, ...estados.map((k) => el("option", { value: k, text: I.ESTADOS[k] }))); est.value = p.gestion;
    est.onchange = () => ocupado(est, () => cambiar(p, { gestion: est.value }));
    const pago = el("button", { type: "button", class: "ped-pago" + (p.pagado ? " si" : ""), "aria-pressed": String(p.pagado), disabled: p.online ? "" : null, text: p.pagado ? "✓ Pagado" : "Marcar pagado" });
    pago.onclick = () => ocupado(pago, () => cambiar(p, { pagado: !p.pagado }));
    let accion;
    if (p.telefono) accion = el("a", { class: "btn wsp ped-avisar", href: enlaceWsp(p), target: "_blank", rel: "noopener", text: TXT[claveAviso(p)] });
    else {
      const t = el("input", { type: "tel", inputmode: "tel", placeholder: "261 412-3456", "aria-label": "Celular del cliente" }), g = el("button", { type: "button", class: "btn claro", text: "Guardar" });
      g.onclick = () => ocupado(g, () => cambiar(p, { telefono: t.value }, "Celular guardado ✓"));
      accion = el("div", { class: "ped-sintel" }, el("span", { class: "ayuda", text: "No dejó su celular. Copialo del chat para poder avisarle:" }), el("div", {}, t, g));
    }
    const borrar = el("button", { type: "button", class: "ped-borrar", text: "Borrar" });
    borrar.onclick = () => { if (confirm(`¿Borrar el pedido #${I.numero(p.id)}? No se puede recuperar.`)) ocupado(borrar, async () => { await I.Pedidos.borrar(p.id); lista = lista.filter((x) => x.id !== p.id); contar(); pintar(); }); };
    const prod = p.lineas.map((l) => el("li", {}, el("b", { text: `${l.cant} ×` }), el("span", { text: l.titulo }), el("i", { text: l.precio ? plata(l.precio * l.cant) : "a confirmar" })));
    if (p.envio) prod.push(el("li", {}, el("b", { text: "+" }), el("span", { text: "Envío" }), el("i", { text: plata(p.envio) })));
    return el("article", { class: "ped", "data-g": p.gestion },
      el("header", {}, el("div", {}, el("h3", { text: p.nombre || "Sin nombre" }), el("p", { class: "ayuda", text: `#${I.numero(p.id)} · ${cuando(p.creado)}${p.ejemplo ? " · ejemplo" : ""}` })), el("b", { class: "ped-total", text: p.total ? plata(p.total) + (p.confirmar ? " +" : "") : "A confirmar" })),
      el("ul", { class: "ped-lineas" }, ...prod),
      el("p", { class: "ped-datos", text: p.entrega === "envio" ? `Envío a ${p.direccion || "domicilio"}` : "Retira en el local" }),
      p.nota ? el("p", { class: "ped-datos", text: `“${p.nota}”` }) : null,
      p.online || p.via !== "whatsapp" ? el("p", { class: "ped-datos ayuda", text: (p.online ? VIA[p.via] || "Pagó online" : "Pago online en proceso") + (p.ref ? ` · operación ${p.ref}` : "") }) : null,
      el("div", { class: "ped-controles" }, est, pago), accion,
      el("footer", {}, p.telefono ? el("span", { class: "ayuda", text: I.mostrarCel(p.telefono) }) : el("span"), borrar));
  }
  function pintar() {
    if (!sec) return;
    const q = busca.trim().toLowerCase().replace(/^#/, "");
    const vis = lista.filter(pasa[filtro]).filter((p) => !q || `${p.nombre} ${I.numero(p.id)} ${p.telefono}`.toLowerCase().includes(q));
    const abierto = sec.querySelector(".ped-msj")?.open;
    const bus = el("input", { type: "search", placeholder: "Buscar por nombre o número", "aria-label": "Buscar pedido", value: busca });
    bus.oninput = () => { busca = bus.value; pintar(); const n = sec.querySelector("input[type=search]"); n.focus(); n.setSelectionRange(busca.length, busca.length); };
    poner(sec, I.demo ? el("p", { class: "cob-demo", text: "Demo: hay 4 pedidos de ejemplo con números inventados. Hacé un pedido desde el catálogo en este mismo navegador y aparece acá." }) : null,
      el("div", { class: "ped-barra" }, el("div", { class: "ped-filtros", role: "group", "aria-label": "Filtrar pedidos" }, ...Object.entries(FILTROS).map(([k, t]) => el("button", { type: "button", "aria-pressed": String(k === filtro), onclick: () => { filtro = k; pintar(); } }, t, el("small", { text: ` ${lista.filter(pasa[k]).length}` })))),
        el("div", { class: "ped-bus" }, bus, el("button", { type: "button", class: "btn claro", onclick: (e) => ocupado(e.currentTarget, cargar), text: "Actualizar" }))),
      vis.length ? el("div", { class: "ped-lista" }, ...vis.map(tarjeta)) : el("p", { class: "ped-vacio", text: q ? "Ningún pedido coincide con la búsqueda." : filtro === "abiertos" ? "No hay pedidos pendientes. Los nuevos aparecen acá cuando el cliente toca “Enviar pedido”." : "No hay pedidos en esta lista." }),
      editorMensajes(abierto),
      el("p", { class: "ayuda", text: "Un pedido aparece acá cuando el cliente toca “Enviar pedido por WhatsApp” o paga online. Confirmá que el mensaje te haya llegado antes de prepararlo. Los pedidos se borran solos a los 90 días." }));
  }
  function editorMensajes(abierto) {
    const nombres = { recibido: "Pedido recibido", pago: "Pago recibido", preparando: "En preparación", camino: "En camino (envío)", listo: "Listo para retirar", entregado: "Entregado", cancelado: "Cancelado" };
    const t = {}; const g = el("button", { type: "button", class: "btn salvia", text: "Guardar mensajes" });
    const campos = Object.entries(nombres).map(([k, n]) => { t[k] = el("textarea", { rows: "3", maxlength: "600" }); t[k].value = msj[k]; return el("label", { class: "campo" }, el("span", { text: n }), t[k]); });
    g.onclick = () => ocupado(g, async () => { const m = Object.fromEntries(Object.entries(t).map(([k, x]) => [k, x.value.trim() || I.MENSAJES[k]])); await I.Pedidos.mensajes(m); msj = m; pintar(); avisar("Mensajes guardados ✓"); });
    return el("details", { class: "ped-msj", open: abierto ? "" : null }, el("summary", { text: "Editar los mensajes de aviso" }),
      el("p", { class: "ayuda", text: "Se completan solos: {nombre} {numero} {total} {direccion} {negocio} {local}" }), ...campos, g);
  }

  /* =========================================================
     IMAGEN PARA HISTORIAS
     ========================================================= */
  PA.herr.append(el("button", { type: "button", class: "btn claro", onclick: () => historias(), text: "Imagen para historias" }));
  const cargarImg = (src) => new Promise((ok, mal) => { const i = new Image(); if (/^https?:/.test(src) && !src.startsWith(location.origin)) i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => mal(new Error("No se pudo abrir la foto del producto.")); i.src = src; });
  // colores y letras del diseño elegido en el catálogo
  async function estiloTema() {
    const id = A().ajustes()?.tema || C.TEMA || "natural";
    if (/^[a-z]{3,20}$/.test(id) && id !== "natural" && !document.querySelector(`link[data-historia="${id}"]`)) {
      const l = el("link", { rel: "stylesheet", href: `css/tema-${id}.css`, "data-historia": id }); document.head.append(l);
      await new Promise((r) => { l.onload = l.onerror = r; setTimeout(r, 4000); });
    }
    const x = el("div", { "data-tema": id, hidden: "" }); document.body.append(x);
    const cs = getComputedStyle(x), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    const e = { fondo: v("--fondo", "#fffdf8"), tinta: v("--tinta", "#2c2f23"), fuerte: v("--oliva", "#71764e"), serif: v("--serif", "serif"), sans: v("--sans", "sans-serif") };
    x.remove();
    await Promise.all([document.fonts.load(`700 60px ${e.serif}`), document.fonts.load(`600 40px ${e.sans}`), document.fonts.load(`700 40px ${e.sans}`)]).catch(() => {});
    return e;
  }
  const claro = (hex) => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = hex; c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return (r * 299 + g * 587 + b * 114) / 1000 > 150; };
  function partir(g, txt, ancho, max) {
    const l = [""]; for (const p of txt.split(/\s+/)) { const t = l[l.length - 1] ? l[l.length - 1] + " " + p : p; if (g.measureText(t).width > ancho && l[l.length - 1]) l.push(p); else l[l.length - 1] = t; }
    if (l.length > max) { l.length = max; while (g.measureText(l[max - 1] + "…").width > ancho) l[max - 1] = l[max - 1].replace(/\s*\S+$/, ""); l[max - 1] += "…"; } return l;
  }
  async function dibujar(cv, p, formato, color) {
    const W = 1080, H = formato === "historia" ? 1920 : 1350, h = formato === "historia"; const e = await estiloTema();
    const fondo = color === "color" ? e.fuerte : e.fondo, tinta = color === "color" ? (claro(e.fuerte) ? "#1c1c1c" : "#ffffff") : e.tinta;
    const foto = await cargarImg((p.imagenes || [])[0] || "img/logo.jpg");
    let logo = null; try { logo = await cargarImg(A().ajustes()?.logo?.url || (typeof A().ajustes()?.logo === "string" && A().ajustes().logo) || "img/logo-circulo.png"); } catch {}
    cv.width = W; cv.height = H; const g = cv.getContext("2d");
    g.fillStyle = fondo; g.fillRect(0, 0, W, H); g.textAlign = "center"; g.textBaseline = "alphabetic";
    // en historias, los primeros y últimos 250 px los tapa la app
    let y = h ? 270 : 60;
    if (logo) { const lh = h ? 120 : 92, lw = Math.min(360, logo.width / logo.height * lh); g.drawImage(logo, (W - lw) / 2, y, lw, lw / (logo.width / logo.height)); y += lh + (h ? 44 : 30); }
    const lado = h ? 780 : 690, x = (W - lado) / 2, r = 36;
    g.save(); g.beginPath(); g.roundRect(x, y, lado, lado, r); g.clip(); g.fillStyle = "#fff"; g.fillRect(x, y, lado, lado);
    const k = Math.max(lado / foto.width, lado / foto.height); g.drawImage(foto, x + (lado - foto.width * k) / 2, y + (lado - foto.height * k) / 2, foto.width * k, foto.height * k); g.restore();
    if (tieneDescuento(p)) {
      const t = `${porcentaje(p)}% OFF`; g.font = `700 46px ${e.sans}`; const w = g.measureText(t).width + 56;
      g.fillStyle = color === "color" ? tinta : e.fuerte; g.beginPath(); g.roundRect(x + 28, y + 28, w, 82, 41); g.fill(); g.fillStyle = color === "color" ? fondo : (claro(e.fuerte) ? "#1c1c1c" : "#fff"); g.fillText(t, x + 28 + w / 2, y + 85);
    }
    y += lado + (h ? 100 : 80);
    g.fillStyle = tinta; let tam = 72, lin; do { g.font = `700 ${tam}px ${e.serif}`; lin = partir(g, p.titulo, 920, 9); tam -= 4; } while (lin.length > 2 && tam > 46); lin = partir(g, p.titulo, 920, 2);
    lin.forEach((l) => { g.fillText(l, W / 2, y); y += tam * 1.16; });
    const pf = precioFinal(p); y += h ? 34 : 14;
    if (pf > 0) {
      g.font = `700 78px ${e.sans}`; const a = plata(pf), wa = g.measureText(a).width; g.font = `600 42px ${e.sans}`; const b = tieneDescuento(p) ? plata(p.precio) : "", wb = b ? g.measureText(b).width + 26 : 0;
      let px = (W - wa - wb) / 2; g.textAlign = "left"; g.font = `700 78px ${e.sans}`; g.fillText(a, px, y + 26);
      if (b) { px += wa + 26; g.globalAlpha = .7; g.font = `600 42px ${e.sans}`; g.fillText(b, px, y + 22); g.fillRect(px - 4, y + 6, wb - 18, 4); g.globalAlpha = 1; }
      g.textAlign = "center"; y += 100;
    }
    if (!h) { g.font = `600 36px ${e.sans}`; g.fillText("Pedilo por WhatsApp desde el link de la bio", W / 2, H - 56); }
  }
  function historias(id) {
    const prods = A().productos().filter((p) => p.activo !== false); if (!prods.length) { avisar("Primero cargá un producto."); return; }
    const c = PA.hoja("capaHistoria", "Imagen para historias"); c.closest(".capa").classList.add("plan");
    const sel = el("select", {}, ...prods.map((p) => el("option", { value: p.id, text: p.titulo + (p.agotado ? " (agotado)" : "") }))); if (id) sel.value = id;
    const form = el("select", {}, el("option", { value: "historia", text: "Historia (vertical)" }), el("option", { value: "post", text: "Publicación (4:5)" }));
    const col = el("select", {}, el("option", { value: "claro", text: "Fondo de tu catálogo" }), el("option", { value: "color", text: "Color principal" }));
    const cv = el("canvas", { class: "hist-vista", role: "img", "aria-label": "Vista previa de la imagen" });
    const elegido = () => prods.find((p) => p.id === sel.value);
    let turno = Promise.resolve(); const pintarImg = () => { turno = turno.then(() => dibujar(cv, elegido(), form.value, col.value)).catch((e) => avisar(e.message)); return turno; };
    [sel, form, col].forEach((s) => { s.onchange = pintarImg; });
    const archivo = () => turno.then(() => new Promise((ok) => cv.toBlob((b) => ok(new File([b], `${form.value}-${sel.value}.jpg`, { type: "image/jpeg" })), "image/jpeg", .92)));
    const copiar = async () => { try { await navigator.clipboard.writeText(I.enlace(sel.value)); return true; } catch { return false; } };
    const bajar = async () => { const f = await archivo(), u = URL.createObjectURL(f), a = el("a", { href: u, download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
    const comp = el("button", { type: "button", class: "btn salvia ancho", text: "Compartir imagen" });
    comp.onclick = () => ocupado(comp, async () => { const f = await archivo(); try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== "AbortError") { await bajar(); avisar("Imagen descargada ✓"); } } });
    let puede = false; try { puede = !!navigator.canShare && navigator.canShare({ files: [new File([""], "a.jpg", { type: "image/jpeg" })] }); } catch {} comp.hidden = !puede;
    const link = el("input", { readonly: "", "aria-label": "Link del producto", value: I.enlace(sel.value) }); sel.addEventListener("change", () => { link.value = I.enlace(sel.value); });
    const bl = el("button", { type: "button", class: "btn claro", text: "Copiar link" }); bl.onclick = async () => { if (await copiar()) avisar("Link copiado ✓"); else { link.focus(); link.select(); avisar("Mantené apretado el link para copiarlo."); } };
    c.replaceChildren(el("div", { class: "hist" }, el("div", { class: "hist-marco" }, cv),
      el("div", {}, el("label", { class: "campo" }, el("span", { text: "Producto" }), sel), el("label", { class: "campo" }, el("span", { text: "Formato" }), form), el("label", { class: "campo" }, el("span", { text: "Fondo" }), col),
        el("div", { class: "campo" }, el("span", { text: "Link del producto" }), el("div", { class: "hist-link" }, link, bl)),
        comp, el("button", { type: "button", class: "btn claro ancho", onclick: (e) => ocupado(e.currentTarget, bajar), text: "Descargar imagen" }),
        el("ol", { class: "pro-pasos" }, el("li", {}, el("span", { text: "Copiá el link del producto." })), el("li", {}, el("span", { text: "Compartí o descargá la imagen y subila a tu historia." })), el("li", {}, el("span", { text: "En Instagram tocá stickers → Enlace, pegá el link y ubicalo debajo del precio." }))))));
    pintarImg();
  }

  /* =========================================================
     META ADS (plan Max)
     ========================================================= */
  if (!P.tiene("max")) return;
  const caja = el("div", { class: "cob-zona", "data-sec": "meta" }); $("panelAj").prepend(caja);
  const ext = (href, t) => el("a", { class: "btn claro", href, target: "_blank", rel: "noopener noreferrer", text: t });
  const paso = (...p) => el("li", {}, el("span", {}, ...p.map((x) => (Array.isArray(x) ? el("b", { text: x[0] }) : x))));
  let E = null;
  async function hacer(fn, ok) { E = await fn(); pintarMeta(); if (ok) avisar(ok); }
  function pintarMeta() {
    const m = E.meta, tk = !!(m && (I.demo ? m.token : m.fin));
    const px = el("input", { inputmode: "numeric", autocomplete: "off", placeholder: "Ej: 123456789012345", value: m?.pixel || "" });
    const clave = el("input", { type: "password", autocomplete: "off", spellcheck: "false", autocapitalize: "none", placeholder: tk ? `Guardada, termina en ••••${m.fin}` : "EAA…" });
    const prueba = el("input", { autocomplete: "off", autocapitalize: "characters", placeholder: "TEST12345", value: m?.prueba || "" });
    const g = el("button", { type: "button", class: "btn salvia", text: m ? "Guardar cambios" : "Probar y conectar" });
    g.onclick = () => ocupado(g, () => hacer(() => I.Meta.conectar({ pixel: px.value, token: clave.value, prueba: prueba.value.trim() }), "Meta conectado ✓"));
    const des = m ? el("button", { type: "button", class: "btn claro", text: "Desconectar" }) : null;
    if (des) des.onclick = () => { if (confirm("¿Desconectar Meta? Dejan de medirse tus anuncios.")) ocupado(des, () => hacer(() => I.Meta.desconectar(), "Meta desconectado")); };
    const prods = A().productos(), csv = I.Meta.csv(prods, I.base(), C.NOMBRE || "Tienda"), afuera = prods.filter((p) => p.activo !== false).length - csv.cantidad;
    const bajar = el("button", { type: "button", class: "btn claro", text: "Descargar archivo" });
    bajar.onclick = () => { const u = URL.createObjectURL(new Blob([csv.texto], { type: "text/csv" })), a = el("a", { href: u, download: "productos-meta.csv" }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
    const feed = E.feed || (I.demo ? I.base() + "api/productos.php" : ""), cf = el("button", { type: "button", class: "btn salvia", text: "Copiar link" }), inF = el("input", { readonly: "", value: feed, "aria-label": "Link de productos para Meta" });
    cf.onclick = async () => { try { await navigator.clipboard.writeText(feed); avisar("Link copiado ✓"); } catch { inF.focus(); inF.select(); } };
    poner(caja, I.demo ? el("p", { class: "cob-demo", text: "Demo: es una simulación. No se manda nada a Meta y la clave que pegues no se guarda. Para probar: píxel 123456789012345." }) : null,
      el("div", { class: "pro-card" },
        el("div", { class: "pro-card-cab" }, el("b", { text: "Medir tus anuncios" }), el("span", { class: m ? "pro-ok" : "pro-pend", text: m ? (tk ? "Píxel y compras" : "Solo píxel") : "Sin conectar" })),
        el("p", { class: "ayuda", text: "Así Meta sabe qué anuncios traen pedidos y le muestra tus publicidades a gente más parecida a la que te compra." }),
        el("ol", { class: "pro-pasos" },
          paso("Abrí el Administrador de eventos con la cuenta de tus anuncios."), paso("Elegí tu píxel (o creá uno en ", ["Conectar orígenes de datos → Web"], ") y copiá su ", ["identificador"], "."),
          paso("En ", ["Configuración → API de conversiones"], ", tocá ", ["Generar token de acceso"], " y copialo."), paso("Pegá los dos acá y tocá “Probar y conectar”.")),
        el("div", { class: "pro-fila" }, ext("https://business.facebook.com/events_manager2", "Abrir Administrador de eventos ↗")),
        el("label", { class: "campo" }, el("span", { text: "Identificador del píxel" }), px),
        el("label", { class: "campo" }, el("span", {}, "Clave de la API de conversiones ", el("small", { class: "ayuda", text: "(para confirmar las compras)" })), clave),
        el("details", { class: "pro-op" }, el("summary", {}, el("b", { text: "Modo de prueba" })), el("p", { class: "ayuda", text: "En “Probar eventos” Meta te da un código. Mientras esté cargado, las compras van a la prueba y no cuentan para tus campañas: borralo al terminar." }), el("label", { class: "campo" }, el("span", { text: "Código de prueba" }), prueba)),
        el("div", { class: "pro-fila" }, g, des),
        el("p", { class: "ayuda pro-nota", text: "La clave se guarda en el servidor privado y no se muestra en el catálogo." })),
      el("div", { class: "pro-card" },
        el("div", { class: "pro-card-cab" }, el("b", { text: "Qué se mide" }), I.demo && m ? el("span", { class: "pro-tag", text: "Simulado" }) : null), medidos(m, tk),
        el("p", { class: "ayuda pro-nota", text: "“Compra” es solo plata confirmada: pagos online, o los pedidos que marcás como pagados en la pestaña Pedidos. Si cobrás por transferencia, marcalos: así Meta aprende con ventas de verdad." })),
      el("div", { class: "pro-card" },
        el("div", { class: "pro-card-cab" }, el("b", { text: "Tus productos en Meta" }), el("span", { class: "pro-tag", text: `${csv.cantidad} productos` })),
        el("p", { class: "ayuda", text: "Sirve para los anuncios de catálogo: cada persona ve los productos que miró, con foto y precio actualizados." + (afuera > 0 ? ` ${afuera === 1 ? "Queda 1 afuera" : `Quedan ${afuera} afuera`} porque no tiene${afuera === 1 ? "" : "n"} precio o una foto publicada.` : "") }),
        el("ol", { class: "pro-pasos" }, paso("Entrá al Administrador de ventas y creá un catálogo de ", ["Comercio electrónico"], "."), paso("En ", ["Orígenes de datos"], " elegí ", ["Lista de datos → Usar una URL"], "."), paso("Pegá este link y elegí que se actualice ", ["todos los días"], "."), paso("Conectá tu píxel al catálogo, en ", ["Eventos"], ".")),
        el("div", { class: "hist-link" }, inF, cf),
        I.demo ? el("p", { class: "ayuda", text: "En la demo ese link no funciona: necesita el servidor. Podés descargar el archivo para ver cómo queda." }) : null,
        el("div", { class: "pro-fila" }, ext("https://business.facebook.com/commerce", "Abrir Administrador de ventas ↗"), bajar),
        el("p", { class: "ayuda pro-nota", text: "Etiquetar productos en publicaciones de Instagram no está disponible en Argentina. Los anuncios de catálogo sí se arman desde el Administrador de anuncios." })));
  }
  function medidos(m, tk) {
    const F = [["PageView", "Visitas"], ["ViewContent", "Productos vistos"], ["AddToCart", "Agregados al pedido"], ["InitiateCheckout", "Abrieron el pedido"], ["Lead", "Pedidos enviados por WhatsApp"], ["Purchase", "Compras confirmadas"]];
    const ev = I.demo ? I.Meta.eventos() : [];
    return el("ul", { class: "meta-ev" }, ...F.map(([k, t]) => { const n = ev.filter((x) => x.nombre === k), v = n.reduce((s, x) => s + (k === "Purchase" ? x.valor || 0 : 0), 0);
      return el("li", { class: m ? "on" : "" }, el("span", { text: t }), el("small", { text: k }), el("b", { text: !m ? "—" : I.demo ? `${n.length}${v ? " · " + plata(v) : ""}` : k === "Purchase" && !tk ? "solo online" : "activo" })); }));
  }
  const cargarMeta = async () => { try { E = await I.Meta.estado(); pintarMeta(); } catch (e) { poner(caja, el("p", { class: "aj-bloqueado", text: e.message })); } };
  document.addEventListener("ey:panel", cargarMeta); if (abierto()) cargarMeta();
  $("tabAj").addEventListener("click", () => { if (E && I.demo) cargarMeta(); });
})();
