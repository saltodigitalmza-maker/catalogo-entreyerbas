{
  const { plata, precioFinal, tieneDescuento, porcentaje, ahorro, el, sinPrecio, agotado, puntaje, revisarClave, claveSegura, armarMensaje, MENSAJE_PREDETERMINADO, DATOS_MENSAJE } = window.Util;
  const $ = (id) => document.getElementById(id);
  const MAX = Datos.MAX_FOTOS;

  let productos = [];
  let ed = null;            // producto en edición (copia)
  let subidasNuevas = [];   // fotos subidas en esta edición (se borran si se cancela)
  let quitadas = [];        // fotos existentes que se quitaron (se borran al guardar)
  let ocupado = false;

  let tAviso;
  function avisar(t) { const a = $("aviso"); a.textContent = t; a.classList.add("ver"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("ver"), 2600); }

  /* ---------- sesión ---------- */
  const MAX_INTENTOS = 5, BLOQUEO_MIN = 15, INACTIVIDAD_MIN = 30;
  const K_INT = "ey_intentos_ingreso";
  const leerInt = () => { try { return JSON.parse(localStorage.getItem(K_INT)) || { fallos: 0, hasta: 0 }; } catch { return { fallos: 0, hasta: 0 }; } };
  const guardarInt = (v) => { try { localStorage.setItem(K_INT, JSON.stringify(v)); } catch {} };
  let tBloqueo;
  function revisarBloqueo() {
    const v = leerInt(), resta = v.hasta - Date.now();
    clearTimeout(tBloqueo);
    if (resta > 0) {
      const min = Math.ceil(resta / 60000);
      $("errorIngreso").textContent = `Por seguridad, el ingreso está bloqueado ${min} ${min === 1 ? "minuto" : "minutos"} más por demasiados intentos fallidos.`;
      $("btnIngresar").disabled = true;
      tBloqueo = setTimeout(revisarBloqueo, Math.min(resta, 30000));
      return true;
    }
    if (v.hasta) guardarInt({ fallos: 0, hasta: 0 });
    $("btnIngresar").disabled = false;
    return false;
  }

  // Protección anti-robots opcional (Cloudflare Turnstile)
  let captchaToken = "", captchaId = null;
  function cargarCaptcha() {
    const key = (window.CONFIG || {}).TURNSTILE_SITE_KEY;
    if (!key || Datos.modo === "demo" || window.turnstile) return;
    window.alCargarCaptcha = () => { captchaId = window.turnstile.render("#captcha", { sitekey: key, language: "es", callback: (t) => { captchaToken = t; }, "expired-callback": () => { captchaToken = ""; } }); };
    const sc = document.createElement("script");
    sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=alCargarCaptcha&render=explicit";
    sc.async = true; document.head.append(sc);
  }
  const reiniciarCaptcha = () => { captchaToken = ""; try { if (captchaId != null) window.turnstile.reset(captchaId); } catch {} };
  const faltaCaptcha = () => !!(window.CONFIG || {}).TURNSTILE_SITE_KEY && Datos.modo !== "demo" && !captchaToken;

  function verForm(id) { ["formIngreso", "formOlvide", "formNueva"].forEach((f) => { $(f).hidden = f !== id; }); }

  async function iniciar() {
    $("ayudaDemo").classList.toggle("oculto", Datos.modo !== "demo");
    $("avisoDemo").classList.toggle("oculto", Datos.modo !== "demo");
    $("zonaDemo").classList.toggle("oculto", Datos.modo !== "demo");
    let recuperando = /type=recovery/.test(location.hash);
    Datos.alRecuperar(() => { recuperando = true; mostrarNueva(); });
    if (recuperando) { mostrarNueva(); return; }
    let s = null;
    try { s = await Datos.sesion(); } catch {}
    if (recuperando) return;
    if (s) mostrarPanel(); else { $("vistaIngreso").hidden = false; $("vistaPanel").hidden = true; verForm("formIngreso"); cargarCaptcha(); revisarBloqueo(); setTimeout(() => $("usuario").focus(), 50); }
  }
  function mostrarNueva() { $("vistaIngreso").hidden = false; $("vistaPanel").hidden = true; verForm("formNueva"); pintarReglas("nuevaClave", "reglasNueva"); setTimeout(() => $("nuevaClave").focus(), 50); }

  $("formIngreso").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (revisarBloqueo()) return;
    $("errorIngreso").textContent = "";
    const u = $("usuario").value.trim(), c = $("clave").value;
    if (!u || !c) { $("errorIngreso").textContent = "Completá usuario y contraseña."; return; }
    if (faltaCaptcha()) { $("errorIngreso").textContent = "Completá la verificación de seguridad."; return; }
    $("btnIngresar").disabled = true; $("btnIngresar").textContent = "Ingresando…";
    try { await Datos.ingresar(u, c, captchaToken); guardarInt({ fallos: 0, hasta: 0 }); $("clave").value = ""; mostrarPanel(); }
    catch (err) {
      if (err.bloqueo) { $("errorIngreso").textContent = err.message; }
      else {
        const v = leerInt(); v.fallos += 1;
        if (v.fallos >= MAX_INTENTOS) { v.hasta = Date.now() + BLOQUEO_MIN * 60000; v.fallos = 0; guardarInt(v); revisarBloqueo(); }
        else { guardarInt(v); const q = MAX_INTENTOS - v.fallos; $("errorIngreso").textContent = `${err.message || "No se pudo ingresar."} Te ${q === 1 ? "queda 1 intento" : `quedan ${q} intentos`}.`; }
      }
      reiniciarCaptcha();
    }
    finally { $("btnIngresar").textContent = "Ingresar"; if (!revisarBloqueo()) $("btnIngresar").disabled = false; }
  });
  $("btnOlvide").onclick = () => { verForm("formOlvide"); $("errorOlvide").textContent = ""; const u = $("usuario").value.trim(); if (u.includes("@")) $("correoOlvide").value = u; setTimeout(() => $("correoOlvide").focus(), 50); };
  $("btnVolverIngreso").onclick = () => { verForm("formIngreso"); };
  $("formOlvide").addEventListener("submit", async (e) => {
    e.preventDefault();
    const m = $("correoOlvide").value.trim();
    $("errorOlvide").textContent = "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { $("errorOlvide").textContent = "Escribí un correo válido."; return; }
    $("btnEnviarLink").disabled = true;
    try { await Datos.recuperarClave(m, captchaToken || undefined); $("errorOlvide").textContent = ""; avisar("Si el correo está registrado, te llegó un link para crear una contraseña nueva."); verForm("formIngreso"); }
    catch (err) { $("errorOlvide").textContent = err.message; }
    finally { $("btnEnviarLink").disabled = false; reiniciarCaptcha(); }
  });
  $("formNueva").addEventListener("submit", async (e) => {
    e.preventDefault();
    const c = $("nuevaClave").value;
    $("errorNueva").textContent = "";
    if (!claveSegura(c)) { $("errorNueva").textContent = "La contraseña todavía no cumple todos los requisitos."; return; }
    if (c !== $("nuevaRepetir").value) { $("errorNueva").textContent = "Las dos contraseñas no coinciden."; return; }
    $("btnGuardarNueva").disabled = true;
    try { await Datos.nuevaClave(c); try { history.replaceState(null, "", location.pathname); } catch {} avisar("Contraseña guardada ✓"); mostrarPanel(); }
    catch (err) { $("errorNueva").textContent = "No se pudo guardar: " + err.message; }
    finally { $("btnGuardarNueva").disabled = false; }
  });
  $("btnSalir").onclick = async () => { await Datos.salir(); location.reload(); };

  // Cierre de sesión automático por inactividad
  let tInactivo;
  function vigilarInactividad() {
    const reiniciar = () => { clearTimeout(tInactivo); tInactivo = setTimeout(async () => { if ($("vistaPanel").hidden) return; await Datos.salir(); try { sessionStorage.setItem("ey_salida", "inactividad"); } catch {} location.reload(); }, INACTIVIDAD_MIN * 60000); };
    ["pointerdown", "keydown", "scroll", "touchstart"].forEach((ev) => document.addEventListener(ev, reiniciar, { passive: true }));
    reiniciar();
  }
  try { if (sessionStorage.getItem("ey_salida") === "inactividad") { sessionStorage.removeItem("ey_salida"); setTimeout(() => { $("errorIngreso").textContent = `Se cerró la sesión después de ${INACTIVIDAD_MIN} minutos sin uso.`; }, 100); } } catch {}

  // Mostrar / ocultar contraseña
  // Íconos de ojo (estilo Lucide): ojo abierto = mostrar, ojo tachado = ocultar
  const OJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>';
  const OJO_TACHADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>';
  function pintarOjo(b, visible) {
    const t = visible ? "Ocultar contraseña" : "Mostrar contraseña";
    b.innerHTML = visible ? OJO_TACHADO : OJO; b.setAttribute("aria-label", t); b.title = t; b.setAttribute("aria-pressed", String(visible));
  }
  document.querySelectorAll("[data-ojo]").forEach((b) => {
    pintarOjo(b, false);
    b.addEventListener("click", () => {
      const i = $(b.dataset.ojo), ver = i.type === "password";
      i.type = ver ? "text" : "password"; pintarOjo(b, ver);
      i.focus({ preventScroll: true }); try { const n = i.value.length; i.setSelectionRange(n, n); } catch {}
    });
  });
  // Requisitos de contraseña en vivo
  function pintarReglas(input, lista) {
    $(lista).replaceChildren(...revisarClave($(input).value).map((r) => el("li", { class: r.ok ? "ok" : "", text: r.texto })));
  }
  $("nuevaClave").addEventListener("input", () => pintarReglas("nuevaClave", "reglasNueva"));
  $("claveNueva").addEventListener("input", () => pintarReglas("claveNueva", "reglasClave"));
  pintarReglas("claveNueva", "reglasClave");

  async function mostrarPanel() {
    $("vistaIngreso").hidden = true; $("vistaPanel").hidden = false;
    vigilarInactividad();
    Datos.correo().then((m) => { $("ajCorreo").value = m && !m.endsWith("@" + ((window.CONFIG || {}).DOMINIO_USUARIO || "")) ? m : ""; $("ajCorreo").dataset.actual = m || ""; }).catch(() => {});
    await cargar();
    aj = await Datos.ajustes(); aj.portadas = Util.portadas(aj);
    $("ajWsp").value = aj.whatsapp || ""; $("ajIg").value = aj.instagram || ""; $("ajEnvio").value = aj.texto_envio || ""; $("ajDir").value = aj.direccion || ""; $("ajAlias").value = aj.alias_pago || ""; $("ajTitular").value = aj.titular_pago || ""; $("ajAuto").checked = aj.orden_automatico !== false;
    pintarPortadas();
    $("ajMensaje").value = aj.mensaje_pedido && aj.mensaje_pedido.trim() ? aj.mensaje_pedido : MENSAJE_PREDETERMINADO;
    const sec = Util.secciones(aj);
    $("ajTestActivo").checked = sec.test.activo !== false; $("ajTestEtiqueta").value = sec.test.etiqueta || ""; $("ajTestTitulo").value = sec.test.titulo || "";
    $("ajTestSub").value = sec.test.subtitulo || ""; $("ajTestBoton").value = sec.test.boton || ""; $("ajTestNota").value = sec.test.nota || "";
    $("ajOfActivo").checked = sec.ofertas.activo !== false; $("ajOfEtiqueta").value = sec.ofertas.etiqueta || ""; $("ajOfTitulo").value = sec.ofertas.titulo || ""; $("ajOfSub").value = sec.ofertas.subtitulo || "";
    mostrarCamposSec(); pintarOfertasAdmin();
    vistaMensaje();
    document.dispatchEvent(new CustomEvent("ey:panel"));
  }

  /* ---------- pestañas ---------- */
  function pestana(prod) {
    $("tabProd").setAttribute("aria-selected", String(prod)); $("tabAj").setAttribute("aria-selected", String(!prod));
    $("panelProd").hidden = !prod; $("panelAj").hidden = prod;
  }
  $("tabProd").onclick = () => pestana(true);
  $("tabAj").onclick = () => pestana(false);

  /* ---------- lista ---------- */
  async function cargar() {
    $("listaAdmin").replaceChildren(el("p", { class: "ayuda", text: "Cargando productos…" }));
    try { productos = await Datos.productos({ todos: true }); }
    catch (err) { $("listaAdmin").replaceChildren(el("p", { class: "error", text: "No se pudieron cargar los productos: " + err.message })); return; }
    pintar(); pintarAgotados(); pintarOfertasAdmin();
    $("listaCat").replaceChildren(...[...new Set(productos.map((p) => p.categoria).filter(Boolean))].map((c) => el("option", { value: c })));
  }
  function pintar() {
    const q = $("buscaAdmin").value.trim().toLowerCase();
    const lista = productos.filter((p) => !q || `${p.titulo} ${p.categoria}`.toLowerCase().includes(q));
    const visibles = productos.filter((p) => p.activo !== false).length;
    const nAgot = productos.filter(agotado).length;
    $("resumen").textContent = `${productos.length} productos · ${visibles} visibles${nAgot ? ` · ${nAgot} ${nAgot === 1 ? "agotado" : "agotados"}` : ""}`;
    $("listaAdmin").replaceChildren(...(lista.length ? lista.map((p) => {
      const f = (p.imagenes || [])[0];
      const nPed = Number(p.pedidos) || 0;
      const det = `${nPed ? `${nPed} ${nPed === 1 ? "pedido" : "pedidos"} · ` : ""}${sinPrecio(p) ? "Consultar precio" : plata(precioFinal(p))}${tieneDescuento(p) ? ` · ${porcentaje(p)}% OFF (−${plata(ahorro(p))})` : ""}${p.categoria ? " · " + p.categoria : ""}`;
      const fila = el("div", { class: "fila", tabindex: "0", role: "button", "aria-label": `Editar ${p.titulo}` },
        f ? el("img", { src: f, alt: "" }) : el("div", { class: "sinfoto" }),
        el("div", {}, el("h3", { text: p.titulo }), el("div", { class: "det", text: det })),
        el("span", { class: "estado" + (p.activo === false ? " off" : agotado(p) ? " agot" : ""), text: p.activo === false ? "Oculto" : agotado(p) ? "Agotado" : (p.estrella ? "★ Estrella" : p.destacado ? "Más elegidas" : "Visible") }));
      fila.onclick = () => abrirEditor(p);
      fila.onkeydown = (e) => { if (e.key === "Enter") abrirEditor(p); };
      return fila;
    }) : [el("p", { class: "ayuda", text: productos.length ? "Sin resultados." : "Todavía no hay productos. Tocá “+ Nuevo producto”." })]));
  }
  $("buscaAdmin").addEventListener("input", pintar);

  /* ---------- agotados (Ajustes) ---------- */
  function pintarAgotados() {
    const q = $("buscaAgot").value.trim().toLowerCase(), solo = $("soloAgot").checked;
    const n = productos.filter(agotado).length;
    $("resumenAgot").textContent = n ? `${n} ${n === 1 ? "producto agotado" : "productos agotados"} de ${productos.length}` : `Ningún producto agotado (${productos.length} en total)`;
    const lista = productos.filter((p) => (!solo || agotado(p)) && (!q || `${p.titulo} ${p.categoria}`.toLowerCase().includes(q)));
    $("listaAgot").replaceChildren(...(lista.length ? lista.map((p) => {
      const f = (p.imagenes || [])[0];
      const chk = el("input", { type: "checkbox", "aria-label": `${p.titulo}: agotado` });
      chk.checked = agotado(p);
      chk.addEventListener("change", async () => {
        const valor = chk.checked; chk.disabled = true;
        try {
          await Datos.marcarAgotado(p.id, valor);
          p.agotado = valor; pintar(); pintarAgotados();
          avisar(valor ? `“${p.titulo}” marcado como agotado ✓` : `“${p.titulo}” vuelve a estar disponible ✓`);
        } catch (err) { chk.checked = !valor; chk.disabled = false; avisar("No se pudo guardar: " + err.message); }
      });
      return el("label", { class: "interruptor" + (agotado(p) ? " es-agot" : "") },
        el("span", { class: "nombre" }, f ? el("img", { src: f, alt: "" }) : el("i", { class: "sinfoto" }), el("span", { text: p.titulo })), chk);
    }) : [el("p", { class: "ayuda", style: "padding:14px", text: solo ? "No hay productos agotados." : "Sin resultados." })]));
  }
  /* ---------- ofertas (Ajustes): qué productos aparecen en el recuadro ---------- */
  const MAX_OFERTAS = 5;
  function mostrarCamposSec() { $("camposTest").hidden = !$("ajTestActivo").checked; $("camposOf").hidden = !$("ajOfActivo").checked; }
  $("ajTestActivo").addEventListener("change", mostrarCamposSec);
  $("ajOfActivo").addEventListener("change", mostrarCamposSec);
  function pintarOfertasAdmin() {
    const n = productos.filter((p) => p.oferta).length;
    $("resumenOf").textContent = `· ${n} de ${MAX_OFERTAS}`;
    $("listaOf").replaceChildren(...productos.map((p) => {
      const f = (p.imagenes || [])[0];
      const chk = el("input", { type: "checkbox", "aria-label": `${p.titulo}: en ofertas` });
      chk.checked = !!p.oferta;
      chk.addEventListener("change", async () => {
        const valor = chk.checked;
        if (valor && productos.filter((x) => x.oferta).length >= MAX_OFERTAS) { chk.checked = false; avisar(`Ya hay ${MAX_OFERTAS} productos en ofertas. Sacá uno para sumar otro.`); return; }
        chk.disabled = true;
        try { await Datos.guardarProducto({ ...p, oferta: valor }); p.oferta = valor; pintar(); pintarOfertasAdmin(); avisar(valor ? `“${p.titulo}” en ofertas ✓` : `“${p.titulo}” salió de ofertas ✓`); }
        catch (err) { chk.checked = !valor; chk.disabled = false; avisar("No se pudo guardar: " + err.message); }
      });
      const det = Util.tieneDescuento(p) ? ` · −${Util.porcentaje(p)}%` : "";
      return el("label", { class: "interruptor" + (p.oferta ? " es-agot" : "") },
        el("span", { class: "nombre" }, f ? el("img", { src: f, alt: "" }) : el("i", { class: "sinfoto" }), el("span", { text: p.titulo + det })), chk);
    }));
  }
  $("buscaAgot").addEventListener("input", pintarAgotados);
  $("soloAgot").addEventListener("change", pintarAgotados);
  $("btnNuevo").onclick = () => abrirEditor(null);

  /* ---------- editor ---------- */
  function abrirEditor(p) {
    ed = p ? JSON.parse(JSON.stringify(p)) : { titulo: "", categoria: "", descripcion: "", precio: "", descuento_tipo: "ninguno", descuento_valor: 0, imagenes: [], activo: true, destacado: false, estrella: false, oferta: false, perfil: [], orden: productos.length + 1 };
    subidasNuevas = []; quitadas = [];
    $("edTitulo").textContent = p ? "Editar producto" : "Nuevo producto";
    $("edNombre").value = ed.titulo; $("edCat").value = ed.categoria || ""; $("edDesc").value = ed.descripcion || "";
    $("edPrecio").value = ed.precio === "" ? "" : Number(ed.precio);
    $("edTipo").value = ed.descuento_tipo || "ninguno"; $("edValor").value = Number(ed.descuento_valor) || "";
    $("edActivo").checked = ed.activo !== false; $("edDestacado").checked = !!ed.destacado; $("edEstrella").checked = !!ed.estrella; $("edOferta").checked = !!ed.oferta; pintarPerfil(); $("edAgotado").checked = !!ed.agotado; $("edOrden").value = ed.orden ?? "";
    $("edBorrar").hidden = !p; $("edError").textContent = "";
    const nPed = Number(ed.pedidos) || 0;
    $("edPedidos").textContent = p ? (nPed ? `Pedido ${nPed} ${nPed === 1 ? "vez" : "veces"} por WhatsApp (unidades).` : "Todavía no se pidió por WhatsApp.") : "";
    pintarFotos(); vistaPrecio(); contarDesc();
    $("capaEditor").classList.add("abierta"); document.body.style.overflow = "hidden";
    setTimeout(() => $("edNombre").focus(), 60);
  }
  async function cerrarEditor(guardado) {
    if (ocupado) return;
    $("capaEditor").classList.remove("abierta"); document.body.style.overflow = "";
    if (!guardado && subidasNuevas.length) for (const u of subidasNuevas) { try { await Datos.borrarFoto(u); } catch {} }
    ed = null; subidasNuevas = []; quitadas = [];
  }
  $("capaEditor").addEventListener("click", (e) => { if (e.target === $("capaEditor") || e.target.closest("[data-cerrar]")) cerrarEditor(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if ($("capaConfirmar").classList.contains("abierta")) responder(false); else if ($("capaEditor").classList.contains("abierta")) cerrarEditor(false); } });

  function pintarFotos() {
    const imgs = ed.imagenes;
    const celdas = imgs.map((u, i) => el("div", { class: "foto-ed", "data-i": String(i) },
      el("img", { src: u, alt: `Foto ${i + 1}`, draggable: "false" }),
      i === 0 ? el("span", { class: "tag", text: "Principal" }) : null,
      el("span", { class: "num", text: String(i + 1) }),
      el("button", { type: "button", class: "quitarfoto", "aria-label": `Quitar foto ${i + 1}`, text: "✕", onclick: (e) => { e.stopPropagation(); quitar(i); } })));
    if (imgs.length < MAX) celdas.push(el("button", { type: "button", class: "sumar", onclick: () => $("edArchivo").click() }, el("b", { text: "+" }), el("span", { text: "Agregar fotos" })));
    $("edFotos").replaceChildren(...celdas);
    $("edEstadoFotos").textContent = `${imgs.length} de ${MAX} fotos`;
  }
  // Ordenar fotos arrastrando (en celular: mantener apretado y arrastrar)
  if (window.Sortable) {
    Sortable.create($("edFotos"), {
      draggable: ".foto-ed", filter: ".quitarfoto", preventOnFilter: false,
      animation: 160, delay: 180, delayOnTouchOnly: true, touchStartThreshold: 4, forceFallback: true, fallbackTolerance: 3,
      ghostClass: "arrastrando", chosenClass: "elegida",
      onMove: (e) => !e.related.classList.contains("sumar"),
      onEnd: (e) => {
        if (!ed || e.oldDraggableIndex === e.newDraggableIndex) return;
        const [m] = ed.imagenes.splice(e.oldDraggableIndex, 1);
        ed.imagenes.splice(e.newDraggableIndex, 0, m);
        pintarFotos();
      }
    });
  }
  function quitar(i) {
    const [u] = ed.imagenes.splice(i, 1);
    if (subidasNuevas.includes(u)) { subidasNuevas = subidasNuevas.filter((x) => x !== u); Datos.borrarFoto(u).catch(() => {}); }
    else quitadas.push(u);
    pintarFotos();
  }
  $("edArchivo").addEventListener("change", async (e) => {
    const libres = MAX - ed.imagenes.length;
    const archivos = [...e.target.files].filter((f) => f.type.startsWith("image/")).slice(0, libres);
    if (e.target.files.length > libres) avisar(`Solo se pueden ${MAX} fotos por producto. Se agregaron ${archivos.length}.`);
    e.target.value = "";
    if (!archivos.length) return;
    ocupado = true; $("edGuardar").disabled = true;
    let n = 0;
    for (const f of archivos) {
      $("edEstadoFotos").textContent = `Subiendo foto ${++n} de ${archivos.length}…`;
      try { const u = await Datos.subirFoto(f, 1200, true); if (!ed) break; ed.imagenes.push(u); subidasNuevas.push(u); pintarFotos(); }
      catch (err) { avisar("No se pudo subir una foto: " + err.message); }
    }
    ocupado = false; $("edGuardar").disabled = false;
    if (ed) pintarFotos();
  });

  /* perfil del producto para el test del catálogo: desplegable agrupado (etiquetas en config.js → TEST) */
  const ETIQ = ((window.CONFIG || {}).TEST || {}).etiquetas || [];
  let perfilSel = new Set();
  function pintarPerfil() {
    $("edPerfilCaja").hidden = !ETIQ.length;
    perfilSel = new Set((ed.perfil || []).filter((id) => ETIQ.some((t) => t.id === id)));
    cerrarPerfil(); armarPanelPerfil(); resumenPerfil();
  }
  function armarPanelPerfil() {
    const grupos = [...new Set(ETIQ.map((t) => t.grupo || "Características"))];
    $("edPerfilPanel").replaceChildren(
      ...grupos.map((g) => el("div", { class: "desp-grupo", role: "group", "aria-label": g }, el("b", { text: g }),
        ...ETIQ.filter((t) => (t.grupo || "Características") === g).map((t) => {
          const chk = el("input", { type: "checkbox", value: t.id }); chk.checked = perfilSel.has(t.id);
          chk.addEventListener("change", () => { chk.checked ? perfilSel.add(t.id) : perfilSel.delete(t.id); resumenPerfil(); });
          return el("label", { class: "desp-op" }, chk, el("i"), el("span", {}, el("b", { text: t.nombre }), t.razon ? el("small", { text: t.razon }) : null));
        }))),
      el("div", { class: "desp-pie" },
        el("button", { type: "button", class: "enlace", text: "Limpiar", onclick: () => { perfilSel.clear(); armarPanelPerfil(); resumenPerfil(); } }),
        el("button", { type: "button", class: "btn salvia", text: "Listo", onclick: () => { cerrarPerfil(); $("edPerfilBtn").focus(); } })));
  }
  function resumenPerfil() {
    const elegidas = ETIQ.filter((t) => perfilSel.has(t.id));
    const r = $("edPerfilResumen");
    r.textContent = elegidas.length ? `${elegidas.length} ${elegidas.length === 1 ? "característica elegida" : "características elegidas"}` : "Elegí cómo es este producto";
    r.classList.toggle("vacio", !elegidas.length);
    $("edPerfilChips").replaceChildren(...elegidas.map((t) => el("button", { type: "button", "aria-label": `Quitar ${t.nombre}`, onclick: () => {
      perfilSel.delete(t.id); armarPanelPerfil(); resumenPerfil(); } }, t.nombre, el("span", { text: "×", "aria-hidden": "true" }))));
  }
  function abrirPerfil() { $("edPerfilPanel").hidden = false; $("edPerfilBtn").setAttribute("aria-expanded", "true"); $("edPerfilPanel").querySelector("input")?.focus({ preventScroll: true }); }
  function cerrarPerfil() { $("edPerfilPanel").hidden = true; $("edPerfilBtn").setAttribute("aria-expanded", "false"); }
  $("edPerfilBtn").addEventListener("click", () => ($("edPerfilPanel").hidden ? abrirPerfil() : cerrarPerfil()));
  document.addEventListener("click", (e) => { if (!$("edPerfilPanel").hidden && !$("edPerfil").contains(e.target)) cerrarPerfil(); });
  $("edPerfil").addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("edPerfilPanel").hidden) { e.stopPropagation(); cerrarPerfil(); $("edPerfilBtn").focus(); } });
  function leerForm() {
    return { ...ed, titulo: $("edNombre").value.trim(), categoria: $("edCat").value.trim(), descripcion: $("edDesc").value.trim(),
      precio: Number($("edPrecio").value) || 0, descuento_tipo: $("edTipo").value,
      descuento_valor: $("edTipo").value === "ninguno" ? 0 : Number($("edValor").value) || 0,
      activo: $("edActivo").checked, destacado: $("edDestacado").checked, estrella: $("edEstrella").checked, oferta: $("edOferta").checked, agotado: $("edAgotado").checked, orden: Number($("edOrden").value) || 0,
      perfil: ETIQ.filter((t) => perfilSel.has(t.id)).map((t) => t.id) };
  }
  function vistaPrecio() {
    const t = $("edTipo").value;
    $("edValor").disabled = t === "ninguno";
    $("edValorTxt").textContent = t === "porcentaje" ? "Porcentaje (%)" : t === "monto" ? "Monto ($)" : "Valor";
    const p = leerForm();
    if (!p.precio) { $("edVista").textContent = "Sin precio: en el catálogo se muestra “Consultar precio”."; return; }
    $("edVista").replaceChildren(
      el("div", {}, "Precio final: ", el("b", { text: plata(precioFinal(p)) })),
      tieneDescuento(p) ? el("div", { text: `Antes ${plata(p.precio)} · ${porcentaje(p)}% OFF · ahorro ${plata(ahorro(p))}` }) : el("div", { class: "ayuda", text: "Sin descuento" }));
  }
  ["edPrecio", "edTipo", "edValor"].forEach((id) => $(id).addEventListener("input", vistaPrecio));
  const contarDesc = () => { $("edDescCont").textContent = `${$("edDesc").value.length} / 1500`; };
  $("edDesc").addEventListener("input", contarDesc);

  $("edGuardar").onclick = async () => {
    const p = leerForm();
    $("edError").textContent = "";
    if (!p.titulo) { $("edError").textContent = "El título es obligatorio."; $("edNombre").focus(); return; }
    if (p.precio < 0) { $("edError").textContent = "El precio no puede ser negativo."; $("edPrecio").focus(); return; }
    if (!(p.precio > 0) && p.descuento_tipo !== "ninguno") { $("edError").textContent = "Para poner un descuento, primero cargá el precio de venta."; $("edPrecio").focus(); return; }
    if (p.descuento_tipo === "porcentaje" && (p.descuento_valor <= 0 || p.descuento_valor >= 100)) { $("edError").textContent = "El porcentaje debe estar entre 1 y 99."; $("edValor").focus(); return; }
    if (p.descuento_tipo === "monto" && (p.descuento_valor <= 0 || p.descuento_valor >= p.precio)) { $("edError").textContent = "El descuento en pesos tiene que ser menor que el precio."; $("edValor").focus(); return; }
    ocupado = true; $("edGuardar").disabled = true; $("edGuardar").textContent = "Guardando…";
    try {
      const guardado = await Datos.guardarProducto(p);
      // Solo un producto estrella: al marcar uno, se desmarca el anterior.
      if (p.estrella) for (const o of productos.filter((x) => x.estrella && x.id !== (p.id || guardado?.id))) { try { await Datos.guardarProducto({ ...o, estrella: false }); } catch {} }
      for (const u of quitadas) { try { await Datos.borrarFoto(u); } catch {} }
      subidasNuevas = []; ocupado = false;
      await cerrarEditor(true);
      avisar("Producto guardado ✓");
      await cargar();
    } catch (err) { $("edError").textContent = "No se pudo guardar: " + err.message; }
    finally { ocupado = false; $("edGuardar").disabled = false; $("edGuardar").textContent = "Guardar producto"; }
  };

  /* ---------- confirmación propia ---------- */
  let resolver = null;
  function confirmar(titulo, detalle) {
    $("confTxt").textContent = titulo; $("confDet").textContent = detalle;
    $("capaConfirmar").classList.add("abierta"); setTimeout(() => $("confNo").focus(), 50);
    return new Promise((r) => (resolver = r));
  }
  function responder(v) { $("capaConfirmar").classList.remove("abierta"); resolver?.(v); resolver = null; }
  $("confSi").onclick = () => responder(true);
  $("confNo").onclick = () => responder(false);
  $("capaConfirmar").addEventListener("click", (e) => { if (e.target === $("capaConfirmar")) responder(false); });

  $("edBorrar").onclick = async () => {
    if (!ed?.id) return;
    if (!(await confirmar(`¿Eliminar “${ed.titulo}”?`, "Se borra el producto y sus fotos. No se puede deshacer."))) return;
    ocupado = true;
    try {
      await Datos.borrarProducto(ed.id, [...ed.imagenes, ...quitadas]);
      subidasNuevas = []; ocupado = false;
      await cerrarEditor(true); avisar("Producto eliminado"); await cargar();
    } catch (err) { $("edError").textContent = "No se pudo eliminar: " + err.message; }
    finally { ocupado = false; }
  };

  /* ---------- mensaje del pedido ---------- */
  const NOMBRES_DATO = { productos: "Productos", total: "Total", ahorro: "Ahorro", nombre: "Nombre", entrega: "Entrega", direccion: "Dirección", comentario: "Comentario" };
  const EJEMPLO_MSJ = { productos: "• 2 x Guapa 500 g — $ 10.600 (9% OFF)\n• 1 x Hilario Padrón Uruguayo — $ 8.500", total: "$ 19.100", ahorro: "$ 1.000", nombre: "Laura Gómez", entrega: "Envío a domicilio", direccion: "Av. San Martín 1234, piso 3, depto. B", comentario: "Entregar después de las 18 h" };
  function vistaMensaje() {
    $("vistaMsj").textContent = armarMensaje($("ajMensaje").value, EJEMPLO_MSJ);
    $("ajMensajeCont").textContent = `${$("ajMensaje").value.length} / 1200`;
  }
  $("etiquetasMsj").replaceChildren(...DATOS_MENSAJE.map((k) => el("button", { type: "button", class: "etiqueta", text: `+ ${NOMBRES_DATO[k]}`, title: `Agrega {${k}}`, onclick: () => {
    const t = $("ajMensaje"), ini = t.selectionStart ?? t.value.length, fin = t.selectionEnd ?? ini, ins = `{${k}}`;
    t.value = t.value.slice(0, ini) + ins + t.value.slice(fin); t.focus(); t.setSelectionRange(ini + ins.length, ini + ins.length); vistaMensaje();
  } })));
  $("ajMensaje").addEventListener("input", vistaMensaje);
  $("btnMsjOriginal").onclick = () => { $("ajMensaje").value = MENSAJE_PREDETERMINADO; vistaMensaje(); avisar("Tocá “Guardar ajustes” para confirmar."); };

  /* ---------- ajustes ---------- */
  let aj = {}, portadasViejas = [], subiendoA = null;
  // aj.portadas: [{movil, escritorio}] hasta Util.MAX_PORTADAS. subiendoA = { i, tipo }
  function pintarPortadas() {
    const lista = aj.portadas || (aj.portadas = []);
    const max = Util.MAX_PORTADAS || 5;
    $("listaPortadas").replaceChildren(...lista.map((x, i) => {
      const slot = (tipo, titulo, medida, clase) => {
        const u = x[tipo];
        const v = el("div", { class: "vista " + clase + (u ? " llena" : ""), text: u ? "" : "Sin imagen" });
        if (u) v.style.backgroundImage = `url("${String(u).replace(/["\\]/g, "")}")`;
        return el("div", { class: "slot" }, el("b", { text: titulo }), el("span", { class: "ayuda", text: medida }), v,
          el("div", { class: "dos" },
            el("button", { type: "button", class: "btn claro", text: u ? "Cambiar" : "Elegir imagen", onclick: () => { subiendoA = { i, tipo }; $("ajArchivo").click(); } }),
            el("button", { type: "button", class: "btn claro", text: "Quitar", disabled: u ? null : "", onclick: () => { viejaDe(x[tipo]); x[tipo] = ""; pintarPortadas(); avisar("Tocá “Guardar ajustes” para confirmar."); } })));
      };
      const mover = (d) => { const j = i + d; [lista[i], lista[j]] = [lista[j], lista[i]]; pintarPortadas(); avisar("Tocá “Guardar ajustes” para confirmar el orden."); };
      return el("div", { class: "portada-item" },
        el("div", { class: "portada-cab" }, el("b", { text: `Portada ${i + 1}${i === 0 ? " · la primera que se ve" : ""}` }),
          el("div", { class: "acc" },
            el("button", { type: "button", "aria-label": "Subir", title: "Subir", text: "↑", disabled: i === 0 ? "" : null, onclick: () => mover(-1) }),
            el("button", { type: "button", "aria-label": "Bajar", title: "Bajar", text: "↓", disabled: i === lista.length - 1 ? "" : null, onclick: () => mover(1) }),
            el("button", { type: "button", class: "borrar", "aria-label": "Eliminar portada", title: "Eliminar portada", text: "✕", onclick: () => {
              if (!confirm(`¿Eliminar la portada ${i + 1}?`)) return;
              viejaDe(x.movil); viejaDe(x.escritorio); lista.splice(i, 1); pintarPortadas(); avisar("Tocá “Guardar ajustes” para confirmar."); } }))),
        el("div", { class: "portada-slots" }, slot("movil", "Celular", "1080 × 810 px (4:3)", "movil"), slot("escritorio", "Computadora (opcional)", "1920 × 640 px (3:1)", "esc")));
    }));
    if (!lista.length) $("listaPortadas").append(el("p", { class: "ayuda", text: "Sin portadas: el catálogo arranca directo con los productos." }));
    $("btnAgregarPortada").disabled = lista.length >= max;
    $("btnAgregarPortada").textContent = lista.length >= max ? `Máximo ${max} portadas` : "+ Agregar portada";
  }
  const viejaDe = (u) => { if (u && !String(u).startsWith("data:") && !String(u).startsWith("img/")) portadasViejas.push(u); };
  $("btnAgregarPortada").onclick = () => { (aj.portadas || (aj.portadas = [])).push({ movil: "", escritorio: "" }); pintarPortadas(); subiendoA = { i: aj.portadas.length - 1, tipo: "movil" }; $("ajArchivo").click(); };
  $("ajArchivo").addEventListener("change", async (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f || !subiendoA || !aj.portadas || !aj.portadas[subiendoA.i]) return;
    const { i, tipo } = subiendoA;
    const medida = Datos.PORTADA[tipo];
    $("ajEstadoPortada").textContent = "Subiendo imagen…";
    try {
      const dim = await new Promise((ok) => { const i = new Image(); i.onload = () => { ok([i.naturalWidth, i.naturalHeight]); URL.revokeObjectURL(i.src); }; i.onerror = () => ok([0, 0]); i.src = URL.createObjectURL(f); });
      const u = await Datos.subirFoto(f, tipo === "escritorio" ? 2000 : 1400);
      viejaDe(aj.portadas[i][tipo]); aj.portadas[i][tipo] = u; pintarPortadas();
      const prop = dim[1] ? dim[0] / dim[1] : 0, ideal = medida.ancho / medida.alto;
      $("ajEstadoPortada").textContent = prop && Math.abs(prop - ideal) / ideal > 0.08
        ? `Tu imagen mide ${dim[0]} × ${dim[1]} px. Se va a recortar para entrar en ${medida.ancho} × ${medida.alto} px. Tocá “Guardar ajustes”.`
        : "Imagen lista. Tocá “Guardar ajustes” para publicarla.";
    } catch (err) { $("ajEstadoPortada").textContent = "No se pudo subir la imagen: " + err.message; }
  });

  $("formAj").addEventListener("submit", async (e) => {
    e.preventDefault();
    const w = Util.soloDigitos($("ajWsp").value);
    if (w.length < 10) { avisar("Revisá el número de WhatsApp (ej: 5492614123456)."); $("ajWsp").focus(); return; }
    const alias = $("ajAlias").value.trim().toLowerCase(), titular = $("ajTitular").value.trim().replace(/\s+/g, " ");
    if (alias && !/^[a-z0-9.\-]{6,20}$/.test(alias)) { avisar("El alias tiene que tener entre 6 y 20 caracteres: letras, números, puntos o guiones."); $("ajAlias").focus(); return; }
    if (alias && !titular) { avisar("Completá el titular de la cuenta."); $("ajTitular").focus(); return; }
    $("btnGuardarAj").disabled = true;
    try {
      aj = { ...aj, whatsapp: w, instagram: $("ajIg").value.trim().replace(/^@/, ""), texto_envio: $("ajEnvio").value.trim(), direccion: $("ajDir").value.trim(), alias_pago: alias, titular_pago: alias ? titular : "", orden_automatico: $("ajAuto").checked,
        mensaje_pedido: $("ajMensaje").value.trim() === MENSAJE_PREDETERMINADO.trim() ? "" : $("ajMensaje").value.trim(),
        secciones: {
          test: { activo: $("ajTestActivo").checked, etiqueta: $("ajTestEtiqueta").value.trim(), titulo: $("ajTestTitulo").value.trim() || "¿No sabés cuál elegir?",
            subtitulo: $("ajTestSub").value.trim(), boton: $("ajTestBoton").value.trim() || "Empezar el test", nota: $("ajTestNota").value.trim() },
          ofertas: { activo: $("ajOfActivo").checked, etiqueta: $("ajOfEtiqueta").value.trim(), titulo: $("ajOfTitulo").value.trim() || "Ofertas", subtitulo: $("ajOfSub").value.trim() } } };
      if (!/\{productos\}/.test(aj.mensaje_pedido || "{productos}")) { avisar("El mensaje tiene que incluir {productos}."); $("btnGuardarAj").disabled = false; return; }
      aj.portadas = (aj.portadas || []).filter((x) => x.movil || x.escritorio);
      aj.portada_movil = aj.portadas[0]?.movil || ""; aj.portada_escritorio = aj.portadas[0]?.escritorio || "";
      await Datos.guardarAjustes(aj); pintarPortadas();
      for (const u of portadasViejas) { try { await Datos.borrarFoto(u); } catch {} }
      portadasViejas = []; $("ajWsp").value = w; $("ajEstadoPortada").textContent = "";
      avisar("Ajustes guardados ✓");
    } catch (err) { avisar("No se pudo guardar: " + err.message); }
    finally { $("btnGuardarAj").disabled = false; }
  });

  $("formClave").addEventListener("submit", async (e) => {
    e.preventDefault();
    const act = $("claveActual").value, nueva = $("claveNueva").value, rep = $("claveRepetir").value;
    $("errorClave").textContent = "";
    if (!act) { $("errorClave").textContent = "Escribí tu contraseña actual."; return; }
    if (!claveSegura(nueva)) { $("errorClave").textContent = "La contraseña nueva todavía no cumple todos los requisitos."; return; }
    if (nueva !== rep) { $("errorClave").textContent = "Las dos contraseñas nuevas no coinciden."; return; }
    if (nueva === act) { $("errorClave").textContent = "La contraseña nueva tiene que ser distinta de la actual."; return; }
    $("btnClave").disabled = true;
    try { await Datos.cambiarClave(act, nueva); $("formClave").reset(); pintarReglas("claveNueva", "reglasClave"); avisar("Contraseña cambiada ✓"); }
    catch (err) { $("errorClave").textContent = err.message; }
    finally { $("btnClave").disabled = false; }
  });
  $("formCorreo").addEventListener("submit", async (e) => {
    e.preventDefault();
    const m = $("ajCorreo").value.trim();
    $("errorCorreo").textContent = "";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { $("errorCorreo").textContent = "Escribí un correo válido."; return; }
    if (m.toLowerCase() === ($("ajCorreo").dataset.actual || "").toLowerCase()) { avisar("Ese ya es el correo de la cuenta."); return; }
    $("btnCorreo").disabled = true;
    try {
      const r = await Datos.cambiarCorreo(m);
      $("ajCorreoAyuda").textContent = r === "confirmar" ? `Te enviamos un correo a ${m} para confirmar el cambio. Hasta que lo confirmes, seguís ingresando como antes.` : "Correo guardado. Con este correo también podés ingresar al panel.";
      avisar(r === "confirmar" ? "Revisá tu correo para confirmar el cambio." : "Correo guardado ✓");
    } catch (err) { $("errorCorreo").textContent = "No se pudo guardar: " + err.message; }
    finally { $("btnCorreo").disabled = false; }
  });
  $("btnEjemplos").onclick = async () => {
    if (!(await confirmar("¿Volver a los productos de ejemplo?", "Se reemplazan los productos de este navegador por los de ejemplo."))) return;
    await Datos.restaurarEjemplos(); await cargar(); pestana(true); avisar("Listo");
  };

  // API para los planes Pro / Max (planes-admin.js)
  window.Admin = { cargar, avisar, productos: () => productos, ajustes: () => aj };

  iniciar();
}
