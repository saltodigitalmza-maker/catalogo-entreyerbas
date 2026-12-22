{
  const { plata, soloDigitos, el, sinPrecio, agotado, puntaje, armarMensaje } = window.Util;
  // Precios: un plan (por ejemplo, revendedores del Plan Max) puede reemplazarlos con window.PreciosPlan.
  const precio = (fn) => (p) => ((window.PreciosPlan && window.PreciosPlan[fn]) || window.Util[fn])(p);
  const precioFinal = precio("precioFinal"), tieneDescuento = precio("tieneDescuento"), porcentaje = precio("porcentaje"), ahorro = precio("ahorro");
  const emitir = (tipo, detalle) => { try { document.dispatchEvent(new CustomEvent("ey:" + tipo, { detail: detalle })); } catch {} };
  const $ = (id) => document.getElementById(id);
  const K_CARRITO = "ey_carrito_v1";

  let productos = [];
  let ajustes = { whatsapp: (window.CONFIG || {}).WHATSAPP };
  let filtro = { texto: "", cats: new Set() }; // cats vacío = todas; OFERTA = categoría "Yerbas en oferta"
  const MAX_ELEGIDAS = 8;
  let carrito = leerCarrito();
  let actual = null, cantDet = 1;

  /* ---------- carrito en el navegador del cliente ---------- */
  function leerCarrito() { try { return JSON.parse(localStorage.getItem(K_CARRITO)) || []; } catch { return []; } }
  function guardarCarrito() { try { localStorage.setItem(K_CARRITO, JSON.stringify(carrito)); } catch {} pintarCarrito(); }
  const prod = (id) => productos.find((p) => p.id === id);
  const lineas = () => carrito.map((c) => ({ ...c, p: prod(c.id) })).filter((c) => c.p && !agotado(c.p));

  function agregar(id, cant = 1) {
    if (agotado(prod(id))) { avisar("Ese producto está agotado por el momento"); return; }
    const l = carrito.find((c) => c.id === id);
    if (l) l.cant += cant; else carrito.push({ id, cant });
    guardarCarrito();
    emitir("agregado", { id, cant });
    avisar(`Agregado: ${prod(id)?.titulo || "producto"}`);
  }

  /* ---------- avisos ---------- */
  let tAviso;
  function avisar(txt) { const a = $("aviso"); a.textContent = txt; a.classList.add("ver"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("ver"), 2200); }

  /* ---------- tarjetas ---------- */
  function bloquePrecio(p) {
    if (sinPrecio(p)) return el("div", { class: "precio" }, el("span", { class: "final consultar", text: "Consultar precio" }));
    const caja = el("div", { class: "precio" }, el("span", { class: "final", text: plata(precioFinal(p)) }));
    if (tieneDescuento(p)) caja.append(el("s", { text: plata(p.precio) }));
    return caja;
  }
  function insignia(p) {
    if (agotado(p)) return el("div", { class: "cinta-agotado", text: "Agotado" });
    if (!tieneDescuento(p)) return null;
    return el("div", { class: "insignia", "aria-label": `${porcentaje(p)} por ciento de descuento` }, el("b", { text: `-${porcentaje(p)}%` }), el("small", { text: "OFF" }));
  }
  const flechaSvg = (d) => { const ns = "http://www.w3.org/2000/svg"; const sv = document.createElementNS(ns, "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("fill", "none"); sv.setAttribute("stroke", "currentColor"); sv.setAttribute("stroke-width", "2.2"); const pa = document.createElementNS(ns, "path"); pa.setAttribute("d", d); sv.append(pa); return sv; };
  function fotoTarjeta(p) {
    const fotos = p.imagenes || [];
    const caja = el("div", { class: "foto" });
    if (!fotos.length) { caja.append(insignia(p) || ""); return caja; }
    const pista = el("div", { class: "pista", "aria-label": fotos.length > 1 ? `${fotos.length} fotos, deslizá para ver más` : null },
      ...fotos.map((u, i) => el("img", { src: u, alt: i ? `${p.titulo}, foto ${i + 1}` : p.titulo, loading: "lazy", draggable: "false" })));
    caja.append(pista);
    if (fotos.length > 1) {
      const puntos = el("div", { class: "puntos", "aria-hidden": "true" }, ...fotos.map((_, i) => el("i", { class: i ? "" : "activo" })));
      const idx = () => Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
      const ir = (d) => { const n = fotos.length; const i = (idx() + d + n) % n; pista.scrollTo({ left: i * pista.clientWidth, behavior: "smooth" }); };
      pista.addEventListener("scroll", () => { const i = idx(); [...puntos.children].forEach((d, k) => d.classList.toggle("activo", k === i)); }, { passive: true });
      caja.append(puntos,
        el("button", { class: "mini ant", type: "button", "aria-label": "Foto anterior", onclick: (e) => { e.stopPropagation(); ir(-1); } }, flechaSvg("M15 6l-6 6 6 6")),
        el("button", { class: "mini sig", type: "button", "aria-label": "Foto siguiente", onclick: (e) => { e.stopPropagation(); ir(1); } }, flechaSvg("M9 6l6 6-6 6")));
    }
    const ins = insignia(p); if (ins) caja.append(ins);
    if (p.estrella && !agotado(p)) caja.append(el("span", { class: "cinta-nuevo", text: "Nuevo" }));
    return caja;
  }
  function tarjeta(p) {
    const sinStock = agotado(p);
    const t = el("article", { class: "tarjeta" + (sinStock ? " agotada" : ""), tabindex: "0", "aria-label": sinStock ? `${p.titulo} (agotado)` : p.titulo },
      fotoTarjeta(p),
      el("div", { class: "texto" }, el("h3", { text: p.titulo }), el("p", { text: (p.descripcion || "").split("\n")[0] })),
      el("div", { class: "valor" }, bloquePrecio(p), tieneDescuento(p) && !sinStock ? el("span", { class: "ahorro", text: `Ahorrás ${plata(ahorro(p))}` }) : null),
      sinStock ? el("button", { class: "btn claro", type: "button", text: "Agotado", disabled: "", "aria-disabled": "true" })
        : el("button", { class: "btn claro", type: "button", text: "Agregar", onclick: (e) => { e.stopPropagation(); agregar(p.id); } })
    );
    t.addEventListener("click", () => abrirProducto(p.id));
    t.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === t) abrirProducto(p.id); });
    return t;
  }

  /* ---------- orden que aprende de los pedidos ---------- */
  const automatico = () => ajustes.orden_automatico !== false;
  function ordenar(lista) {
    return [...lista].sort((a, b) => (agotado(a) - agotado(b)) || (automatico() ? puntaje(b) - puntaje(a) : 0) || (a.orden ?? 0) - (b.orden ?? 0));
  }
  // Más elegidas: las marcadas por la tienda + las más pedidas, ordenadas por cuánto se piden.
  function masElegidas() {
    const conStock = productos.filter((p) => !agotado(p));
    const marcadas = conStock.filter((p) => p.destacado);
    const pedidas = automatico() ? ordenar(conStock.filter((p) => !p.destacado && puntaje(p) > 0)) : [];
    return ordenar([...marcadas, ...pedidas.slice(0, Math.max(0, MAX_ELEGIDAS - marcadas.length))]).slice(0, Math.max(MAX_ELEGIDAS, marcadas.length));
  }

  /* ---------- categorías (filtro) ---------- */
  // Orden y explicación de cada categoría: Ajustes (plan Max) o config.js; las demás van después, por nombre.
  const infoCat = () => Util.infoCategorias(ajustes);
  const posCat = (c) => { const i = infoCat().findIndex((x) => x.nombre === c); return i < 0 ? 999 : i; };
  const detalleCat = (c) => (infoCat().find((x) => x.nombre === c) || {}).detalle || "";
  function categorias() { return [...new Set(productos.map((p) => p.categoria).filter(Boolean))].sort((a, b) => posCat(a) - posCat(b) || a.localeCompare(b, "es")); }
  const OFERTA = "__oferta";
  const nombreOferta = () => Util.secciones(ajustes).ofertas.titulo || "Yerbas en oferta";
  const nombreCat = (c) => (c === OFERTA ? nombreOferta() : c);
  // en la categoría de ofertas: los marcados "En ofertas"; si no hay ninguno, los que tienen descuento
  function enOferta() {
    if (Util.secciones(ajustes).ofertas.activo === false) return new Set();
    const visibles = productos.filter((p) => p.activo !== false);
    const marcadas = visibles.filter((p) => p.oferta);
    return new Set((marcadas.length ? marcadas : visibles.filter(tieneDescuento)).map((p) => p.id));
  }
  const estaEn = (p, c, ofs) => (c === OFERTA ? ofs.has(p.id) : p.categoria === c);
  const pasaFiltro = (p, ofs) => !filtro.cats.size || [...filtro.cats].some((c) => estaEn(p, c, ofs));
  const textoCats = (cats) => { const l = [...cats].map(nombreCat); return !l.length ? "" : l.length === 1 ? l[0] : l.length === 2 ? `${l[0]} y ${l[1]}` : `${l.length} categorías`; };
  let selCats = new Set(); // lo marcado en la hoja, antes de tocar "Ver productos"
  function pintarCategorias() {
    const ofs = enOferta();
    const cats = [...(ofs.size ? [OFERTA] : []), ...categorias()];
    const cuenta = (c) => productos.filter((p) => estaEn(p, c, ofs)).length;
    $("listaCat").replaceChildren(...cats.map((c) => el("button", { class: "opcion-cat" + (c === OFERTA ? " oferta" : ""), type: "button", role: "checkbox", "aria-checked": String(selCats.has(c)),
      onclick: () => { selCats.has(c) ? selCats.delete(c) : selCats.add(c); pintarCategorias(); } },
      el("i"), c === OFERTA ? el("span", { class: "pct", text: "%", "aria-hidden": "true" }) : null, el("span", { text: nombreCat(c) }), el("small", { text: String(cuenta(c)) }))));
    const n = productos.filter((p) => !selCats.size || [...selCats].some((c) => estaEn(p, c, ofs))).length;
    $("catVer").textContent = selCats.size ? `Ver ${n} ${n === 1 ? "producto" : "productos"}` : "Ver todos los productos";
    $("catLimpiar").hidden = !selCats.size;
    const activa = filtro.cats.size > 0;
    $("catActual").textContent = activa ? textoCats(filtro.cats) : "Categorías";
    $("btnCategorias").classList.toggle("activo", activa);
    $("btnCategorias").setAttribute("aria-label", activa ? `Categorías: ${textoCats(filtro.cats)}. Cambiar` : "Elegir categorías");
    pintarChips(ofs, cats);
  }
  // Categorías rápidas en fila (las muestran los temas que las usan; con CSS se ocultan en los demás)
  function pintarChips(ofs, cats) {
    const caja = document.getElementById("chipsCat"); if (!caja) return;
    const uno = filtro.cats.size === 1 ? [...filtro.cats][0] : null;
    const chip = (c, txt) => el("button", { class: "chip" + (c === OFERTA ? " oferta" : ""), type: "button", "aria-pressed": String(c === null ? !filtro.cats.size : uno === c),
      onclick: () => { filtro.cats = c === null ? new Set() : new Set([c]); selCats = new Set(filtro.cats); pintarCategorias(); pintarLista(); } }, txt);
    caja.replaceChildren(chip(null, "Todo"), ...cats.map((c) => chip(c, nombreCat(c))));
    const act = caja.querySelector('[aria-pressed="true"]'); if (act && act.scrollIntoView && caja.scrollWidth > caja.clientWidth) caja.scrollTo({ left: Math.max(0, act.offsetLeft - 18), behavior: "smooth" });
  }
  $("btnCategorias").onclick = () => { selCats = new Set(filtro.cats); pintarCategorias(); abrir("capaCategorias"); };
  $("catLimpiar").onclick = () => { selCats.clear(); pintarCategorias(); };
  $("catVer").onclick = () => { filtro.cats = new Set(selCats); cerrar("capaCategorias"); pintarCategorias(); pintarLista(); document.getElementById("tituloLista").scrollIntoView({ behavior: "smooth", block: "start" }); };
  $("btnLimpiar").onclick = () => { filtro.cats.clear(); selCats.clear(); pintarCategorias(); pintarLista(); };

  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function pintarLista() {
    const q = norm(filtro.texto);
    // El producto estrella (ej.: Box Descubrimiento) va siempre primero en la lista.
    const primero = (x) => (x.estrella && !agotado(x) ? 1 : 0);
    const ofs = enOferta();
    const lista = ordenar(productos.filter((p) => pasaFiltro(p, ofs) && (!q || norm(`${p.titulo} ${p.descripcion} ${p.categoria}`).includes(q)))).sort((a, b) => primero(b) - primero(a));
    $("tituloLista").textContent = q ? "Resultados" : filtro.cats.size ? textoCats(filtro.cats) : "Todos los productos";
    $("btnLimpiar").hidden = !filtro.cats.size;
    const unica = filtro.cats.size === 1 ? [...filtro.cats][0] : "";
    const det = !q && unica ? (unica === OFERTA ? "Productos con precio especial por tiempo limitado" : detalleCat(unica)) : "";
    $("detalleCat").hidden = !det; $("detalleCat").textContent = det;
    pintarElegir();
    $("grilla").replaceChildren(...(lista.length ? lista.map(tarjeta) : [el("p", { class: "vacio", text: productos.length ? "No encontramos productos con esa búsqueda." : "Pronto vas a ver los productos acá." })]));
    const dest = masElegidas();
    $("secDestacados").hidden = !dest.length || !!q;
    $("destacados").replaceChildren(...dest.map(tarjeta));
    $("destacados").scrollLeft = 0;
    requestAnimationFrame(moverRiel);
  }

  /* barra minimalista que indica que "Más elegidas" se desliza */
  function moverRiel() {
    const c = $("destacados"), sobra = c.scrollWidth - c.clientWidth;
    $("riel").hidden = sobra < 4 || $("secDestacados").hidden;
    if ($("riel").hidden) { $("carAnt").disabled = $("carSig").disabled = true; return; }
    const ancho = (c.clientWidth / c.scrollWidth) * 100;
    $("rielBarra").style.width = ancho + "%";
    $("rielBarra").style.left = (c.scrollLeft / sobra) * (100 - ancho) + "%";
    $("carAnt").disabled = c.scrollLeft < 4;
    $("carSig").disabled = c.scrollLeft > sobra - 4;
  }
  $("destacados").addEventListener("scroll", moverRiel, { passive: true });
  // Flechas (computadora): avanzan de a una "página" de tarjetas.
  const pagina = (dir) => { const c = $("destacados"); const gap = parseFloat(getComputedStyle(c).columnGap) || 0; c.scrollBy({ left: dir * (c.clientWidth + gap), behavior: "smooth" }); };
  $("carAnt").onclick = () => pagina(-1);
  $("carSig").onclick = () => pagina(1);
  $("destacados").addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); pagina(1); } if (e.key === "ArrowLeft") { e.preventDefault(); pagina(-1); } });
  // La barra también se puede tocar o arrastrar para moverse.
  let arrastrandoRiel = false;
  const irDesdeRiel = (x) => { const r = $("riel").getBoundingClientRect(), c = $("destacados"); const f = Math.min(1, Math.max(0, (x - r.left) / r.width)); c.scrollTo({ left: f * (c.scrollWidth - c.clientWidth), behavior: arrastrandoRiel ? "auto" : "smooth" }); };
  $("riel").addEventListener("pointerdown", (e) => { arrastrandoRiel = true; $("riel").setPointerCapture(e.pointerId); $("destacados").style.scrollBehavior = "auto"; irDesdeRiel(e.clientX); });
  $("riel").addEventListener("pointermove", (e) => { if (arrastrandoRiel) irDesdeRiel(e.clientX); });
  const soltarRiel = () => { arrastrandoRiel = false; $("destacados").style.scrollBehavior = ""; };
  $("riel").addEventListener("pointerup", soltarRiel); $("riel").addEventListener("pointercancel", soltarRiel);
  const obsRiel = new ResizeObserver(moverRiel); obsRiel.observe($("destacados"));


  /* ---------- producto estrella: ventana al entrar ---------- */
  const TEST = (window.CONFIG || {}).TEST;
  const estrella = () => productos.find((p) => p.estrella && !agotado(p));
  const fotoDe = (p) => (p.imagenes || [])[0] || "img/logo.jpg";
  const K_PROMO = "ey_promo_vista";
  // "Una orgánica suave: amable…" → "Una orgánica suave" (las 4 primeras viñetas con dos puntos)
  const queTrae = (p) => (p.descripcion || "").split("\n").map((l) => l.trim()).filter((l) => /^[•\-*]\s*.+:/.test(l))
    .map((l) => l.replace(/^[•\-*]\s*/, "").split(":")[0].trim()).slice(0, 4);
  function pintarPromo(p) {
    const [titulo, ...resto] = p.titulo.split(":"), lema = resto.join(":").trim();
    $("promoFoto").src = fotoDe(p);
    $("promoTitulo").textContent = titulo.trim();
    $("promoLema").textContent = lema; $("promoLema").hidden = !lema;
    const items = queTrae(p);
    $("promoTrae").hidden = items.length < 2;
    $("promoTrae").replaceChildren(...items.map((t, i) => el("li", {}, el("span", { text: String(i + 1).padStart(2, "0") }), t)));
    const fin = precioFinal(p);
    $("promoPrecio").replaceChildren(...(sinPrecio(p) ? [el("b", { text: "Consultar precio" })] : [
      el("b", { text: plata(fin) }),
      tieneDescuento(p) ? el("s", { text: plata(p.precio) }) : null,
      tieneDescuento(p) ? el("em", { text: `−${porcentaje(p)}%` }) : null].filter(Boolean)));
    $("promoAgregar").onclick = () => { cerrar("capaPromo"); agregar(p.id); };
    $("promoVer").onclick = () => { cerrar("capaPromo"); abrirProducto(p.id); };
  }
  function mostrarPromo() {
    const p = estrella(); if (!p) return;
    try { if (sessionStorage.getItem(K_PROMO)) return; sessionStorage.setItem(K_PROMO, "1"); } catch {}
    if (location.hash.startsWith("#producto-") || document.querySelector(".capa.abierta")) return;
    pintarPromo(p); abrir("capaPromo"); setTimeout(() => document.querySelector(".tarjeta-promo").focus({ preventScroll: true }), 120); emitir("vista", { id: p.id, origen: "ventana" });
  }

  /* ---------- test "Encontrá tu yerba ideal" ---------- */
  let test = { paso: -1, resp: [] }; // paso -1: sin empezar · 0..n-1: preguntando · n: resultado
  const NOMBRES_PASO = ((window.CONFIG || {}).TEST || {}).nombresPasos || ["Tu mate", "Sensación", "¿Qué tomás hoy?"];
  // Puntaje: cada paso suma su peso si el producto tiene la primera etiqueta de la opción
  // elegida, y la mitad si tiene alguna de las otras.
  function puntajeTest(p) {
    const tags = new Set(p.perfil || []); let pts = 0; const motivos = [];
    test.resp.forEach((r, i) => {
      const paso = TEST.pasos[i], op = paso.opciones[r]; if (!op) return;
      const [pri, ...resto] = op.etiquetas || [];
      if (tags.has(pri)) { pts += paso.peso || 1; motivos.push(pri); }
      else { const otra = resto.find((t) => tags.has(t)); if (otra) { pts += (paso.peso || 1) / 2; motivos.push(otra); } }
    });
    return { pts, motivos: [...new Set(motivos)] };
  }
  function recomendar() {
    return productos.filter((p) => !agotado(p) && (p.perfil || []).length).map((p) => ({ p, ...puntajeTest(p) }))
      .sort((a, b) => b.pts - a.pts || puntaje(b.p) - puntaje(a.p) || (a.p.orden ?? 0) - (b.p.orden ?? 0));
  }
  const razonDe = (id) => ((TEST.etiquetas || []).find((e) => e.id === id) || {}).razon;
  function ruta(actual) {
    const n = TEST.pasos.length;
    return el("ol", { class: "ruta", "aria-label": actual < n ? `Paso ${actual + 1} de ${n}` : "Test completo" },
      ...TEST.pasos.map((_, i) => el("li", { class: i < actual ? "hecho" : i === actual ? "ahora" : "" },
        el("i", { text: i < actual ? "✓" : String(i + 1) }), el("span", { text: NOMBRES_PASO[i] || `Paso ${i + 1}` }))));
  }
  function irA(paso) { test.paso = paso; pintarTest(); enfocarTest(); }
  function pintarTest() {
    const caja = $("test");
    caja.hidden = !TEST || Util.secciones(ajustes).test.activo === false || !productos.some((p) => (p.perfil || []).length);
    if (caja.hidden) return;
    const n = TEST.pasos.length;
    if (test.paso < 0) {
      const tx = Util.secciones(ajustes).test;
      caja.replaceChildren(
        tx.etiqueta ? el("span", { class: "novedad", text: tx.etiqueta }) : null,
        el("h2", { text: tx.titulo }), tx.subtitulo ? el("p", { class: "sub", text: tx.subtitulo }) : null,
        el("ol", { class: "pasos-ini", "aria-label": "Los 3 pasos" }, ...TEST.pasos.map((paso, i) => el("li", {},
          el("i", { text: String(i + 1) }), el("b", { text: NOMBRES_PASO[i] || `Paso ${i + 1}` }), el("span", { text: paso.pregunta })))),
        el("button", { class: "btn cta", type: "button", text: tx.boton || "Empezar", onclick: () => { test = { paso: 0, resp: [] }; irA(0); emitir("test", { etapa: "inicio" }); } }),
        tx.nota ? el("span", { class: "nota", text: tx.nota }) : null);
      return;
    }
    if (test.paso < n) {
      const paso = TEST.pasos[test.paso];
      caja.replaceChildren(
        ruta(test.paso),
        el("h3", { text: paso.pregunta }),
        el("div", { class: "opciones-t", role: "group", "aria-label": paso.pregunta }, ...paso.opciones.map((op, i) =>
          el("button", { class: "op", type: "button", "aria-pressed": String(test.resp[test.paso] === i), onclick: () => {
            test.resp[test.paso] = i; irA(test.paso + 1);
            if (test.paso === n) emitir("test", { etapa: "resultado", respuestas: [...test.resp], id: recomendar()[0]?.p.id });
          } }, el("b", { text: "ABCDEF"[i] }), el("span", { text: op.texto })))),
        el("button", { class: "enlace volver", type: "button", text: test.paso ? "← Volver al paso anterior" : "Cancelar", onclick: () => irA(test.paso ? test.paso - 1 : -1) }));
      return;
    }
    const lista = recomendar(), mejor = lista[0];
    if (!mejor) { test = { paso: -1, resp: [] }; return pintarTest(); }
    const otras = lista.slice(1, 4).filter((x) => x.pts > 0);
    const box = estrella(), p = mejor.p;
    const foto = el("div", { class: "foto", role: "button", tabindex: "0", "aria-label": `Ver ${p.titulo}` }, el("img", { src: fotoDe(p), alt: "" }));
    foto.onclick = () => abrirProducto(p.id); foto.onkeydown = (e) => { if (e.key === "Enter") abrirProducto(p.id); };
    caja.replaceChildren(
      ruta(n),
      el("span", { class: "novedad", text: ((window.CONFIG || {}).TEST || {}).etiquetaResultado || "Tu yerba ideal" }),
      el("h3", { text: "Te recomendamos" }),
      el("article", { class: "ganadora" }, foto, el("h4", { text: p.titulo }), bloquePrecio(p),
        mejor.motivos.length ? el("ul", { class: "razones", "aria-label": "Por qué te la recomendamos" }, ...mejor.motivos.slice(0, 3).map(razonDe).filter(Boolean).map((t) => el("li", { text: t }))) : null,
        el("div", { class: "acciones-t" },
          el("button", { class: "btn ancho", type: "button", text: "Agregar al pedido", onclick: () => agregar(p.id) }),
          el("button", { class: "enlace", type: "button", text: "Ver detalle", onclick: () => abrirProducto(p.id) }))),
      otras.length ? el("div", { class: "otras" }, el("h5", { text: "También te pueden gustar" }), ...otras.map(({ p: o }) => {
        const fila = el("div", { class: "otra", role: "button", tabindex: "0", "aria-label": `Ver ${o.titulo}` },
          el("img", { src: fotoDe(o), alt: "" }),
          el("span", { class: "nom", text: o.titulo }),
          el("span", { class: "pr" }, el("b", { text: sinPrecio(o) ? "Consultar" : plata(precioFinal(o)) }), tieneDescuento(o) ? el("s", { text: plata(o.precio) }) : null),
          el("button", { class: "mas", type: "button", text: "+", "aria-label": `Agregar ${o.titulo}`, onclick: (e) => { e.stopPropagation(); agregar(o.id); } }));
        fila.onclick = () => abrirProducto(o.id); fila.onkeydown = (e) => { if (e.key === "Enter" && e.target === fila) abrirProducto(o.id); };
        return fila;
      })) : null,
      el("div", { class: "pie-res" },
        box && box.id !== p.id ? el("button", { class: "enlace", type: "button", text: `¿Todavía dudás? Probá el ${box.titulo.split(":")[0].trim()}`, onclick: () => abrirProducto(box.id) }) : null,
        el("button", { class: "enlace", type: "button", text: "Hacer el test de nuevo", onclick: () => { test = { paso: 0, resp: [] }; irA(0); } })));
  }
  function enfocarTest() {
    const c = $("test"), r = c.getBoundingClientRect();
    if (r.top < 70 || r.top > innerHeight * 0.45) c.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => (c.querySelector(".op, .ganadora .btn, .cta") || c).focus?.({ preventScroll: true }), 80);
  }
  function pintarElegir() {
    pintarTest();
    $("elegir").hidden = $("test").hidden;
    if (!$("capaPromo").classList.contains("abierta")) return;
    const p = estrella(); if (p) pintarPromo(p); // precios al día (p. ej. revendedor en el plan Max)
  }

  /* ---------- portadas (se deslizan; hasta 5, cargadas en Ajustes) ---------- */
  function pintarPortadas() {
    const lista = Util.portadas(ajustes), pista = $("portadaPista"), caja = $("portada");
    caja.hidden = !lista.length; if (!lista.length) return;
    pista.replaceChildren(...lista.map((x, i) => {
      const pic = el("picture", { class: x.escritorio && x.movil ? "" : x.movil ? "solo-movil" : "", "aria-roledescription": "portada", "aria-label": `${i + 1} de ${lista.length}` });
      if (x.escritorio && x.movil) pic.append(el("source", { media: "(min-width:760px)", srcset: x.escritorio }));
      pic.append(el("img", { src: x.movil || x.escritorio, alt: i ? "" : (ajustes.nombre || (window.CONFIG || {}).NOMBRE || "Portada"), loading: i ? "lazy" : "eager", fetchpriority: i ? "low" : "high", draggable: "false" }));
      return pic;
    }));
    const varias = lista.length > 1;
    ["portadaAnt", "portadaSig"].forEach((id) => { $(id).hidden = !varias; });
    $("portadaPuntos").hidden = !varias;
    if (!varias) return;
    const puntos = lista.map((_, i) => el("button", { type: "button", role: "tab", "aria-label": `Portada ${i + 1}`, "aria-selected": String(i === 0), onclick: () => { ir(i); parar(); } }));
    $("portadaPuntos").replaceChildren(...puntos);
    const actual = () => Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
    const ir = (i) => pista.scrollTo({ left: ((i + lista.length) % lista.length) * pista.clientWidth, behavior: "smooth" });
    pista.addEventListener("scroll", () => { const a = actual(); puntos.forEach((b, i) => b.setAttribute("aria-selected", String(i === a))); }, { passive: true });
    $("portadaAnt").onclick = () => { ir(actual() - 1); parar(); };
    $("portadaSig").onclick = () => { ir(actual() + 1); parar(); };
    // pasa sola cada 5 s hasta que el cliente la toca; no se mueve si prefiere menos movimiento o si la pestaña no se ve
    let reloj = null;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const parar = () => { clearInterval(reloj); reloj = null; };
    if (!quieto) reloj = setInterval(() => { if (!document.hidden && !document.querySelector(".capa.abierta")) ir(actual() + 1); }, 5000);
    ["pointerdown", "wheel", "keydown", "focusin"].forEach((ev) => caja.addEventListener(ev, parar, { passive: true, once: true }));
  }
  /* ---------- detalle ---------- */
  function abrirProducto(id, desdeHash) {
    const p = prod(id); if (!p) return;
    actual = p; cantDet = 1; $("detCant").textContent = "1";
    emitir("vista", { id: p.id });
    $("detCat").textContent = p.categoria || "";
    $("detTitulo").textContent = p.titulo;
    const pr = el("div", {}, bloquePrecio(p));
    if (tieneDescuento(p) && !agotado(p)) pr.append(el("div", { class: "ahorro", text: `${porcentaje(p)}% de descuento · ahorrás ${plata(ahorro(p))}` }));
    if (agotado(p)) pr.append(el("div", { class: "aviso-agotado", text: "Agotado por el momento" }));
    $("detPrecio").replaceChildren(pr);
    $("detAgregar").disabled = agotado(p);
    $("detAgregar").textContent = agotado(p) ? "Agotado" : "Agregar al pedido";
    $("detCantidad").hidden = agotado(p);
    $("detDesc").textContent = p.descripcion || "";
    const fotos = (p.imagenes || []).length ? p.imagenes : [];
    $("detPista").replaceChildren(...fotos.map((u, i) => el("img", { src: u, alt: `${p.titulo}, foto ${i + 1}` })));
    $("detPuntos").replaceChildren(...(fotos.length > 1 ? fotos.map((_, i) => el("i", { class: i ? "" : "activo" })) : []));
    $("detMinis").replaceChildren(...(fotos.length > 1 ? fotos.map((u, i) => el("button", { type: "button", "aria-label": `Ver foto ${i + 1}`, "aria-current": String(!i), onclick: () => irFoto(i) }, el("img", { src: u, alt: "" }))) : []));
    $("detMinis").hidden = fotos.length < 2;
    $("detAnt").hidden = $("detSig").hidden = fotos.length < 2;
    $("detPista").scrollLeft = 0;
    const link = enlaceProducto(p);
    $("detCompartir").href = "https://wa.me/?text=" + encodeURIComponent(`Mirá esto en ${(window.CONFIG || {}).NOMBRE || "Entre Yerbas"} ${(window.CONFIG || {}).EMOJI || "🧉"}\n${p.titulo} — ${plata(precioFinal(p))}${tieneDescuento(p) ? ` (${porcentaje(p)}% OFF)` : ""}\n${link}`);
    abrir("capaProducto");
    if (!desdeHash) try { history.replaceState(null, "", "#producto-" + p.id); } catch {}
  }
  function enlaceProducto(p) { return location.href.split("#")[0] + "#producto-" + p.id; }
  function fotoActual() { const pi = $("detPista"); return Math.round(pi.scrollLeft / Math.max(1, pi.clientWidth)); }
  function irFoto(i) { const pi = $("detPista"); const n = pi.children.length; i = (i + n) % n; pi.scrollTo({ left: i * pi.clientWidth, behavior: "smooth" }); }
  $("detPista").addEventListener("scroll", () => {
    const i = fotoActual();
    [...$("detPuntos").children].forEach((d, k) => d.classList.toggle("activo", k === i));
    [...$("detMinis").children].forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
  }, { passive: true });
  $("detAnt").onclick = () => irFoto(fotoActual() - 1);
  $("detSig").onclick = () => irFoto(fotoActual() + 1);
  $("detMenos").onclick = () => { cantDet = Math.max(1, cantDet - 1); $("detCant").textContent = cantDet; };
  $("detMas").onclick = () => { cantDet = Math.min(99, cantDet + 1); $("detCant").textContent = cantDet; };
  $("detAgregar").onclick = () => { if (actual) { agregar(actual.id, cantDet); cerrar("capaProducto"); } };

  /* ---------- capas ---------- */
  let ultimoFoco = null;
  function abrir(id) { ultimoFoco = document.activeElement; const c = $(id); c.classList.add("abierta"); document.body.style.overflow = "hidden"; setTimeout(() => c.querySelector("[data-cerrar]")?.focus(), 50); }
  function cerrar(id) {
    $(id).classList.remove("abierta");
    if (!document.querySelector(".capa.abierta")) document.body.style.overflow = "";
    if (id === "capaProducto" && location.hash.startsWith("#producto-")) try { history.replaceState(null, "", location.href.split("#")[0]); } catch {}
    ultimoFoco?.focus?.();
  }
  document.querySelectorAll(".capa").forEach((c) => {
    c.addEventListener("click", (e) => { if (e.target === c || e.target.closest("[data-cerrar]")) cerrar(c.id); });
  });
  document.addEventListener("keydown", (e) => {
    const abierta = document.querySelector(".capa.abierta");
    if (e.key === "Escape" && abierta) cerrar(abierta.id);
    if (abierta?.id === "capaProducto" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) irFoto(fotoActual() + (e.key === "ArrowLeft" ? -1 : 1));
  });

  /* ---------- pedido ---------- */
  function pintarCarrito() {
    const ls = lineas();
    const unidades = ls.reduce((s, l) => s + l.cant, 0);
    const total = ls.reduce((s, l) => s + precioFinal(l.p) * l.cant, 0);
    const ahorroTot = ls.reduce((s, l) => s + ahorro(l.p) * l.cant, 0);
    $("contador").textContent = unidades; $("contador").classList.toggle("oculto", !unidades);
    $("flotante").classList.toggle("ver", unidades > 0 && !document.querySelector(".capa.abierta"));
    $("flotanteCant").textContent = "Ver pedido";
    $("flotanteNum").textContent = unidades;
    const aConfirmar = ls.some((l) => sinPrecio(l.p));
    $("flotanteTotal").textContent = total ? plata(total) + (aConfirmar ? " +" : "") : "A confirmar";
    $("pedVacio").hidden = !!ls.length; $("pedResto").hidden = !ls.length;
    $("pedItems").replaceChildren(...ls.map((l) => el("div", { class: "item" },
      el("img", { src: (l.p.imagenes || [])[0] || "img/logo.jpg", alt: "" }),
      el("div", {}, el("h3", { text: l.p.titulo }), el("div", { class: "ayuda", text: sinPrecio(l.p) ? "Precio a confirmar" : `${plata(precioFinal(l.p))} c/u` }), el("button", { class: "quitar", type: "button", text: "Quitar", onclick: () => { carrito = carrito.filter((c) => c.id !== l.id); guardarCarrito(); } })),
      el("div", { class: "cantidad" },
        el("button", { type: "button", "aria-label": "Uno menos", text: "−", onclick: () => { l.cant > 1 ? carrito.find((c) => c.id === l.id).cant-- : (carrito = carrito.filter((c) => c.id !== l.id)); guardarCarrito(); } }),
        el("output", { text: l.cant }),
        el("button", { type: "button", "aria-label": "Uno más", text: "+", onclick: () => { carrito.find((c) => c.id === l.id).cant++; guardarCarrito(); } }))
    )));
    const filas = [];
    const env = window.PlanEnvio ? window.PlanEnvio(total) : null, conEnvio = total + (env && env.monto || 0);
    if (ahorroTot || env) filas.push(["Subtotal", plata(total + ahorroTot)]);
    if (ahorroTot) filas.push(["Descuentos", "−" + plata(ahorroTot)]);
    if (env) filas.push([env.etiqueta || "Envío", env.valor]);
    const totalTxt = !total && aConfirmar ? "A confirmar" : plata(conEnvio);
    $("pedTotales").replaceChildren(...[...filas.map(([a, b]) => el("div", {}, el("span", { text: a }), el("span", { text: b }))),
      el("div", { class: "total" }, el("span", { text: "Total" }), el("span", { text: totalTxt })),
      aConfirmar && total ? el("div", { class: "ayuda" }, el("span", { text: "Más los productos con precio a confirmar." })) : null,
      aConfirmar ? el("p", { class: "ayuda", text: "Te confirmamos los precios por WhatsApp." }) : null].filter(Boolean));
    actualizarEnlace();
    emitir("carrito", { total, unidades });
  }

  function direccionCliente() {
    const dir = $("pedDir").value.trim(); if (!dir) return "";
    const piso = $("pedPiso").value.trim(), depto = $("pedDepto").value.trim();
    return [dir, piso && `piso ${piso}`, depto && `depto. ${depto}`].filter(Boolean).join(", ");
  }
  function mensaje() {
    const ls = lineas();
    const total = ls.reduce((s, l) => s + precioFinal(l.p) * l.cant, 0);
    const ahorroTot = ls.reduce((s, l) => s + ahorro(l.p) * l.cant, 0);
    const aConfirmar = ls.some((l) => sinPrecio(l.p));
    const envio = document.querySelector("input[name=entrega]:checked")?.value === "Envío";
    const env = envio && window.PlanEnvio ? window.PlanEnvio(total) : null, conEnvio = total + (env && env.monto || 0);
    const base = armarMensaje(ajustes.mensaje_pedido, {
      productos: ls.map((l) => `• ${l.cant} x ${l.p.titulo} — ${sinPrecio(l.p) ? "precio a confirmar" : plata(precioFinal(l.p) * l.cant)}${tieneDescuento(l.p) ? ` (${porcentaje(l.p)}% OFF)` : ""}`).join("\n"),
      total: total ? plata(conEnvio) + (env && env.monto ? ` (envío ${plata(env.monto)} incluido)` : "") + (aConfirmar ? " + productos con precio a confirmar" : "") : "a confirmar",
      ahorro: ahorroTot ? plata(ahorroTot) : "",
      nombre: $("pedNombre").value.trim(),
      entrega: envio ? `Envío a domicilio${env && env.mensaje ? ` (${env.mensaje})` : ""}` : `Retiro en el local${ajustes.direccion ? ` (${ajustes.direccion})` : ""}`,
      direccion: envio ? direccionCliente() : "",
      comentario: $("pedNota").value.trim()
    });
    const extra = [window.PedidoNumero ? `🧾 Pedido #${window.PedidoNumero()}` : "", window.PlanMensaje ? window.PlanMensaje({ total, lineas: ls }) : ""].filter(Boolean).join("\n");
    const conComp = comprobante ? `${base}\n\n📎 Te mando el comprobante de pago en el próximo mensaje.` : base;
    return extra ? `${extra}\n\n${conComp}` : conComp;
  }
  function actualizarEnlace() { $("pedEnviar").href = `https://wa.me/${soloDigitos(ajustes.whatsapp)}?text=${encodeURIComponent(mensaje())}`; }

  $("pedForm").addEventListener("input", actualizarEnlace);
  $("pedForm").addEventListener("change", () => { $("campoDir").classList.toggle("oculto", document.querySelector("input[name=entrega]:checked")?.value !== "Envío"); actualizarEnlace(); });
  $("pedForm").addEventListener("submit", (e) => e.preventDefault());
  /* ---------- comprobante de pago (imagen o PDF) ----------
     WhatsApp no deja adjuntar archivos desde un link: se abre el chat con el pedido y después
     el cliente comparte el comprobante (en el celular, con el menú de compartir del teléfono). */
  var comprobante = null, compUrl = ""; // var: mensaje() lo lee antes de esta línea
  const MAX_COMP = 10 * 1024 * 1024;
  const pesoDe = (b) => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
  const esPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);
  function pintarMini(caja) {
    caja.style.backgroundImage = comprobante && !esPdf(comprobante) && compUrl ? `url("${compUrl}")` : "";
    caja.textContent = comprobante && esPdf(comprobante) ? "PDF" : "";
  }
  function pintarComprobante() {
    $("compZona").hidden = !!comprobante; $("compElegido").hidden = !comprobante;
    if (!comprobante) return;
    $("compNombre").textContent = comprobante.name; $("compPeso").textContent = pesoDe(comprobante.size);
    pintarMini($("compMini"));
  }
  $("compArchivo").addEventListener("change", (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (!(f.type.startsWith("image/") || esPdf(f))) { avisar("Subí una imagen (captura) o un PDF."); return; }
    if (f.size > MAX_COMP) { avisar("El archivo pesa más de 10 MB. Probá con una captura de pantalla."); return; }
    if (compUrl) URL.revokeObjectURL(compUrl);
    comprobante = f; compUrl = f.type.startsWith("image/") ? URL.createObjectURL(f) : "";
    pintarComprobante(); actualizarEnlace(); avisar("Comprobante listo ✓");
  });
  $("compQuitar").onclick = () => { if (compUrl) URL.revokeObjectURL(compUrl); comprobante = null; compUrl = ""; pintarComprobante(); actualizarEnlace(); };
  function pasoComprobante() {
    if (!comprobante) return;
    const caja = $("compPasoArchivo");
    caja.replaceChildren(el("span", { class: "comp-mini" }), el("span", { class: "comp-datos" }, el("b", { text: comprobante.name }), el("small", { text: pesoDe(comprobante.size) })));
    pintarMini(caja.querySelector(".comp-mini"));
    const puede = !!(navigator.canShare && navigator.canShare({ files: [comprobante] }));
    $("compCompartir").hidden = !puede;
    $("compPasoAyuda").textContent = puede ? "Elegí WhatsApp y después el chat de la tienda."
      : `En el chat de WhatsApp tocá el clip 📎 y elegí el archivo “${comprobante.name}”.`;
    cerrar("capaPedido"); abrir("capaComp");
  }
  $("compCompartir").onclick = async () => {
    try { await navigator.share({ files: [comprobante], title: "Comprobante de pago" }); }
    catch (err) { if (err && err.name !== "AbortError") avisar("No se pudo compartir. Adjuntalo en el chat con el clip 📎."); }
  };
  $("pedEnviar").addEventListener("click", (e) => {
    if (!$("pedNombre").value.trim()) { e.preventDefault(); $("pedNombre").focus(); avisar("Escribí tu nombre completo para enviar el pedido."); return; }
    if (document.querySelector("input[name=entrega]:checked")?.value === "Envío" && !$("pedDir").value.trim()) { e.preventDefault(); $("pedDir").focus(); avisar("Escribí la dirección para el envío."); return; }
    const fueraZona = window.EnvioBloqueo ? window.EnvioBloqueo() : "";
    if (fueraZona) { e.preventDefault(); avisar(fueraZona); return; }
    const bloqueo = window.PlanBloqueo ? window.PlanBloqueo() : "";
    if (bloqueo) { e.preventDefault(); avisar(bloqueo); return; }
    actualizarEnlace();
    registrarPedido();
    emitir("pedido", { items: lineas().map((l) => ({ id: l.id, cant: l.cant })), total: lineas().reduce((s, l) => s + precioFinal(l.p) * l.cant, 0), via: "whatsapp" });
    if (comprobante) setTimeout(pasoComprobante, 400);
    else setTimeout(() => avisar("Se abrió WhatsApp con tu pedido. Tocá enviar para confirmarlo."), 300);
  });
  // Suma este pedido al aprendizaje del catálogo (no guarda nombre ni dirección: solo qué productos y cuántos).
  function registrarPedido() {
    const items = lineas().map((l) => ({ id: l.id, cant: l.cant }));
    const firma = JSON.stringify(items);
    try { if (sessionStorage.getItem("ey_ultimo_pedido") === firma) return; sessionStorage.setItem("ey_ultimo_pedido", firma); } catch {}
    Promise.resolve(Datos.registrarPedido?.(items)).catch(() => {});
  }
  $("pedVaciar").onclick = () => { carrito = []; guardarCarrito(); avisar("Pedido vaciado"); };
  $("btnPedido").onclick = () => { abrir("capaPedido"); pintarCarrito(); };
  $("btnFlotante").onclick = () => { abrir("capaPedido"); pintarCarrito(); };
  const obsCapas = new MutationObserver(() => pintarCarrito());
  document.querySelectorAll(".capa").forEach((c) => obsCapas.observe(c, { attributes: true, attributeFilter: ["class"] }));

  /* ---------- compartir catálogo ---------- */
  $("btnCompartir").onclick = async () => {
    const url = location.href.split("#")[0];
    const texto = (window.CONFIG || {}).COMPARTIR || "Catálogo de Entre Yerbas 🧉 Yerbas, blends y accesorios. Pedí por WhatsApp:";
    try { if (navigator.share) { await navigator.share({ title: (window.CONFIG || {}).NOMBRE || "Entre Yerbas", text: texto, url }); return; } } catch (e) { if (e.name === "AbortError") return; }
    const a = el("a", { href: "https://wa.me/?text=" + encodeURIComponent(`${texto}\n${url}`), target: "_blank", rel: "noopener" });
    document.body.append(a); a.click(); a.remove();
  };

  /* ---------- búsqueda ---------- */
  let tBus;
  $("buscador").addEventListener("input", (e) => { clearTimeout(tBus); tBus = setTimeout(() => { filtro.texto = e.target.value; pintarLista(); }, 150); });

  /* ---------- enlace directo a un producto (#producto-ID) ---------- */
  // ?producto=ID: link para Instagram y anuncios de Meta (que ignoran lo que va después de #)
  function revisarLink() { const q = new URLSearchParams(location.search), id = q.get("producto"); if (!id) return false; q.delete("producto"); const p = prod(id); try { history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + (p ? "#producto-" + p.id : "")); } catch {} if (p) abrirProducto(p.id, true); return !!p; }
  function revisarHash() { const m = location.hash.match(/^#producto-(.+)$/); if (m && prod(decodeURIComponent(m[1]))) abrirProducto(decodeURIComponent(m[1]), true); }
  window.addEventListener("hashchange", revisarHash);

  /* ---------- copiar alias ---------- */
  $("pagoCopiar").onclick = async () => {
    const txt = $("pagoAlias").textContent, b = $("pagoCopiar");
    let listo = false;
    try { await navigator.clipboard.writeText(txt); listo = true; } catch {
      try { const t = document.createElement("textarea"); t.value = txt; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0"; document.body.append(t); t.select(); listo = document.execCommand("copy"); t.remove(); } catch {}
    }
    if (listo) { b.textContent = "Copiado ✓"; b.classList.add("ok"); setTimeout(() => { b.textContent = "Copiar"; b.classList.remove("ok"); }, 1800); }
    else avisar("Mantené apretado el alias para copiarlo");
  };

  /* ---------- carga ---------- */
  (async () => {
    $("avisoDemo").classList.toggle("oculto", Datos.modo !== "demo");
    try {
      const [lista, aj] = await Promise.all([Datos.productos(), Datos.ajustes()]);
      productos = lista; ajustes = aj;
      // avisa al tema (js/tema.js puede cargar antes o después que esto)
      window.EY_AJUSTES = aj; document.dispatchEvent(new CustomEvent("ey:ajustes", { detail: aj }));
      const sacados = carrito.filter((c) => agotado(prod(c.id)));
      if (sacados.length) { carrito = carrito.filter((c) => !agotado(prod(c.id))); guardarCarrito(); setTimeout(() => avisar(sacados.length === 1 ? "Sacamos de tu pedido un producto que se agotó" : "Sacamos de tu pedido productos que se agotaron"), 600); }
    } catch (err) {
      $("grilla").replaceChildren(el("p", { class: "vacio", text: "No pudimos cargar el catálogo. Revisá tu conexión y volvé a intentar." }));
      console.error(err); return;
    }
    const num = soloDigitos(ajustes.whatsapp);
    $("linkWsp").textContent = num ? "+" + num : "";
    $("linkWsp").href = "https://wa.me/" + num;
    if (ajustes.instagram) { $("linkIg").textContent = "@" + ajustes.instagram.replace(/^@/, ""); $("linkIg").href = "https://www.instagram.com/" + ajustes.instagram.replace(/^@/, "") + "/"; }
    $("textoEnvio").textContent = ajustes.texto_envio || "";
    const alias = (ajustes.alias_pago || "").trim();
    $("pagoTransf").hidden = !alias;
    $("pagoAlias").textContent = alias; $("pagoTitular").textContent = ajustes.titular_pago || "";
    $("pagoTitular").parentElement.hidden = !ajustes.titular_pago;
    if (ajustes.direccion) {
      $("direccion").hidden = false; $("linkDir").textContent = ajustes.direccion;
      $("linkDir").href = window.Envio && window.Envio.valida(ajustes.ubicacion) ? window.Envio.linkMaps(ajustes.ubicacion) : "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(ajustes.direccion);
    }
    pintarPortadas();
    carrito = carrito.filter((c) => prod(c.id));
    pintarCategorias(); pintarLista(); pintarCarrito(); const porLink = revisarLink(); if (!porLink) revisarHash();
    emitir("listo", {});
    setTimeout(mostrarPromo, 700);
  })();

  /* ---------- API para los planes (Pro / Max) ---------- */
  window.Catalogo = {
    productos: () => productos, ajustes: () => ajustes, prod, lineas, avisar, abrir, cerrar, plata, precioFinal,
    // total a cobrar: productos + envío (si el cliente eligió envío y ya se calculó)
    total: () => { const t = lineas().reduce((s, l) => s + precioFinal(l.p) * l.cant, 0); const e = window.PlanEnvio ? window.PlanEnvio(t) : null; return t + (e && e.monto || 0); },
    subtotal: () => lineas().reduce((s, l) => s + precioFinal(l.p) * l.cant, 0),
    pintarCarrito: () => pintarCarrito(),
    validarDatos() {
      if (!$("pedNombre").value.trim()) { $("pedNombre").focus(); avisar("Escribí tu nombre completo para continuar."); return false; }
      if (document.querySelector("input[name=entrega]:checked")?.value === "Envío" && !$("pedDir").value.trim()) { $("pedDir").focus(); avisar("Escribí la dirección para el envío."); return false; }
      const fueraZona = window.EnvioBloqueo ? window.EnvioBloqueo() : ""; if (fueraZona) { avisar(fueraZona); return false; }
      return true;
    },
    mensaje: () => mensaje(), whatsapp: () => soloDigitos(ajustes.whatsapp),
    cargarPedido(items) { carrito = items.filter((i) => prod(i.id) && !agotado(prod(i.id))).map((i) => ({ id: i.id, cant: i.cant })); guardarCarrito(); },
    vaciar() { carrito = []; guardarCarrito(); },
    repintar() { pintarLista(); pintarCarrito(); },
    emitir
  };
}
