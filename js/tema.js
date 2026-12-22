/* Temas de diseño del catálogo ("Diseños Salto", lista en js/temas-lista.js).
   El tema elegido en Ajustes se guarda en ajustes.tema; mientras carga, js/tema-inicio.js ya puso el último usado.
   - CONFIG.TEMA: tema por defecto si nunca se eligió uno.
   - CONFIG.TITULO_PEDIDO: título del carrito (si no, el propio de cada tema).
   - CONFIG.CINTA: frases para la cinta de anuncios (CINTA_ARRIBA: arriba del encabezado).
   - ?tema=<id> en la dirección: vista previa de un diseño sin guardarlo (la usa el panel).
   Tema "navidad": guirnalda de luces, gorro en el logo, nieve suave y cuenta regresiva. */
(function () {
  const C = window.CONFIG || {};
  const html = document.documentElement;
  const LISTA = window.TEMAS || [];
  const info = (id) => LISTA.find((t) => t.id === id) || null;
  const valido = (id) => typeof id === "string" && (!LISTA.length ? /^[a-z]{3,20}$/.test(id) : !!info(id));
  const quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nuevo = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  let previa = "";
  try { previa = new URLSearchParams(location.search).get("tema") || ""; } catch {}
  if (!valido(previa)) previa = "";
  let reloj = null, actual = null;

  function hoja(id) {
    // deja cargada solo la hoja del tema activo
    document.querySelectorAll('link[href*="css/tema-"]').forEach((l) => { if (!l.getAttribute("href").includes("tema-" + id + ".css")) l.remove(); });
    if (id !== "natural" && !document.querySelector(`link[href*="css/tema-${id}.css"]`)) {
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `css/tema-${id}.css`; l.onload = () => ajustarMarca(); document.head.append(l);
    }
  }

  function limpiar() {
    document.querySelectorAll(".cinta-tema,.guirnalda,.gorro,.nieve,.cuenta").forEach((e) => e.remove());
    if (reloj) { clearInterval(reloj); reloj = null; }
  }

  function aplicar(id) {
    if (!valido(id)) id = "natural";
    if (id === actual) return;
    actual = id;
    html.dataset.tema = id;
    hoja(id);
    limpiar();
    const cab = document.querySelector("header.cab");
    // Título del carrito
    const tp = document.getElementById("pedTitulo");
    if (tp) tp.textContent = C.TITULO_PEDIDO || (info(id) || {}).titulo || "Tu pedido";
    // Cinta de anuncios
    if (C.CINTA && cab) {
      const frases = [].concat(C.CINTA).filter(Boolean);
      const cinta = nuevo("div", "cinta-tema"); cinta.setAttribute("role", "note");
      const fila = (oculta) => { const f = nuevo("div", "cinta-fila"); if (oculta) f.setAttribute("aria-hidden", "true"); frases.forEach((t) => f.append(nuevo("span", "", t))); return f; };
      const pista = nuevo("div", "cinta-pista"); pista.append(fila(false), fila(true)); cinta.append(pista);
      if (C.CINTA_ARRIBA) cab.before(cinta); else cab.after(cinta);
    }
    if (id === "navidad") navidad(cab);
    requestAnimationFrame(() => ajustarMarca());
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) { const f = getComputedStyle(cab || document.body).backgroundColor; if (f && f !== "rgba(0, 0, 0, 0)") meta.content = f; }
  }

  function navidad(cab) {
    if (cab) {
      const g = nuevo("div", "guirnalda"); g.setAttribute("aria-hidden", "true");
      for (let i = 0; i < 28; i++) g.append(nuevo("i"));
      cab.append(g);
      const marca = cab.querySelector(".marca");
      if (marca) {
        const ns = "http://www.w3.org/2000/svg", sv = document.createElementNS(ns, "svg");
        sv.setAttribute("viewBox", "0 0 64 52"); sv.setAttribute("class", "gorro"); sv.setAttribute("aria-hidden", "true");
        sv.innerHTML = '<path d="M8 40C12 18 26 6 44 8c8 1 13 7 14 15-6-4-11-3-14 2l-2 15z" fill="#d61f2c"/><path d="M8 40C12 18 26 6 44 8" fill="none" stroke="#9e0f19" stroke-width="2" opacity=".35"/><rect x="2" y="36" width="46" height="12" rx="6" fill="#fff"/><circle cx="56" cy="27" r="7" fill="#fff"/>';
        marca.append(sv);
      }
    }
    if (!quieto) {
      const n = nuevo("div", "nieve"); n.setAttribute("aria-hidden", "true");
      const cant = window.innerWidth < 700 ? 18 : 34;
      for (let i = 0; i < cant; i++) {
        const c = nuevo("i"), t = 3 + Math.random() * 5;
        c.style.left = (Math.random() * 100).toFixed(2) + "%";
        c.style.width = c.style.height = t.toFixed(1) + "px";
        c.style.animationDuration = (9 + Math.random() * 10).toFixed(1) + "s";
        c.style.animationDelay = (-Math.random() * 18).toFixed(1) + "s";
        c.style.opacity = (0.45 + Math.random() * 0.5).toFixed(2);
        n.append(c);
      }
      document.body.append(n);
    }
    const ref = document.getElementById("portada") || cab;
    if (!ref) return;
    const caja = nuevo("section", "cuenta"), env = nuevo("div", "envoltura"), txt = nuevo("div", "cuenta-txt");
    const tit = nuevo("p", "cuenta-tit"), sub = nuevo("p", "cuenta-sub"), rl = nuevo("div", "cuenta-reloj");
    txt.append(tit, sub);
    const celda = (et) => { const d = nuevo("div", "celda"); const b = nuevo("b", "", "00"); d.append(b, nuevo("span", "", et)); rl.append(d); return b; };
    const dd = celda("días"), hh = celda("horas"), mm = celda("min");
    env.append(txt, rl); caja.append(env); ref.after(caja);
    const dos = (x) => String(x).padStart(2, "0");
    function pintar() {
      const ahora = new Date(), y = ahora.getFullYear();
      const nochebuena = new Date(y, 11, 24, 21, 0, 0), anio = new Date(y + 1, 0, 1, 0, 0, 0);
      let meta, nombre, limite;
      if (ahora < nochebuena && ahora.getMonth() >= 10) { meta = nochebuena; nombre = "Nochebuena"; limite = C.NAVIDAD_LIMITE || "Pedí hasta el 23/12 y llega a tiempo para la mesa"; }
      else if (ahora.getMonth() === 11) { meta = anio; nombre = "Año Nuevo"; limite = C.ANIO_LIMITE || "Pedí hasta el 30/12 para recibir el brindis a tiempo"; }
      else { caja.hidden = true; return; }
      const r = Math.max(0, meta - ahora), d = Math.floor(r / 864e5), h = Math.floor(r / 36e5) % 24, m = Math.floor(r / 6e4) % 60;
      tit.textContent = `Faltan ${d} ${d === 1 ? "día" : "días"} para ${nombre}`; sub.textContent = limite;
      dd.textContent = dos(d); hh.textContent = dos(h); mm.textContent = dos(m);
      caja.setAttribute("aria-label", `Cuenta regresiva: ${tit.textContent}`);
    }
    pintar(); reloj = setInterval(pintar, 30000);
  }

  /* ---------- logo y nombre del encabezado ----------
     ajustes.logo: logo subido desde el panel. ajustes.logo_modo: "ambos" | "logo" | "nombre". */
  const imgBase = document.querySelector(".cab .marca img");
  const srcBase = imgBase ? imgBase.getAttribute("src") : "";
  function marca(aj) {
    const m = document.querySelector(".cab .marca"); if (!m) return;
    const img = m.querySelector("img");
    m.dataset.logo = ["ambos", "logo", "nombre"].includes(aj && aj.logo_modo) ? aj.logo_modo : "ambos";
    if (img) {
      if (aj && aj.logo) { img.src = aj.logo; m.classList.add("propio"); }
      else { if (srcBase) img.src = srcBase; m.classList.remove("propio"); }
    }
    ajustarMarca();
  }
  // El nombre va en UNA línea: si no entra, se achica (hasta 15 px).
  // Si es tan largo que ni así entra (ej. "Entre Yerbas y Otras Yerbas"), pasa a dos renglones
  // pegados y centrados, nunca con "…" ni bajando sobre la portada.
  function ajustarMarca() {
    const s = document.querySelector(".cab .marca span"); if (!s) return;
    s.classList.remove("dos"); s.style.fontSize = ""; s.style.width = "";
    const base = parseFloat(getComputedStyle(s).fontSize) || 20, min = Math.min(base, 15);
    let f = base, n = 0;
    const cs = getComputedStyle(s), aire = () => (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const r = document.createRange(); r.selectNodeContents(s);
    const lineas = () => Math.max(0, ...[...r.getClientRects()].map((x) => x.width)); // medida exacta, con decimales
    const ancho = () => lineas() > s.getBoundingClientRect().width - aire() + 0.05;
    while (ancho() && f > min && n++ < 40) { f -= 1; s.style.fontSize = f + "px"; }
    if (ancho()) {
      s.classList.add("dos"); f = Math.min(base, 20); s.style.fontSize = f + "px"; n = 0;
      while ((ancho() || s.scrollHeight > s.clientHeight + 1) && f > 11 && n++ < 40) { f -= 1; s.style.fontSize = f + "px"; }
      // en dos renglones la caja se ajusta al texto: si no, sobra aire solo del lado derecho
      const w = lineas(); if (w) s.style.width = Math.ceil(w + aire()) + 1 + "px";
    } else if (n) s.style.fontSize = (f - 0.5) + "px"; // un pelito de margen
  }
  if (document.fonts) { if (document.fonts.ready) document.fonts.ready.then(ajustarMarca); document.fonts.addEventListener?.("loadingdone", ajustarMarca); }
  // la hoja del tema puede terminar de cargar después: se vuelve a medir
  window.addEventListener("load", () => ajustarMarca());
  document.querySelectorAll('link[href*="css/tema-"]').forEach((l) => l.addEventListener("load", () => ajustarMarca()));
  let espera; window.addEventListener("resize", () => { clearTimeout(espera); espera = setTimeout(ajustarMarca, 150); });

  // Aviso de vista previa (cuando el dueño toca "Probar" en el panel)
  function avisoPrevia() {
    if (!previa) return;
    const t = info(previa), b = nuevo("div", "aviso-previa");
    b.setAttribute("role", "status");
    b.append(nuevo("span", "", `Vista previa: diseño «${t ? t.nombre : previa}»`));
    const x = nuevo("button", "", "Cerrar"); x.type = "button";
    x.onclick = () => { try { window.close(); } catch {} b.remove(); };
    b.append(x); document.body.append(b);
  }

  window.Tema = {
    aplicar,
    // la llama catalogo.js cuando llegan los ajustes guardados
    marca,
    desdeAjustes(aj) {
      marca(aj);
      if (previa) return;
      let id = valido(aj && aj.tema) ? aj.tema : (valido(C.TEMA) ? C.TEMA : (html.dataset.tema || "natural"));
      // "Fiestas automático": del 1/12 al 6/1 se usa el diseño navideño
      const h = new Date(), m = h.getMonth(), d = h.getDate();
      if (aj && aj.tema_fiestas && (m === 11 || (m === 0 && d <= 6))) id = "navidad";
      try { localStorage.setItem("ey_tema", id); } catch {}
      aplicar(id);
    }
  };
  aplicar(previa || html.dataset.tema || C.TEMA || "natural");
  avisoPrevia();
  // ajustes guardados: pueden haber llegado antes de que cargue este archivo
  if (window.EY_AJUSTES) window.Tema.desdeAjustes(window.EY_AJUSTES);
  document.addEventListener("ey:ajustes", (e) => window.Tema.desdeAjustes(e.detail));
})();
