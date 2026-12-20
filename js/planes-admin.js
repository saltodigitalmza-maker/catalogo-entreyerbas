/* Funciones de los planes Pro y Max en el panel (ver planes-base.js). */
(() => {
  const P = window.Planes; if (!P) return;
  const { el, plata, precioFinal, tieneDescuento, porcentaje, sinPrecio, agotado } = window.Util;
  const $ = (id) => document.getElementById(id);
  const A = () => window.Admin;
  const main = document.querySelector("#vistaPanel main");

  /* ---------- barra "Demo de planes" ---------- */
  if (P.demo) {
    const pills = el("div", { class: "plan-pills" }, ...P.ORDEN.map((k) => el("a", { href: P.link("admin.html", k), class: "plan-pill" + (k === P.plan ? " activo" : ""), text: P.NOMBRES[k] })));
    main.prepend(el("div", { class: "plan-barra plan-barra-admin" }, el("div", { class: "plan-fila" }, el("span", { class: "plan-tit", text: "Demo de planes" }), pills)));
    const ver = document.querySelector('.cab-admin a[href="index.html"]'); if (ver) ver.href = P.link("index.html", P.plan);
  }
  if (!P.tiene("pro")) return;

  /* ---------- pestañas extra ---------- */
  const tabs = document.querySelector(".pestanas");
  const extra = [];
  const ICONOS = {
    Est: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    Rev: '<path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20"/><circle cx="10" cy="8" r="3.5"/><path d="M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3M15.5 4.7a3.5 3.5 0 0 1 0 6.6"/>'
  };
  function nuevaPestana(id, texto, pintar) {
    const b = el("button", { class: "pestana", role: "tab", id: "tab" + id, "aria-selected": "false" });
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("viewBox", "0 0 24 24"); svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = ICONOS[id] || ""; b.append(svg, el("span", { text: texto }));
    const sec = el("section", { id: "panel" + id, hidden: "" });
    tabs.insertBefore(b, $("tabAj")); $("panelAj").after(sec);
    extra.push({ b, sec });
    b.addEventListener("click", () => {
      ["tabProd", "tabAj"].forEach((t) => $(t).setAttribute("aria-selected", "false"));
      $("panelProd").hidden = true; $("panelAj").hidden = true;
      extra.forEach((x) => { x.b.setAttribute("aria-selected", String(x.b === b)); x.sec.hidden = x.b !== b; });
      pintar(sec);
    });
  }
  ["tabProd", "tabAj"].forEach((t) => $(t).addEventListener("click", () => extra.forEach((x) => { x.b.setAttribute("aria-selected", "false"); x.sec.hidden = true; })));

  /* ---------- hoja (capa) del panel ---------- */
  function hoja(id, titulo) {
    let c = $(id);
    if (!c) {
      c = el("div", { class: "capa", id, role: "dialog", "aria-modal": "true", "aria-label": titulo },
        el("div", { class: "hoja hoja-ancha" }, el("div", { class: "hoja-cab" }, el("h2", { text: titulo }), el("button", { class: "icono", "aria-label": "Cerrar", onclick: () => cerrar(id), text: "✕" })), el("div", { class: "hoja-cuerpo" })));
      c.addEventListener("click", (e) => { if (e.target === c) cerrar(id); });
      document.body.append(c);
    }
    c.classList.add("abierta"); document.body.style.overflow = "hidden";
    return c.querySelector(".hoja-cuerpo");
  }
  function cerrar(id) { $(id)?.classList.remove("abierta"); document.body.style.overflow = ""; }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") document.querySelectorAll(".capa.plan.abierta, #capaSubir.abierta, #capaImportar.abierta").forEach((c) => cerrar(c.id)); });
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
  const numero = (v) => { if (typeof v === "number") return v; const s = String(v || "").replace(/[^\d,.-]/g, ""); if (!s) return NaN; const t = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : (/\.\d{3}$/.test(s) ? s.replace(/\./g, "") : s); return Number(t); };

  /* =========================================================
     ESTADÍSTICAS
     ========================================================= */
  nuevaPestana("Est", "Estadísticas", (sec) => {
    const prods = A().productos();
    const e = P.estadisticas(prods, 30);
    const ult = e.serie.slice(-14), max = Math.max(...ult.map((x) => x.visitas));
    const W = 560, H = 170, bw = W / ult.length;
    const barras = ult.map((x, i) => { const h = Math.max(4, (x.visitas / max) * (H - 34)); const d = new Date(x.fecha + "T12:00:00");
      return `<g><rect x="${i * bw + 5}" y="${H - 20 - h}" width="${bw - 10}" height="${h}" rx="5" fill="#71764e"/><text x="${i * bw + bw / 2}" y="${H - 22 - h - 4}" text-anchor="middle" font-size="11" fill="#2c2f23" font-weight="600">${x.visitas}</text><text x="${i * bw + bw / 2}" y="${H - 4}" text-anchor="middle" font-size="10.5" fill="#6d6c5e">${d.getDate()}/${d.getMonth() + 1}</text></g>`; }).join("");
    const grafico = el("div", { class: "est-graf" }); grafico.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visitas por día, últimos 14 días">${barras}</svg>`;
    const top = (arr, sufijo) => el("ol", { class: "est-top" }, ...arr.slice(0, 5).map(({ p, n }) => el("li", {}, (p.imagenes || [])[0] ? el("img", { src: p.imagenes[0], alt: "" }) : el("i"), el("span", { text: p.titulo }), el("b", { text: `${n} ${sufijo}` }))));
    sec.replaceChildren(
      el("p", { class: "est-nota", text: "Últimos 30 días. En la demo se combinan datos de ejemplo con lo que hagas en el catálogo desde este navegador." }),
      el("div", { class: "est-kpis" },
        kpi("Visitas al catálogo", e.visitas.toLocaleString("es-AR")),
        kpi("Pedidos por WhatsApp", e.pedidosWsp),
        kpi("Pagos con Mercado Pago", e.pagosMp),
        kpi("Visitas que terminan en pedido", e.conversion.toFixed(1).replace(".", ",") + " %")),
      el("h3", { class: "est-sub", text: "Visitas por día" }), grafico,
      el("div", { class: "est-dos" },
        el("div", {}, el("h3", { class: "est-sub", text: "Productos más vistos" }), top(e.vistas, "vistas")),
        el("div", {}, el("h3", { class: "est-sub", text: "Más agregados al pedido" }), top(e.agregados, "veces"))));
  });
  const kpi = (t, v) => el("div", { class: "est-kpi" }, el("small", { text: t }), el("b", { text: String(v) }));

  /* =========================================================
     HERRAMIENTAS PRO en Productos
     ========================================================= */
  const herr = el("div", { class: "herr-pro" },
    el("span", { class: "herr-tit", text: "Herramientas Pro" }),
    el("button", { type: "button", class: "btn claro", onclick: () => subirPrecios(), text: "Aumentar precios" }),
    el("button", { type: "button", class: "btn claro", onclick: () => importar(), text: "Importar Excel" }),
    el("button", { type: "button", class: "btn claro", onclick: (e) => listaPdf(e.currentTarget), text: "Lista de precios PDF" }));
  document.querySelector("#panelProd .herr").after(herr);

  /* ---------- aumento masivo ---------- */
  function subirPrecios() {
    const prods = A().productos();
    const cats = [...new Set(prods.map((p) => p.categoria).filter(Boolean))].sort();
    const cuerpo = hoja("capaSubir", "Aumentar precios");
    cuerpo.closest(".capa").classList.add("plan");
    const tipo = el("select", {}, el("option", { value: "pct", text: "Porcentaje (%)" }), el("option", { value: "monto", text: "Monto fijo ($)" }));
    const valor = el("input", { type: "number", inputmode: "decimal", min: "0", step: "1", value: "10" });
    const alcance = el("select", {}, el("option", { value: "", text: "Todos los productos" }), ...cats.map((c) => el("option", { value: c, text: "Solo " + c })));
    const redondeo = el("select", {}, el("option", { value: "1", text: "Sin redondeo" }), el("option", { value: "10", text: "A $10" }), el("option", { value: "100", text: "A $100" }));
    redondeo.value = "100";
    const vista = el("div", { class: "subir-vista" });
    const btn = el("button", { type: "button", class: "btn salvia ancho", text: "Aplicar aumento" });
    const undo = P.leer(P.K.undo, null);
    const deshacer = undo ? el("button", { type: "button", class: "btn claro ancho", style: "margin-top:10px", text: `Deshacer el último aumento (${undo.texto})` }) : null;
    const calc = () => {
      const v = Number(valor.value) || 0, r = Number(redondeo.value);
      return prods.filter((p) => !sinPrecio(p) && (!alcance.value || p.categoria === alcance.value)).map((p) => {
        const nuevo = Math.max(0, Math.round((tipo.value === "pct" ? p.precio * (1 + v / 100) : Number(p.precio) + v) / r) * r);
        return { p, antes: Number(p.precio), nuevo };
      });
    };
    const pintar = () => {
      const filas = calc();
      vista.replaceChildren(el("p", { class: "ayuda", text: `${filas.length} productos. Los descuentos en % se mantienen.` }),
        el("table", { class: "tabla" }, el("thead", {}, el("tr", {}, el("th", { text: "Producto" }), el("th", { text: "Antes" }), el("th", { text: "Después" }))),
          el("tbody", {}, ...filas.map((f) => el("tr", {}, el("td", { text: f.p.titulo }), el("td", { text: plata(f.antes) }), el("td", {}, el("b", { text: plata(f.nuevo) })))))));
      btn.disabled = !filas.length || !(Number(valor.value) > 0);
    };
    [tipo, valor, alcance, redondeo].forEach((x) => x.addEventListener("input", pintar));
    btn.onclick = async () => {
      const filas = calc(); btn.disabled = true; btn.textContent = "Aplicando…";
      P.guardar(P.K.undo, { texto: `${tipo.value === "pct" ? valor.value + "%" : plata(Number(valor.value))}${alcance.value ? " en " + alcance.value : ""}`, precios: filas.map((f) => ({ id: f.p.id, precio: f.antes })) });
      for (const f of filas) await Datos.guardarProducto({ ...f.p, precio: f.nuevo });
      await A().cargar(); cerrar("capaSubir"); A().avisar(`Precios actualizados en ${filas.length} productos ✓`);
    };
    if (deshacer) deshacer.onclick = async () => {
      const u = P.leer(P.K.undo, null); if (!u) return;
      for (const x of u.precios) { const p = A().productos().find((y) => y.id === x.id); if (p) await Datos.guardarProducto({ ...p, precio: x.precio }); }
      P.guardar(P.K.undo, null); await A().cargar(); cerrar("capaSubir"); A().avisar("Volvieron los precios anteriores ✓");
    };
    /* --- modo "Un producto": buscar, elegir y cargar el precio a mano --- */
    const busca = el("input", { type: "search", placeholder: "Buscar producto por nombre…", "aria-label": "Buscar producto", autocomplete: "off" });
    const resultados = el("div", { class: "uno-res", role: "listbox", "aria-label": "Productos encontrados" });
    const elegido = el("div", { class: "uno-elegido", hidden: "" });
    let prodUno = null;
    const modoUno = el("select", {}, el("option", { value: "nuevo", text: "Nuevo precio" }), el("option", { value: "pct", text: "Aumento %" }), el("option", { value: "monto", text: "Aumento $" }));
    const valorUno = el("input", { type: "number", inputmode: "decimal", min: "0", step: "1", placeholder: "0" });
    const vistaUno = el("div", { class: "uno-vista" });
    const btnUno = el("button", { type: "button", class: "btn salvia ancho", text: "Guardar precio", disabled: "" });
    const nuevoUno = () => {
      if (!prodUno) return NaN; const v = Number(valorUno.value), a = Number(prodUno.precio) || 0;
      if (!(v > 0)) return NaN;
      return Math.max(0, Math.round(modoUno.value === "nuevo" ? v : modoUno.value === "pct" ? a * (1 + v / 100) : a + v));
    };
    const pintarUno = () => {
      const n = nuevoUno(), a = prodUno ? Number(prodUno.precio) || 0 : 0;
      vistaUno.replaceChildren(...(prodUno && n >= 0 ? [el("span", { text: a ? plata(a) : "Sin precio" }), el("i", { text: "→", "aria-hidden": "true" }), el("b", { text: plata(n) }),
        a ? el("small", { text: `${n >= a ? "+" : "−"}${Math.abs(Math.round(((n - a) / a) * 100))}%` }) : null] : [el("span", { class: "ayuda", text: "Cargá el valor para ver cómo queda." })]));
      btnUno.disabled = !(prodUno && n >= 0 && n !== a);
    };
    const elegir = (p) => {
      prodUno = p; busca.value = ""; resultados.replaceChildren();
      elegido.hidden = false;
      elegido.replaceChildren(
        el("img", { src: (p.imagenes || [])[0] || "img/logo.jpg", alt: "" }),
        el("div", {}, el("b", { text: p.titulo }), el("span", { text: sinPrecio(p) ? "Sin precio cargado" : `Precio actual: ${plata(p.precio)}${tieneDescuento(p) ? ` · con descuento ${plata(precioFinal(p))}` : ""}` })),
        el("button", { type: "button", class: "enlace", text: "Cambiar", onclick: () => { prodUno = null; elegido.hidden = true; pintarUno(); busca.focus(); } }));
      modoUno.value = "nuevo"; valorUno.value = sinPrecio(p) ? "" : String(p.precio); pintarUno(); valorUno.focus(); valorUno.select();
    };
    busca.addEventListener("input", () => {
      const q = norm(busca.value);
      if (!q) { resultados.replaceChildren(); return; }
      const hits = prods.filter((p) => norm(p.titulo + " " + (p.categoria || "")).includes(q)).slice(0, 8);
      resultados.replaceChildren(...(hits.length ? hits.map((p) => el("button", { type: "button", class: "uno-hit", role: "option", onclick: () => elegir(p) },
        el("img", { src: (p.imagenes || [])[0] || "img/logo.jpg", alt: "" }), el("span", { text: p.titulo }), el("b", { text: sinPrecio(p) ? "—" : plata(p.precio) })))
        : [el("p", { class: "ayuda", text: "No hay productos con ese nombre." })]));
    });
    busca.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); resultados.querySelector(".uno-hit")?.click(); } });
    modoUno.addEventListener("change", () => { valorUno.value = modoUno.value === "nuevo" && prodUno && !sinPrecio(prodUno) ? String(prodUno.precio) : ""; pintarUno(); valorUno.focus(); });
    valorUno.addEventListener("input", pintarUno);
    btnUno.onclick = async () => {
      const n = nuevoUno(); if (!prodUno || !(n >= 0)) return;
      btnUno.disabled = true; btnUno.textContent = "Guardando…";
      P.guardar(P.K.undo, { texto: `${prodUno.titulo}: ${plata(Number(prodUno.precio) || 0)} → ${plata(n)}`, precios: [{ id: prodUno.id, precio: Number(prodUno.precio) || 0 }] });
      await Datos.guardarProducto({ ...prodUno, precio: n });
      await A().cargar(); cerrar("capaSubir"); A().avisar(`Nuevo precio de “${prodUno.titulo}”: ${plata(n)} ✓`);
    };
    const panelUno = el("div", { class: "uno" },
      el("label", { class: "campo" }, el("span", { text: "Producto" }), busca), resultados, elegido,
      el("div", { class: "dos" }, el("label", { class: "campo" }, el("span", { text: "Cómo cambiar el precio" }), modoUno), el("label", { class: "campo" }, el("span", { text: "Valor" }), valorUno)),
      vistaUno, btnUno);
    const panelVarios = el("div", {},
      el("div", { class: "dos" }, el("label", { class: "campo" }, el("span", { text: "Tipo de aumento" }), tipo), el("label", { class: "campo" }, el("span", { text: "Valor" }), valor)),
      el("div", { class: "dos" }, el("label", { class: "campo" }, el("span", { text: "Aplicar a" }), alcance), el("label", { class: "campo" }, el("span", { text: "Redondear" }), redondeo)),
      vista, btn);
    const segVarios = el("button", { type: "button", role: "tab", "aria-selected": "true", text: "Varios productos" });
    const segUno = el("button", { type: "button", role: "tab", "aria-selected": "false", text: "Un producto" });
    const modo = (uno) => { segUno.setAttribute("aria-selected", String(uno)); segVarios.setAttribute("aria-selected", String(!uno)); panelUno.hidden = !uno; panelVarios.hidden = uno; if (uno) setTimeout(() => (prodUno ? valorUno : busca).focus(), 30); };
    segVarios.onclick = () => modo(false); segUno.onclick = () => modo(true);
    cuerpo.replaceChildren(el("div", { class: "seg", role: "tablist", "aria-label": "Qué precios cambiar" }, segVarios, segUno), panelVarios, panelUno, ...[deshacer].filter(Boolean));
    modo(false); pintar(); pintarUno();
  }

  /* ---------- lista de precios en PDF ---------- */
  async function imagenJpg(src, lado = 160, png = false) {
    return new Promise((ok) => {
      const img = new Image(); img.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = lado; const x = c.getContext("2d"); if (!png) { x.fillStyle = "#fff"; x.fillRect(0, 0, lado, lado); }
        const s = Math.min(img.width, img.height); x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, lado, lado); ok(png ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.82)); } catch { ok(null); } };
      img.onerror = () => ok(null); img.src = src;
    });
  }
  async function listaPdf(boton) {
    if (!window.jspdf) { A().avisar("No se pudo cargar el generador de PDF."); return; }
    const txt = boton.textContent; boton.disabled = true; boton.textContent = "Armando PDF…";
    try {
      const prods = A().productos().filter((p) => p.activo !== false);
      const aj = A().ajustes() || {};
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const W = 210, M = 14;
      const fecha = new Date().toLocaleDateString("es-AR");
      const logo = await imagenJpg("img/logo-circulo.png", 200, true);
      const fotos = {}; for (const p of prods) fotos[p.id] = (p.imagenes || [])[0] ? await imagenJpg(p.imagenes[0]) : null;
      const cab = () => {
        doc.setFillColor(152, 159, 117); doc.rect(0, 0, W, 30, "F");
        doc.setFillColor(255, 255, 255); doc.circle(M + 9, 15, 10, "F"); if (logo) doc.addImage(logo, "PNG", M, 6, 18, 18);
        doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(19); doc.text("Lista de precios", M + 24, 15);
        doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(`Entre Yerbas y Otras Yerbas · Mendoza · Actualizada al ${fecha}`, M + 24, 21.5);
        doc.setTextColor(44, 47, 35);
      };
      const pie = (n) => {
        doc.setDrawColor(230, 223, 207); doc.line(M, 284, W - M, 284);
        doc.setFontSize(8.5); doc.setTextColor(109, 108, 94);
        doc.text(`Pedidos por WhatsApp: +${String(aj.whatsapp || "").replace(/\D/g, "")}${aj.alias_pago ? `  ·  Alias: ${aj.alias_pago}` : ""}  ·  Precios sujetos a cambios`, M, 289);
        doc.text(`Página ${n}`, W - M, 289, { align: "right" });
      };
      let pag = 1, y = 40; cab();
      const cats = [...new Set(prods.map((p) => p.categoria || "Otros"))];
      for (const cat of cats) {
        if (y > 255) { pie(pag); doc.addPage(); pag++; cab(); y = 40; }
        doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(113, 118, 78); doc.text(cat.toUpperCase(), M, y); y += 3;
        doc.setDrawColor(152, 159, 117); doc.line(M, y, W - M, y); y += 4;
        for (const p of prods.filter((x) => (x.categoria || "Otros") === cat)) {
          if (y > 262) { pie(pag); doc.addPage(); pag++; cab(); y = 40; }
          if (fotos[p.id]) doc.addImage(fotos[p.id], "JPEG", M, y, 17, 17);
          doc.setTextColor(44, 47, 35); doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.text(doc.splitTextToSize(p.titulo, 95)[0], M + 21, y + 6.5);
          doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(109, 108, 94);
          const lineas = doc.splitTextToSize((p.descripcion || "").split("\n")[0], 92);
          doc.text(lineas.length > 1 ? lineas[0].replace(/[\s,.;:]+\S*$/, "") + "…" : (lineas[0] || ""), M + 21, y + 11.5);
          const xd = W - M;
          if (sinPrecio(p)) { doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(44, 47, 35); doc.text("Consultar", xd, y + 8, { align: "right" }); }
          else {
            doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(44, 47, 35); doc.text(plata(precioFinal(p)), xd, y + 8, { align: "right" });
            if (tieneDescuento(p)) { doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(150, 150, 140); const t = plata(p.precio); doc.text(t, xd, y + 13, { align: "right" }); const tw = doc.getTextWidth(t); doc.setDrawColor(150, 150, 140); doc.line(xd - tw, y + 11.8, xd, y + 11.8);
              doc.setFillColor(113, 118, 78); doc.roundedRect(xd - tw - 18, y + 9.6, 15, 4.6, 2.3, 2.3, "F"); doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(7.5); doc.text(`-${porcentaje(p)}% OFF`, xd - tw - 10.5, y + 12.8, { align: "center" }); }
          }
          if (agotado(p)) { doc.setFillColor(44, 47, 35); doc.roundedRect(M + 21, y + 13, 17, 4.6, 2.3, 2.3, "F"); doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.text("AGOTADO", M + 29.5, y + 16.2, { align: "center" }); }
          y += 21; doc.setDrawColor(240, 235, 224); doc.line(M + 21, y - 2, W - M, y - 2);
        }
        y += 4;
      }
      pie(pag);
      doc.save(`Lista de precios Entre Yerbas ${fecha.replace(/\//g, "-")}.pdf`);
      A().avisar("Lista de precios descargada ✓");
    } catch (err) { console.error(err); A().avisar("No se pudo armar el PDF."); }
    finally { boton.disabled = false; boton.textContent = txt; }
  }

  /* ---------- importar desde Excel ---------- */
  function planillaEjemplo() {
    const prods = A().productos();
    const filas = [["Cód. Art.", "Descripción", "Rubro", "P. Venta", "Stock"]];
    prods.forEach((p, i) => { if (sinPrecio(p)) return; filas.push([`YM-${String(101 + i).padStart(4, "0")}`, p.titulo.toUpperCase(), p.categoria || "", Math.round(p.precio * 1.08 / 10) * 10, 10 + (i * 7) % 30]); });
    filas.push(["YM-0201", "CANARIAS SERENA 1 KG", "Estilo uruguayo", 11900, 12], ["YM-0202", "PLAYADITO SUAVE 500 G", "Tradicionales con palo", 4600, 20]);
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(filas), "Artículos");
    XLSX.writeFile(wb, "planilla-de-ejemplo-sistema.xlsx");
  }
  function importar() {
    if (!window.XLSX) { A().avisar("No se pudo cargar el lector de Excel."); return; }
    const cuerpo = hoja("capaImportar", "Importar desde Excel");
    const archivo = el("input", { type: "file", accept: ".xlsx,.xls,.csv", class: "oculto" });
    const zona = el("div", { class: "imp-zona" });
    const pasos = el("div", {});
    const paso1 = () => {
      zona.replaceChildren(el("p", {}, el("b", { text: "1. Subí la planilla de tu sistema de ventas" })),
        el("p", { class: "ayuda", text: "Excel (.xlsx o .xls) o CSV. Cada fila un producto. No hace falta que los códigos coincidan con los del catálogo." }),
        el("div", { class: "dos" }, el("button", { type: "button", class: "btn salvia", onclick: () => archivo.click(), text: "Elegir archivo" }), el("button", { type: "button", class: "btn claro", onclick: planillaEjemplo, text: "Bajar planilla de ejemplo" })));
      pasos.replaceChildren();
    };
    archivo.onchange = async () => {
      const f = archivo.files[0]; archivo.value = ""; if (!f) return;
      try {
        const wb = XLSX.read(await f.arrayBuffer(), { type: "array" });
        const filas = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "", blankrows: false });
        if (filas.length < 2) { A().avisar("La planilla está vacía."); return; }
        mapear(f.name, filas);
      } catch (err) { console.error(err); A().avisar("No se pudo leer el archivo."); }
    };
    function mapear(nombre, filas) {
      const enc = filas[0].map((h, i) => String(h || `Columna ${i + 1}`));
      const busca = (re) => enc.findIndex((h) => re.test(norm(h)));
      const campos = [["nombre", "Nombre del producto", busca(/desc|nombre|producto|articulo|detalle/), true], ["precio", "Precio de venta", busca(/precio|pventa|pvp|venta|importe/), true],
        ["codigo", "Código (opcional)", busca(/^cod|sku|codigo/), false], ["categoria", "Categoría (opcional)", busca(/rubro|categ|familia|linea/), false]];
      const sel = {};
      zona.replaceChildren(el("p", {}, el("b", { text: `2. ¿Qué columna es cada dato? (${nombre})` })),
        el("div", { class: "imp-mapa" }, ...campos.map(([k, t, i, req]) => { sel[k] = el("select", {}, req ? null : el("option", { value: "-1", text: "— No usar —" }), ...enc.map((h, j) => el("option", { value: String(j), text: h }))); sel[k].value = String(i >= 0 ? i : (req ? 0 : -1)); sel[k].onchange = vista; return el("label", { class: "campo" }, el("span", { text: t }), sel[k]); })),
        el("button", { type: "button", class: "btn claro", onclick: paso1, text: "Elegir otro archivo" }));
      function analizar() {
        const prods = A().productos();
        const porCodigo = new Map(prods.filter((p) => p.codigo_externo).map((p) => [norm(p.codigo_externo), p]));
        const porNombre = new Map(prods.map((p) => [norm(p.titulo), p]));
        const ix = (k) => Number(sel[k].value);
        return filas.slice(1).map((f) => {
          const nombreP = String(f[ix("nombre")] || "").trim(), precio = numero(f[ix("precio")]);
          const codigo = ix("codigo") >= 0 ? String(f[ix("codigo")] || "").trim() : "", cat = ix("categoria") >= 0 ? String(f[ix("categoria")] || "").trim() : "";
          if (!nombreP || !(precio >= 0)) return { estado: "revisar", nombreP: nombreP || "(sin nombre)", precio, codigo, cat };
          const p = (codigo && porCodigo.get(norm(codigo))) || porNombre.get(norm(nombreP));
          if (!p) return { estado: "nuevo", nombreP, precio, codigo, cat };
          return { estado: Number(p.precio) === precio ? "igual" : "actualiza", p, nombreP, precio, codigo, cat };
        });
      }
      function vista() {
        const r = analizar();
        const cuenta = (e) => r.filter((x) => x.estado === e).length;
        const ETQ = { actualiza: "Actualiza precio", nuevo: "Producto nuevo", igual: "Sin cambios", revisar: "Revisar fila" };
        const aplicar = el("button", { type: "button", class: "btn salvia ancho", text: `Aplicar cambios (${cuenta("actualiza")} precios, ${cuenta("nuevo")} nuevos)` });
        aplicar.disabled = !cuenta("actualiza") && !cuenta("nuevo");
        aplicar.onclick = async () => {
          aplicar.disabled = true; aplicar.textContent = "Aplicando…";
          for (const x of r) {
            if (x.estado === "actualiza") await Datos.guardarProducto({ ...x.p, precio: x.precio, ...(x.codigo ? { codigo_externo: x.codigo } : {}) });
            else if (x.estado === "igual" && x.codigo && !x.p.codigo_externo) await Datos.guardarProducto({ ...x.p, codigo_externo: x.codigo });
            else if (x.estado === "nuevo") await Datos.guardarProducto({ titulo: x.nombreP.charAt(0) + x.nombreP.slice(1).toLowerCase(), categoria: x.cat, descripcion: "", precio: x.precio, descuento_tipo: "ninguno", descuento_valor: 0, imagenes: [], activo: true, destacado: false, codigo_externo: x.codigo || undefined });
          }
          await A().cargar(); cerrar("capaImportar");
          A().avisar(`Listo: ${cuenta("actualiza")} precios actualizados y ${cuenta("nuevo")} productos nuevos. Sumales las fotos ✓`);
        };
        pasos.replaceChildren(el("p", {}, el("b", { text: "3. Revisá los cambios antes de aplicar" })),
          el("div", { class: "imp-res" }, ...["actualiza", "nuevo", "igual", "revisar"].map((e) => el("span", { class: "imp-chip " + e, text: `${ETQ[e]}: ${cuenta(e)}` }))),
          el("div", { class: "tabla-scroll" }, el("table", { class: "tabla" }, el("thead", {}, el("tr", {}, el("th", { text: "En tu planilla" }), el("th", { text: "En el catálogo" }), el("th", { text: "Precio" }), el("th", { text: "Estado" }))),
            el("tbody", {}, ...r.map((x) => el("tr", { class: x.estado }, el("td", { text: x.nombreP }), el("td", { text: x.p ? x.p.titulo : "—" }),
              el("td", {}, x.p && x.estado === "actualiza" ? el("span", { class: "tachado", text: plata(x.p.precio) + " " }) : null, el("b", { text: x.precio >= 0 ? plata(x.precio) : "?" })),
              el("td", {}, el("span", { class: "imp-chip " + x.estado, text: ETQ[x.estado] }))))))),
          aplicar);
      }
      vista();
    }
    cuerpo.closest(".capa").classList.add("plan");
    cuerpo.replaceChildren(zona, pasos, archivo);
    paso1();
  }

  /* =========================================================
     AJUSTES PRO: Mercado Pago y dominio propio
     ========================================================= */
  const LINK_MP = "https://www.mercadopago.com.ar/herramientas-para-vender/link-de-pago";
  const pasos = (...items) => el("ol", { class: "pro-pasos" }, ...items.map((t) => el("li", {}, el("span", {}, ...(Array.isArray(t) ? t : [t])))));
  const linkExt = (href, texto) => el("a", { class: "btn claro", href, target: "_blank", rel: "noopener noreferrer", text: texto });
  const validoLinkMp = (u) => /^https:\/\/(mpago\.la|mpago\.li|link\.mercadopago\.com\.ar|(www\.)?mercadopago\.com\.ar)\/\S+$/i.test(u.trim());

  /* ---------- Mercado Pago ---------- */
  function tarjetaMp() {
    const mp = P.mp();
    const estado = mp.checkout ? "Checkout conectado" : mp.link ? "Tu link cargado" : "Sin conectar";
    const chk = el("input", { type: "checkbox" }); chk.checked = mp.activo !== false;
    chk.onchange = () => { P.guardarMp({ ...P.mp(), activo: chk.checked }); A().avisar(chk.checked ? "“Pagar con Mercado Pago” visible en el carrito ✓" : "“Pagar con Mercado Pago” oculto en el carrito"); };
    const campo = el("input", { type: "url", inputmode: "url", placeholder: "https://mpago.la/tunegocio", value: mp.link || "", "aria-label": "Tu link de Mercado Pago" });
    const guardarLink = el("button", { type: "button", class: "btn salvia", text: "Guardar link" });
    guardarLink.onclick = () => {
      const v = campo.value.trim();
      if (v && !validoLinkMp(v)) { A().avisar("Pegá el link tal cual te lo da Mercado Pago (empieza con https://mpago.la/ o https://link.mercadopago.com.ar/)."); campo.focus(); return; }
      P.guardarMp({ ...P.mp(), link: v }); A().avisar(v ? "Link de Mercado Pago guardado ✓" : "Link de Mercado Pago quitado"); repintarCards();
    };
    const conectar = el("button", { type: "button", class: "btn mp-btn", text: mp.checkout ? "Desconectar" : "Conectar con Mercado Pago" });
    conectar.onclick = () => {
      if (P.mp().checkout) { P.guardarMp({ ...P.mp(), checkout: null }); A().avisar("Checkout desconectado"); return repintarCards(); }
      P.guardarMp({ ...P.mp(), checkout: { cuenta: "Rosales Martín", fecha: new Date().toISOString() } });
      A().avisar("Simulación: cuenta conectada ✓"); repintarCards();
    };
    return el("div", { class: "pro-card" },
      el("div", { class: "pro-card-cab" }, el("b", { text: "Cobro con Mercado Pago" }), el("span", { class: mp.checkout || mp.link ? "pro-ok" : "pro-pend", text: estado })),
      el("p", { class: "ayuda", text: "Hay dos formas de conectarlo. Podés empezar con la primera hoy mismo y pasar a la segunda cuando quieras." }),
      el("details", { class: "pro-op", open: mp.checkout ? null : "" },
        el("summary", {}, el("b", { text: "1. Tu link de Mercado Pago" }), el("span", { class: "pro-tag", text: "Sin programar" })),
        el("p", { class: "ayuda", text: "Es el link único de tu negocio: el cliente lo abre, escribe el monto y paga con tarjeta, dinero en cuenta o transferencia. En el carrito le mostramos el total para que lo copie." }),
        pasos("Abrí Mercado Pago (app o web) con la cuenta del negocio.", ["Entrá a ", el("b", { text: "Link de pago" }), " y elegí ", el("b", { text: "“Tu link”" }), "."],
          "Poné el nombre del negocio y copiá el link que te da.", "Pegalo acá abajo y tocá “Guardar link”."),
        el("div", { class: "pro-fila" }, linkExt(LINK_MP, "Abrir Link de pago ↗")),
        el("label", { class: "campo" }, el("span", { text: "Tu link" }), campo),
        guardarLink,
        el("p", { class: "ayuda pro-nota", text: "Ojo: como el cliente escribe el monto, revisá que coincida con el total del pedido en el comprobante." })),
      el("details", { class: "pro-op", open: mp.checkout ? "" : null },
        el("summary", {}, el("b", { text: "2. Checkout automático" }), el("span", { class: "pro-tag", text: "Lo activa Salto Digital" })),
        el("p", { class: "ayuda", text: "El cliente paga el total exacto sin escribir nada, y el pedido llega marcado como pagado. Tocás “Conectar”, se abre la página oficial de Mercado Pago, iniciás sesión y autorizás: tu contraseña nunca pasa por el catálogo." }),
        mp.checkout ? el("p", { class: "pro-conectado", text: `Conectado con la cuenta de ${mp.checkout.cuenta}` }) : null,
        conectar,
        el("p", { class: "ayuda pro-nota", text: P.demo ? "En la demo es una simulación. En el catálogo real necesita el servidor que configura Salto Digital; Mercado Pago cobra su comisión por cada venta." : "Necesita el servidor que configura Salto Digital. Mercado Pago cobra su comisión por cada venta." })),
      el("label", { class: "interruptor" }, el("span", { text: "Mostrar “Pagar con Mercado Pago” en el carrito" }), chk));
  }

  /* ---------- dominio propio ---------- */
  const K_DOM = "ey_demo_dominio_v1";
  function tarjetaDominio() {
    const guardado = P.leer(K_DOM, null);
    const nombre = el("input", { type: "text", inputmode: "url", autocomplete: "off", placeholder: "entreyerbas", value: guardado ? guardado.nombre : "", "aria-label": "Nombre del dominio" });
    const ext = el("select", { "aria-label": "Terminación" }, ...[".com.ar", ".ar", ".com"].map((x) => el("option", { value: x, text: x })));
    if (guardado) ext.value = guardado.ext;
    const limpio = () => nombre.value.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\.(com\.ar|ar|com)$/, "").replace(/[^a-z0-9-]/g, "");
    const pasosBox = el("div", { class: "dom-pasos" });
    const pintarPasos = () => {
      const n = limpio(), d = n ? n + ext.value : "tudominio" + ext.value, ar = ext.value !== ".com";
      pasosBox.replaceChildren(
        el("p", { class: "dom-nombre", text: "www." + d }),
        pasos(
          ar ? ["Registralo en ", el("b", { text: "NIC Argentina" }), " con la Clave Fiscal del dueño del negocio, así queda a su nombre. Cuesta un arancel por año."]
             : ["Registralo en ", el("b", { text: "Hostinger" }), " (u otro registrador) a nombre del negocio."],
          ["Avisale a ", el("b", { text: "Salto Digital" }), ": lo agregamos al hosting y te pasamos los 2 servidores de nombre (nameservers)."],
          ar ? ["En nic.ar: buscá ", el("b", { text: d }), " → ", el("b", { text: "Delegar" }), " → ", el("b", { text: "Añadir una nueva delegación" }), " → pegá los 2 servidores → ", el("b", { text: "Ejecutar cambios" }), "."]
             : ["En el panel del dominio, cambiá los nameservers por los 2 que te pasamos."],
          "Esperá hasta 24 horas. El candado (https) se activa solo y listo: tu catálogo se ve en tu dominio."));
    };
    const buscar = el("button", { type: "button", class: "btn salvia", text: "Ver si está disponible" });
    buscar.onclick = async () => {
      const n = limpio(); if (!n) { A().avisar("Escribí el nombre que querés (por ejemplo: entreyerbas)."); nombre.focus(); return; }
      nombre.value = n; P.guardar(K_DOM, { nombre: n, ext: ext.value }); pintarPasos();
      const d = n + ext.value;
      try { await navigator.clipboard.writeText(d); } catch {}
      window.open(ext.value === ".com" ? "https://www.hostinger.com/ar/dominios" : "https://nic.ar/", "_blank", "noopener");
      A().avisar(`Copiamos “${d}”: pegalo en el buscador que se abrió.`);
    };
    [nombre, ext].forEach((x) => x.addEventListener("input", pintarPasos));
    nombre.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); buscar.click(); } });
    pintarPasos();
    return el("div", { class: "pro-card" },
      el("div", { class: "pro-card-cab" }, el("b", { text: "Dominio propio" }), el("span", { class: "pro-pend", text: guardado ? "En proceso" : "Sin dominio" })),
      el("p", { class: "ayuda", text: `Hoy tu catálogo está en ${location.host || "tu dirección de Salto Digital"}. Con un dominio propio se ve en tu propia dirección. No hace falta programar: se conecta configurando el dominio.` }),
      el("div", { class: "dom-busca" }, nombre, ext),
      buscar,
      el("p", { class: "ayuda pro-nota", text: "Se abre el buscador oficial (NIC Argentina para .ar y .com.ar, Hostinger para .com) con el nombre copiado para pegar." }),
      el("b", { class: "mini-t", text: "Pasos para conectarlo" }),
      pasosBox);
  }

  // cada tarjeta en su propia caja, así Ajustes las ubica en su sección (Cobros / Dominio)
  const cards = el("div", { class: "pro-cards", "data-sec": "cobros" }), cardsDom = el("div", { class: "pro-cards", "data-sec": "dominio" });
  function repintarCards() { cards.replaceChildren(tarjetaMp()); cardsDom.replaceChildren(tarjetaDominio()); }
  repintarCards();
  $("panelAj").prepend(cards, cardsDom);

  /* =========================================================
     MAX: revendedores
     ========================================================= */
  if (!P.tiene("max")) return;

  /* ---------- categorías (Max): renombrar de una vez, ordenar, explicación, ver cantidad y eliminar ---------- */
  const tarjetaCats = el("div", { class: "pro-card catm", "data-sec": "categorias" });
  let filasCat = null;
  function armarFilasCat() {
    const prods = A().productos(), info = Util.infoCategorias(A().ajustes());
    const usadas = [...new Set(prods.map((p) => p.categoria).filter(Boolean))];
    const nombres = [...info.map((c) => c.nombre), ...usadas.filter((c) => !info.some((x) => x.nombre === c)).sort((a, b) => a.localeCompare(b, "es"))];
    return nombres.map((n) => ({ orig: n, nombre: n, detalle: (info.find((x) => x.nombre === n) || {}).detalle || "", n: prods.filter((p) => p.categoria === n).length, borrar: null }));
  }
  function pintarCats() {
    if (!window.Admin) return; // el panel todavía no cargó: se pinta con el evento "ey:panel"
    if (!filasCat) filasCat = armarFilasCat();
    const vivas = filasCat.filter((f) => !f.borrar);
    const cambios = () => { aviso.hidden = false; };
    const aviso = el("p", { class: "catm-aviso", hidden: "", text: "Tenés cambios sin guardar." });
    const lista = el("div", { class: "catm-lista" }, ...vivas.map((f, i) => {
      const nombre = el("input", { value: f.nombre, maxlength: "40", "aria-label": "Nombre de la categoría", placeholder: "Nombre de la categoría" });
      const detalle = el("textarea", { rows: "2", maxlength: "120", "aria-label": "Explicación corta", placeholder: "Explicación corta (opcional), ej.: sin palo, rinde mucho" });
      detalle.value = f.detalle;
      nombre.addEventListener("input", () => { f.nombre = nombre.value; cambios(); });
      detalle.addEventListener("input", () => { f.detalle = detalle.value; cambios(); });
      const mover = (d) => { const a = filasCat.indexOf(f), b = filasCat.indexOf(vivas[i + d]); [filasCat[a], filasCat[b]] = [filasCat[b], filasCat[a]]; pintarCats(); tarjetaCats.querySelector(".catm-aviso:not(.borr)").hidden = false; };
      const confirmar = el("div", { class: "catm-borrar", hidden: "" });
      const pedirBorrar = () => {
        if (!f.n) { f.borrar = { a: "" }; pintarCats(); tarjetaCats.querySelector(".catm-aviso:not(.borr)").hidden = false; return; }
        const otras = vivas.filter((x) => x !== f);
        const destino = el("select", { "aria-label": "Mover los productos a" }, ...otras.map((x) => el("option", { value: String(filasCat.indexOf(x)), text: x.nombre || "(sin nombre)" })), el("option", { value: "", text: "Sin categoría" }));
        confirmar.hidden = false;
        confirmar.replaceChildren(
          el("b", { text: f.n === 1 ? "¿A qué categoría pasa su producto?" : `¿A qué categoría pasan sus ${f.n} productos?` }), destino,
          el("div", { class: "catm-acc" },
            el("button", { type: "button", class: "btn claro", text: "Cancelar", onclick: () => { confirmar.hidden = true; } }),
            el("button", { type: "button", class: "btn rojo", text: "Eliminar y mover", onclick: () => { f.borrar = { a: destino.value === "" ? "" : filasCat[Number(destino.value)] }; pintarCats(); tarjetaCats.querySelector(".catm-aviso:not(.borr)").hidden = false; } })));
        destino.focus();
      };
      return el("div", { class: "catm-item" },
        el("div", { class: "catm-cab" },
          el("span", { class: "catm-n" + (f.n ? "" : " vacia"), text: f.orig === null ? "Nueva" : `${f.n} ${f.n === 1 ? "producto" : "productos"}` }),
          el("div", { class: "acc" },
            el("button", { type: "button", "aria-label": "Subir", title: "Subir", text: "↑", disabled: i === 0 ? "" : null, onclick: () => mover(-1) }),
            el("button", { type: "button", "aria-label": "Bajar", title: "Bajar", text: "↓", disabled: i === vivas.length - 1 ? "" : null, onclick: () => mover(1) }),
            el("button", { type: "button", class: "borrar", "aria-label": `Eliminar ${f.nombre}`, title: "Eliminar categoría", text: "✕", onclick: pedirBorrar }))),
        nombre, detalle, confirmar);
    }));
    const borradas = filasCat.filter((f) => f.borrar && f.orig !== null);
    const guardar = el("button", { type: "button", class: "btn salvia ancho", text: "Guardar categorías" });
    guardar.onclick = async () => {
      const vivas2 = filasCat.filter((f) => !f.borrar);
      for (const f of vivas2) f.nombre = f.nombre.trim().replace(/\s+/g, " ");
      const vacia = vivas2.find((f) => !f.nombre);
      if (vacia) { A().avisar("Hay una categoría sin nombre. Escribile uno o eliminala."); return; }
      const vistos = new Set();
      for (const f of vivas2) { const k = f.nombre.toLocaleLowerCase("es"); if (vistos.has(k)) { A().avisar(`“${f.nombre}” está repetida. Cambiale el nombre a una.`); return; } vistos.add(k); }
      // nombre final de cada categoría original (renombradas, o adonde se mueven las eliminadas)
      const final = (f) => (!f ? "" : f.borrar ? final(f.borrar.a || null) : f.nombre);
      const mapa = new Map(filasCat.filter((f) => f.orig !== null).map((f) => [f.orig, final(f)]));
      guardar.disabled = true; guardar.textContent = "Guardando…";
      try {
        let movidos = 0;
        for (const p of A().productos()) {
          if (!mapa.has(p.categoria)) continue;
          const nueva = mapa.get(p.categoria);
          if (nueva !== p.categoria) { await Datos.guardarProducto({ ...p, categoria: nueva }); movidos++; }
        }
        const aj = A().ajustes();
        aj.categorias = vivas2.map((f) => ({ nombre: f.nombre, detalle: f.detalle.trim() }));
        await Datos.guardarAjustes(aj);
        const ren = vivas2.filter((f) => f.orig !== null && f.orig !== f.nombre).length, elim = filasCat.filter((f) => f.borrar && f.orig !== null).length;
        filasCat = null; await A().cargar();
        A().avisar(["Categorías guardadas ✓", ren ? `${ren} renombrada${ren > 1 ? "s" : ""}` : "", elim ? `${elim} eliminada${elim > 1 ? "s" : ""}` : "", movidos ? `${movidos} producto${movidos > 1 ? "s" : ""} actualizado${movidos > 1 ? "s" : ""}` : ""].filter(Boolean).join(" · "));
      } catch (err) { A().avisar("No se pudo guardar: " + err.message); }
      pintarCats();
    };
    tarjetaCats.replaceChildren(...[
      el("div", { class: "pro-card-cab" }, el("b", { text: "Categorías" }), el("span", { class: "pro-tag", text: "Plan Max" })),
      el("p", { class: "ayuda", text: "Cambiá el nombre (se actualiza en todos sus productos a la vez), el orden en que aparecen y la explicación corta que ve el cliente. Los cambios se aplican al tocar “Guardar categorías”." }),
      lista,
      borradas.length ? el("p", { class: "catm-aviso borr", text: `Se van a eliminar: ${borradas.map((f) => f.orig).join(", ")}.` }, " ", el("button", { type: "button", class: "enlace", text: "Deshacer", onclick: () => { borradas.forEach((f) => { f.borrar = null; }); pintarCats(); } })) : null,
      el("button", { type: "button", class: "btn claro ancho", text: "+ Nueva categoría", onclick: () => { filasCat.push({ orig: null, nombre: "", detalle: "", n: 0, borrar: null }); pintarCats(); tarjetaCats.querySelector(".catm-item:last-child input")?.focus(); tarjetaCats.querySelector(".catm-aviso:not(.borr)").hidden = false; } }),
      aviso, guardar].filter(Boolean));
    if (borradas.length) aviso.hidden = false;
  }
  pintarCats();
  (document.querySelector("#panelAj .pro-cards") || $("panelAj").firstElementChild)?.after(tarjetaCats);
  document.addEventListener("ey:panel", () => { if (!tarjetaCats.querySelector(".catm-aviso:not([hidden])")) { filasCat = null; pintarCats(); } });

  nuevaPestana("Rev", "Revendedores", pintarRev);
  function pintarRev(sec) {
    const r = P.rev(), prods = A().productos();
    const totalDe = (pd, v) => pd.total || P.totalPedido(pd.items, prods, P.lista(r, v.lista).pct);
    const guardar = (msg) => { P.guardarRev(r); if (msg) A().avisar(msg); pintarRev(sec); };

    // Condiciones
    const inputsL = r.listas.map((l) => { const i = el("input", { type: "number", min: "0", max: "90", step: "1", value: String(l.pct) }); return [l, i]; });
    const minimo = el("input", { type: "number", min: "0", step: "1000", value: String(r.minimo) });
    const cond = el("div", { class: "rev-cond" },
      el("h3", { class: "est-sub", text: "Condiciones mayoristas" }),
      el("div", { class: "rev-cond-grid" }, ...inputsL.map(([l, i]) => el("label", { class: "campo" }, el("span", { text: `${l.nombre} (% de descuento)` }), i)),
        el("label", { class: "campo" }, el("span", { text: "Pedido mínimo ($)" }), minimo)),
      el("button", { type: "button", class: "btn salvia", text: "Guardar condiciones", onclick: () => { inputsL.forEach(([l, i]) => { l.pct = Math.min(90, Math.max(0, Number(i.value) || 0)); }); r.minimo = Math.max(0, Number(minimo.value) || 0); guardar("Condiciones guardadas ✓"); } }));

    // Solicitudes
    const pend = r.revendedores.filter((v) => v.estado === "pendiente");
    const solicitudes = el("div", {}, el("h3", { class: "est-sub", text: `Solicitudes pendientes (${pend.length})` }),
      pend.length ? el("div", { class: "rev-lista" }, ...pend.map((v) => el("div", { class: "rev-item pendiente" },
        el("div", {}, el("b", { text: v.comercio }), el("p", { class: "ayuda", text: `${v.responsable} · ${v.ciudad} · WhatsApp ${v.whatsapp} · pidió el ${P.fechaCorta(v.alta)}` })),
        el("div", { class: "rev-acc" },
          el("button", { type: "button", class: "btn salvia", text: "Aprobar", onclick: () => {
            const base = norm(v.comercio).slice(0, 10) || "revendedor"; let u = base, n = 1; while (r.revendedores.some((x) => x.usuario === u)) u = base + ++n;
            v.usuario = u; v.clave = "1234"; v.estado = "activo"; guardar(`Aprobado. Usuario: ${u} · clave: 1234 (se lo mandás por WhatsApp)`); } }),
          el("button", { type: "button", class: "btn claro", text: "Rechazar", onclick: () => { r.revendedores = r.revendedores.filter((x) => x !== v); guardar("Solicitud rechazada"); } }))))) : el("p", { class: "ayuda", text: "No hay solicitudes nuevas." }));

    // Revendedores
    const act = r.revendedores.filter((v) => v.estado !== "pendiente");
    const lista = el("div", {}, el("h3", { class: "est-sub", text: `Revendedores (${act.length})` }),
      el("div", { class: "rev-lista" }, ...act.map((v) => {
        const peds = r.pedidos.filter((p) => p.revId === v.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
        const comprado = peds.reduce((s, p) => s + totalDe(p, v), 0);
        const listaSel = el("select", {}, ...r.listas.map((l) => el("option", { value: l.id, text: `${l.nombre} (−${l.pct}%)` }))); listaSel.value = v.lista;
        listaSel.onchange = () => { v.lista = listaSel.value; guardar("Lista actualizada ✓"); };
        const estado = el("select", {}, el("option", { value: "activo", text: "Activo" }), el("option", { value: "pausado", text: "Pausado" })); estado.value = v.estado;
        estado.onchange = () => { v.estado = estado.value; guardar(v.estado === "activo" ? "Revendedor activado ✓" : "Revendedor pausado"); };
        return el("div", { class: "rev-item" + (v.estado === "pausado" ? " pausado" : "") },
          el("div", {}, el("b", { text: v.comercio }), el("p", { class: "ayuda", text: `${v.responsable} · ${v.ciudad} · usuario: ${v.usuario || "—"}` }),
            el("div", { class: "rev-stats" }, el("span", {}, el("b", { text: String(peds.length) }), " pedidos"), el("span", {}, el("b", { text: plata(comprado) }), " comprado"),
              el("span", {}, "Último: ", el("b", { text: peds[0] ? P.fechaCorta(peds[0].fecha) : "—" })))),
          el("div", { class: "rev-acc col" }, listaSel, estado));
      })));

    // Últimos pedidos mayoristas
    const ult = [...r.pedidos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 6);
    const pedidos = el("div", {}, el("h3", { class: "est-sub", text: "Últimos pedidos mayoristas" }),
      el("div", { class: "tabla-scroll" }, el("table", { class: "tabla" }, el("thead", {}, el("tr", {}, el("th", { text: "Fecha" }), el("th", { text: "Revendedor" }), el("th", { text: "Productos" }), el("th", { text: "Total" }))),
        el("tbody", {}, ...ult.map((pd) => { const v = r.revendedores.find((x) => x.id === pd.revId) || { comercio: "—", lista: "A" };
          return el("tr", {}, el("td", { text: P.fechaCorta(pd.fecha) }), el("td", { text: v.comercio }), el("td", {}, (() => { const u = pd.items.reduce((s, i) => s + i.cant, 0); return el("button", { type: "button", class: "ver-unidades", "aria-label": `Ver los productos del pedido de ${v.comercio}`, onclick: () => verPedido(pd, v), text: `${u} ${u === 1 ? "unidad" : "unidades"}` }); })()), el("td", {}, el("b", { text: plata(totalDe(pd, v)) }))); })))));

    function verPedido(pd, v) {
      const l = P.lista(r, v.lista);
      const cuerpo = hoja("capaPedidoRev", "Detalle del pedido");
      cuerpo.closest(".capa").classList.add("plan");
      const filas = pd.items.map((i) => { const p = prods.find((x) => x.id === i.id); const unit = p ? P.precioMayorista(p, l.pct) : 0; return { i, p, unit, sub: unit * i.cant }; });
      const unidades = pd.items.reduce((s, i) => s + i.cant, 0);
      cuerpo.replaceChildren(
        el("div", { class: "pd-cab" },
          el("div", {}, el("small", { text: "Revendedor" }), el("b", { text: v.comercio })),
          el("div", {}, el("small", { text: "Fecha" }), el("b", { text: P.fechaCorta(pd.fecha) })),
          el("div", {}, el("small", { text: "Lista" }), el("b", { text: `${l.nombre} (−${l.pct}%)` }))),
        el("div", { class: "pd-items" }, ...filas.map(({ i, p, unit, sub }) => el("div", { class: "pd-item" },
          p && (p.imagenes || [])[0] ? el("img", { src: p.imagenes[0], alt: "" }) : el("i"),
          el("div", {}, el("b", { text: p ? p.titulo : "Producto eliminado" }), el("span", { text: `${i.cant} ${i.cant === 1 ? "unidad" : "unidades"} × ${plata(unit)}` })),
          el("strong", { text: plata(sub) })))),
        el("div", { class: "pd-total" }, el("span", { text: `${unidades} unidades` }), el("b", { text: `Total ${plata(totalDe(pd, v))}` })));
    }

    sec.replaceChildren(el("p", { class: "est-nota", text: "Tus revendedores entran al catálogo con su usuario, ven los precios de su lista y te mandan el pedido por WhatsApp." }), solicitudes, lista, cond, pedidos);
  }
})();
