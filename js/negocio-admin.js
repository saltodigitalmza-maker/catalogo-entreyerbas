/* Panel → Ajustes → Mi negocio: el local en el mapa y el precio del envío según la distancia.
   Se guarda con "Guardar ajustes" (admin.js llama a Negocio.datos()). */
(function () {
  const caja = document.getElementById("negocioUI");
  if (!caja || !window.Envio) return;
  const E = window.Envio;
  const $ = (id) => document.getElementById(id);
  const el = (tag, at = {}, ...hijos) => {
    const e = document.createElement(tag);
    Object.entries(at).forEach(([k, v]) => { if (v == null || v === false) return; if (k === "text") e.textContent = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v); });
    hijos.flat().forEach((h) => h != null && e.append(h));
    return e;
  };
  const plata = (n) => "$ " + Math.round(n).toLocaleString("es-AR");
  const avisar = (t) => { const a = $("aviso"); if (!a) return; a.textContent = t; a.classList.add("ver"); clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove("ver"), 2600); };

  let ubic = null, tramos = [], cambiado = false;

  /* ---------- 1) el local en el mapa ---------- */
  const estado = el("p", { class: "ayuda neg-estado", role: "status" });
  const marco = el("div", { class: "neg-mapa" });
  const abrirMaps = el("a", { class: "enlace", target: "_blank", rel: "noopener", hidden: true, text: "Abrir en Google Maps ↗" });
  const bBuscar = el("button", { type: "button", class: "btn", onclick: buscar }, "📍 Ubicar en el mapa");
  const bGps = el("button", { type: "button", class: "btn claro", onclick: gps }, "Usar mi ubicación actual");
  const manual = el("input", { id: "negCoord", inputmode: "decimal", autocomplete: "off", spellcheck: "false", placeholder: "Ej: -32.8895, -68.8458" });
  const bManual = el("button", { type: "button", class: "btn claro", onclick: usarManual }, "Usar este punto");
  const ajuste = el("details", { class: "neg-ajuste" },
    el("summary", { text: "¿El punto no quedó justo en tu local?" }),
    el("ol", { class: "neg-pasos" },
      el("li", { text: "Abrí Google Maps en el celular o la computadora." }),
      el("li", { text: "Mantené apretado (o clic derecho) justo sobre la puerta de tu local." }),
      el("li", { text: "Copiá los dos números que aparecen (ej: -32.8895, -68.8458) y pegalos acá. También sirve el link largo de Google Maps." })),
    el("div", { class: "neg-fila" }, manual, bManual));

  function pintarMapa() {
    marco.replaceChildren();
    if (!E.valida(ubic)) {
      marco.append(el("div", { class: "neg-vacio" }, el("b", { text: "Tu local todavía no está en el mapa" }), el("span", { text: "Escribí la dirección arriba y tocá “Ubicar en el mapa”." })));
      abrirMaps.hidden = true; return;
    }
    marco.append(el("iframe", { title: "Mapa con tu local", src: E.mapaUrl(ubic), loading: "lazy", referrerpolicy: "no-referrer-when-downgrade", allowfullscreen: true }));
    abrirMaps.href = E.linkMaps(ubic); abrirMaps.hidden = false;
  }
  function fijar(u, fuente, txt) {
    ubic = { lat: u.lat, lng: u.lng, fuente }; cambiado = true;
    estado.textContent = txt; pintarMapa(); pintarEjemplo();
  }
  async function buscar() {
    const dir = $("ajDir").value.trim();
    if (dir.length < 6) { avisar("Escribí la dirección completa: calle, número y ciudad."); $("ajDir").focus(); return; }
    bBuscar.disabled = true; estado.textContent = "Buscando la dirección…";
    const u = await E.geocodificar(/argentina/i.test(dir) ? dir : dir + ", Argentina", ubic);
    bBuscar.disabled = false;
    if (!u) { estado.textContent = "No encontramos esa dirección. Revisá que tenga calle, número y ciudad, o marcá el punto a mano abajo."; ajuste.open = true; return; }
    fijar(u, "direccion", "Listo: tu local quedó marcado. Fijate en el mapa que esté en el lugar correcto y tocá “Guardar ajustes”.");
  }
  async function gps() {
    bGps.disabled = true; estado.textContent = "Pidiendo la ubicación del teléfono…";
    try {
      const u = await E.miUbicacion();
      fijar(u, "gps", `Listo: marcamos dónde estás ahora${u.precision ? ` (precisión ±${Math.round(u.precision)} m)` : ""}. Usalo estando en el local y tocá “Guardar ajustes”.`);
    } catch (e) { estado.textContent = e.message + " Podés marcar el punto a mano abajo."; ajuste.open = true; }
    finally { bGps.disabled = false; }
  }
  function usarManual() {
    const u = E.leerCoordenadas(manual.value);
    if (!u) { avisar("No reconocimos el punto. Pegá los dos números, ej: -32.8895, -68.8458"); manual.focus(); return; }
    manual.value = "";
    fijar(u, "manual", "Listo: usamos el punto que pegaste. Tocá “Guardar ajustes”.");
  }

  /* ---------- 2) envío por distancia ---------- */
  const activo = el("input", { type: "checkbox", id: "negEnvio", onchange: () => { if (activo.checked && !tramos.length) tramos = [{ km: 3, precio: 1500 }, { km: 6, precio: 2500 }, { km: 10, precio: 3500 }]; pintarTramos(); cambiado = true; } });
  const lista = el("div", { class: "neg-tramos" });
  const bMas = el("button", { type: "button", class: "btn claro chico", onclick: () => { const u = tramos[tramos.length - 1]; tramos.push({ km: u ? Math.min(100, u.km + 3) : 3, precio: u ? u.precio + 1000 : 1500 }); pintarTramos(); cambiado = true; } }, "+ Agregar distancia");
  const fuera = el("select", { id: "negFuera", onchange: () => { pintarEjemplo(); cambiado = true; } },
    el("option", { value: "coordinar", text: "El envío se coordina por WhatsApp" }),
    el("option", { value: "no", text: "No hacemos envíos (solo retiro)" }));
  const gratis = el("input", { id: "negGratis", inputmode: "numeric", placeholder: "Ej: 30000 (opcional)", oninput: () => { pintarEjemplo(); cambiado = true; } });
  const fueraTxt = el("span");
  const ejemplo = el("p", { class: "neg-ejemplo" });
  const camposEnvio = el("div", { class: "campos-sec neg-envio" },
    el("b", { class: "mini-t", text: "Precio del envío según la distancia" }),
    lista, bMas,
    el("label", { class: "campo" }, fueraTxt, fuera),
    el("label", { class: "campo" }, el("span", {}, "Envío gratis en compras desde ", el("small", { class: "ayuda", text: "(opcional)" })), gratis),
    ejemplo,
    el("p", { class: "ayuda", text: "La distancia se mide en línea recta desde tu local, como un círculo en el mapa. Por calle suele ser un poco más: tenelo en cuenta al poner los precios." }));

  function pintarTramos() {
    camposEnvio.hidden = !activo.checked;
    lista.replaceChildren(...tramos.map((t, i) => {
      const k = el("input", { inputmode: "decimal", value: String(t.km).replace(".", ","), "aria-label": `Distancia ${i + 1} en km`, oninput: (e) => { t.km = parseFloat(e.target.value.replace(",", ".")) || 0; pintarEjemplo(); cambiado = true; } });
      const p = el("input", { inputmode: "numeric", value: t.precio, "aria-label": `Precio ${i + 1}`, oninput: (e) => { t.precio = parseInt(e.target.value.replace(/\D/g, ""), 10) || 0; pintarEjemplo(); cambiado = true; } });
      return el("div", { class: "neg-tramo" },
        el("span", { text: "Hasta" }), el("label", { class: "neg-num" }, k, el("small", { text: "km" })),
        el("span", { text: "→" }), el("label", { class: "neg-num" }, el("small", { text: "$" }), p),
        el("button", { type: "button", class: "quitar", "aria-label": "Quitar esta distancia", text: "✕", onclick: () => { tramos.splice(i, 1); if (!tramos.length) activo.checked = false; pintarTramos(); cambiado = true; } }));
    }));
    bMas.hidden = tramos.length >= 6;
    pintarEjemplo();
  }
  function pintarEjemplo() {
    const e = E.normalizar({ activo: true, tramos, fuera: fuera.value, gratis_desde: gratis.value.replace(/\D/g, "") });
    const max = e.tramos.length ? e.tramos[e.tramos.length - 1].km : 0;
    fueraTxt.textContent = max ? `Más lejos de ${E.km(max)}` : "Más lejos";
    if (!e.tramos.length) { ejemplo.textContent = "Agregá al menos una distancia con su precio."; return; }
    const partes = e.tramos.map((t, i) => `${i ? `de ${E.km(e.tramos[i - 1].km)} a ${E.km(t.km)}` : `hasta ${E.km(t.km)}`}: ${t.precio ? plata(t.precio) : "gratis"}`);
    partes.push(`más lejos: ${e.fuera === "no" ? "sin envío" : "a coordinar"}`);
    ejemplo.textContent = "Así lo ve el cliente → " + partes.join(" · ") + (e.gratis_desde ? `. Gratis desde ${plata(e.gratis_desde)} de compra.` : ".");
  }

  caja.append(
    el("div", { class: "neg-botones" }, bBuscar, bGps),
    estado, marco, abrirMaps, ajuste,
    el("div", { class: "bloque-sec" },
      el("label", { class: "interruptor" }, el("span", {}, el("b", { text: "Calcular el envío según la distancia" }), el("br"),
        el("small", { class: "ayuda", text: "El cliente pone su dirección o comparte su ubicación y el carrito le suma el envío que corresponde. Si paga online, el envío se cobra junto con el pedido." })), activo),
      camposEnvio));

  /* ---------- lo que usa admin.js ---------- */
  window.Negocio = {
    cargar(aj) {
      ubic = E.valida(aj && aj.ubicacion) ? { lat: +aj.ubicacion.lat, lng: +aj.ubicacion.lng, fuente: aj.ubicacion.fuente || "manual" } : null;
      const e = E.normalizar(aj && aj.envio);
      tramos = e.tramos.map((t) => ({ ...t }));
      activo.checked = !!(aj && aj.envio && aj.envio.activo) && tramos.length > 0;
      fuera.value = e.fuera; gratis.value = e.gratis_desde || "";
      estado.textContent = ubic ? "Tu local está marcado en el mapa." : "";
      pintarMapa(); pintarTramos(); cambiado = false;
    },
    datos() {
      const envio = E.normalizar({ activo: activo.checked, tramos, fuera: fuera.value, gratis_desde: gratis.value.replace(/\D/g, "") });
      if (activo.checked && !envio.tramos.length) { activo.closest(".bloque-sec").scrollIntoView({ block: "center" }); throw new Error("Agregá al menos una distancia con su precio para el envío."); }
      if (envio.activo && !E.valida(ubic)) { bBuscar.scrollIntoView({ block: "center" }); throw new Error("Para calcular el envío, primero marcá tu local en el mapa (“Ubicar en el mapa”)."); }
      tramos = envio.tramos.map((t) => ({ ...t })); pintarTramos();
      return { ubicacion: E.valida(ubic) ? { lat: ubic.lat, lng: ubic.lng, fuente: ubic.fuente } : null, envio };
    },
    cambiado: () => cambiado
  };
  pintarMapa(); pintarTramos();
})();
