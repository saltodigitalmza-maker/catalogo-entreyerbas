/* Panel → Ajustes → "Logo y nombre".
   El dueño sube su logo (PNG, JPG, WebP o SVG). Acá se procesa solo:
   - recorta los bordes vacíos (transparentes o blancos), así el logo no queda chiquito con aire alrededor;
   - lo deja de 180 px de alto como máximo (3 veces lo que mide en el encabezado, para que se vea nítido en celulares);
   - lo guarda como PNG para no perder el fondo transparente.
   En el catálogo se muestra a 40 px de alto (44 px si es "solo logo"), siempre dentro de la barra de arriba. */
(function () {
  const panel = document.getElementById("panelAj");
  if (!panel) return;
  const C = window.CONFIG || {};
  const ALTO_MAX = 180, ANCHO_MAX = 720;
  const MODOS = [
    ["ambos", "Logo y nombre", "Ideal si tu logo es un ícono o un círculo."],
    ["logo", "Solo logo", "Ideal si tu logo ya tiene el nombre escrito."],
    ["nombre", "Solo nombre", "Sin imagen, con la tipografía del diseño."],
  ];
  const el = (tag, attrs = {}, ...hijos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "text") e.textContent = v; else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v === true ? "" : v);
    }
    hijos.flat().filter(Boolean).forEach((h) => e.append(h));
    return e;
  };
  const caja = el("div", { id: "bloqueLogo", "data-sec": "logo" });
  panel.prepend(caja);
  const archivo = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/svg+xml", hidden: true });
  caja.append(archivo);
  let estado = "";

  /* ---------- procesar la imagen ---------- */
  async function procesar(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error("No pudimos abrir esa imagen.")); i.src = url; });
      let W = img.naturalWidth || 600, H = img.naturalHeight || 600;
      const k0 = Math.min(1, 2000 / Math.max(W, H)); W = Math.round(W * k0); H = Math.round(H * k0);
      const c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d"); x.drawImage(img, 0, 0, W, H);
      // recorte de bordes vacíos: transparentes, o casi blancos si la imagen no tiene transparencia
      const d = x.getImageData(0, 0, W, H).data;
      let transparente = false;
      for (let i = 3; i < d.length; i += 4 * 97) if (d[i] < 250) { transparente = true; break; }
      const vacio = (p) => transparente ? d[p + 3] < 12 : (d[p] > 244 && d[p + 1] > 244 && d[p + 2] > 244);
      let t = 0, b = H - 1, l = 0, r = W - 1;
      const filaVacia = (y) => { for (let xx = 0; xx < W; xx++) if (!vacio((y * W + xx) * 4)) return false; return true; };
      const colVacia = (xx) => { for (let y = t; y <= b; y++) if (!vacio((y * W + xx) * 4)) return false; return true; };
      while (t < b && filaVacia(t)) t++;
      while (b > t && filaVacia(b)) b--;
      while (l < r && colVacia(l)) l++;
      while (r > l && colVacia(r)) r--;
      const m = Math.round(Math.max(r - l, b - t) * 0.04); // un poquito de aire
      l = Math.max(0, l - m); t = Math.max(0, t - m); r = Math.min(W - 1, r + m); b = Math.min(H - 1, b + m);
      const sw = r - l + 1, sh = b - t + 1;
      const k = Math.min(1, ALTO_MAX / sh, ANCHO_MAX / sw);
      const o = document.createElement("canvas"); o.width = Math.max(1, Math.round(sw * k)); o.height = Math.max(1, Math.round(sh * k));
      const ox = o.getContext("2d"); ox.imageSmoothingQuality = "high"; ox.drawImage(c, l, t, sw, sh, 0, 0, o.width, o.height);
      // sin transparencia: borra el fondo blanco que toca los bordes (así no queda un recuadro blanco sobre encabezados de color)
      if (!transparente) quitarFondoBlanco(ox, o.width, o.height);
      const blob = await new Promise((ok) => o.toBlob(ok, "image/png"));
      return { blob, ancho: o.width, alto: o.height, ratio: o.width / o.height };
    } finally { URL.revokeObjectURL(url); }
  }

  function quitarFondoBlanco(x, w, h) {
    const im = x.getImageData(0, 0, w, h), d = im.data, visto = new Uint8Array(w * h), cola = [];
    const blanco = (i) => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) > 228;
    for (let xx = 0; xx < w; xx++) cola.push(xx, (h - 1) * w + xx);
    for (let y = 0; y < h; y++) cola.push(y * w, y * w + w - 1);
    while (cola.length) {
      const i = cola.pop();
      if (visto[i] || !blanco(i)) continue;
      visto[i] = 1;
      const m = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
      d[i * 4 + 3] = m > 245 ? 0 : Math.round(255 * (245 - m) / 17); // borde suave
      const xx = i % w, y = (i - xx) / w;
      if (xx > 0) cola.push(i - 1); if (xx < w - 1) cola.push(i + 1); if (y > 0) cola.push(i - w); if (y < h - 1) cola.push(i + w);
    }
    x.putImageData(im, 0, 0);
  }

  async function guardar(cambios, msj) {
    const aj = Admin.ajustes();
    const viejo = aj.logo;
    Object.assign(aj, cambios);
    try {
      await Datos.guardarAjustes(aj);
      if ("logo" in cambios && viejo && viejo !== aj.logo && /^https:/.test(viejo) && Datos.borrarFoto) Datos.borrarFoto(viejo).catch(() => {});
      Admin.avisar(msj);
    } catch (e) { Object.assign(aj, { logo: viejo }); Admin.avisar("No se pudo guardar: " + e.message); }
    pintar();
  }

  archivo.onchange = async () => {
    const f = archivo.files[0]; archivo.value = "";
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) { estado = "La imagen pesa más de 8 MB. Probá con una más liviana."; return pintar(); }
    estado = "Preparando tu logo…"; pintar();
    try {
      const p = await procesar(f);
      const u = await Datos.subirLogo(p.blob);
      const aj = Admin.ajustes();
      // si es muy apaisado (más de 2,6 veces más ancho que alto) seguro ya trae el nombre: sugerimos "Solo logo"
      const modo = !aj.logo && p.ratio > 2.6 ? "logo" : (aj.logo_modo || "ambos");
      estado = p.ratio > 2.6 ? "Tu logo es apaisado: lo pusimos en “Solo logo” para que se lea bien." : "";
      await guardar({ logo: u, logo_modo: modo }, "Logo actualizado ✓");
    } catch (e) { estado = e.message || "No pudimos subir el logo."; pintar(); }
  };

  /* ---------- vista ---------- */
  function pintar() {
    if (!window.Admin) return;
    const aj = Admin.ajustes();
    const modo = aj.logo_modo || "ambos";
    const src = aj.logo || "img/logo-circulo.png";
    const nombre = C.NOMBRE || (document.querySelector(".marca span, .cab-panel b") || {}).textContent || "Tu tienda";
    const vista = el("div", { class: "logo-vista", "data-logo": modo, "aria-label": "Así se ve en el catálogo" },
      el("span", { class: "logo-ico", "aria-hidden": "true" }),
      el("div", { class: "logo-marca" + (aj.logo ? " propio" : "") },
        modo !== "nombre" ? el("img", { src, alt: "" }) : null,
        modo !== "logo" ? el("b", { text: nombre }) : null),
      el("span", { class: "logo-ico", "aria-hidden": "true" }));
    caja.replaceChildren(...[archivo,
      el("p", { class: "mini-t", text: "Así se ve en el encabezado del catálogo" }),
      vista,
      el("div", { class: "logo-acc" },
        el("button", { type: "button", class: "btn salvia", text: aj.logo ? "Cambiar logo" : "Subir logo", onclick: () => archivo.click() }),
        aj.logo ? el("button", { type: "button", class: "btn claro", text: "Quitar logo", onclick: () => guardar({ logo: null }, "Logo quitado") }) : null),
      estado ? el("p", { class: "ayuda logo-estado", role: "status", text: estado }) : null,
      el("fieldset", { class: "logo-modos" },
        el("legend", { text: "Qué mostrar arriba" }),
        ...MODOS.map(([v, t, ayuda]) => el("label", { class: "logo-modo" },
          el("input", { type: "radio", name: "logoModo", value: v, checked: modo === v, onchange: () => guardar({ logo_modo: v }, `Listo: ${t.toLowerCase()} ✓`) }),
          el("span", {}, el("b", { text: t }), el("small", { text: ayuda }))))),
      el("div", { class: "logo-consejo" },
        el("b", { text: "Recomendación para que quede perfecto" }),
        el("ul", {},
          el("li", {}, "Formato ", el("b", { text: "PNG con fondo transparente" }), " (si no tenés, JPG con fondo blanco también sirve)."),
          el("li", {}, "Al menos ", el("b", { text: "500 px" }), " de ancho. Cuadrado, redondo o apaisado."),
          el("li", { text: "No hace falta recortarlo: sacamos solos los bordes vacíos y lo ajustamos a la altura de la barra (40 px), así nunca tapa la portada." }),
          el("li", { text: "Si tu logo ya tiene el nombre escrito, elegí “Solo logo”." })))].filter(Boolean));
  }

  document.addEventListener("ey:panel", pintar);
  if (window.Admin) pintar();
})();
