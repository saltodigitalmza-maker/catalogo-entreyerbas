/* Carrito → envío según la distancia (Ajustes → Mi negocio).
   El cliente escribe su dirección (se ubica en el mapa) o toca "Usar mi ubicación".
   El carrito suma el envío, lo pone en el mensaje de WhatsApp y lo cobra si paga online
   (el servidor vuelve a calcularlo con los ajustes guardados). */
(function () {
  const E = window.Envio, C = () => window.Catalogo;
  const $ = (id) => document.getElementById(id);
  if (!E || !$("campoDir")) return;
  const K = "ey_envio_cliente";
  const el = (tag, at = {}, ...hijos) => {
    const e = document.createElement(tag);
    Object.entries(at).forEach(([k, v]) => { if (v == null || v === false) return; if (k === "text") e.textContent = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v); });
    hijos.flat().forEach((h) => h != null && e.append(h));
    return e;
  };
  const plata = (n) => (C() && C().plata ? C().plata(n) : "$ " + Math.round(n).toLocaleString("es-AR"));
  const conEnvio = () => document.querySelector("input[name=entrega]:checked")?.value === "Envío";

  let aj = null, cli = null, buscando = false, fallo = false, ultimaDir = "";
  try { const g = JSON.parse(sessionStorage.getItem(K) || "null"); if (g && E.valida(g)) cli = g; } catch {}
  const guardar = () => { try { cli ? sessionStorage.setItem(K, JSON.stringify(cli)) : sessionStorage.removeItem(K); } catch {} };
  const activo = () => !!aj && E.costo(aj, 0, 0).estado !== "apagado";

  /* ---------- caja dentro de "Dirección" ---------- */
  const res = el("p", { class: "envio-res", role: "status", "aria-live": "polite" });
  const bGps = el("button", { type: "button", class: "btn claro chico envio-gps", onclick: gps }, "📍 Usar mi ubicación");
  const zonas = el("p", { class: "ayuda envio-zonas" });
  const caja = el("div", { class: "envio-calc", hidden: true }, el("div", { class: "envio-fila" }, res, bGps), zonas);
  $("campoDir").append(caja);

  function textoZonas() {
    const e = E.normalizar(aj.envio);
    const p = e.tramos.map((t, i) => `${i ? "hasta" : "Hasta"} ${E.km(t.km)} ${t.precio ? plata(t.precio) : "gratis"}`);
    return `Envíos: ${p.join(" · ")}${e.fuera === "no" ? ". Más lejos no hacemos envíos." : ". Más lejos, a coordinar."}${e.gratis_desde ? ` Gratis en compras desde ${plata(e.gratis_desde)}.` : ""}`;
  }
  function estado(total) {
    if (!activo()) return null;
    if (buscando) return { estado: "buscando" };
    if (!cli) return { estado: fallo ? "sin_ubicar" : "sin_dato" };
    return E.costo(aj, E.distanciaKm(aj.ubicacion, cli), total);
  }
  function pintar() {
    caja.hidden = !activo();
    if (caja.hidden) return;
    zonas.textContent = textoZonas();
    const total = C() ? (C().subtotal ? C().subtotal() : C().total()) : 0, c = estado(total);
    res.className = "envio-res " + (c ? c.estado : "");
    const lejos = c && c.km != null ? `Estás a ${E.km(c.km)} del local` : "";
    if (!c) res.textContent = "";
    else if (c.estado === "buscando") res.textContent = "Calculando el envío…";
    else if (c.estado === "sin_dato") res.textContent = "Escribí tu dirección o tocá “Usar mi ubicación” para calcular el envío.";
    else if (c.estado === "sin_ubicar") res.textContent = "No encontramos tu dirección en el mapa. Tocá “Usar mi ubicación” o seguí: el envío se coordina por WhatsApp.";
    else if (c.estado === "ok") {
      const e = E.normalizar(aj.envio), falta = e.gratis_desde ? e.gratis_desde - total : 0;
      res.textContent = `${lejos}: envío ${plata(c.monto)}.${falta > 0 ? ` Sumá ${plata(falta)} más y es gratis.` : ""}`;
    }
    else if (c.estado === "gratis") res.textContent = `${lejos}: ¡el envío es gratis!`;
    else if (c.estado === "coordinar") res.textContent = `${lejos}: el envío se coordina por WhatsApp.`;
    else if (c.estado === "fuera") res.textContent = `${lejos} y hacemos envíos hasta ${E.km(c.max)}. Podés elegir retiro en el local.${cli && cli.fuente === "dir" ? " Si la ubicación está mal, tocá “Usar mi ubicación”." : ""}`;
  }
  const repintar = () => { pintar(); if (C() && C().pintarCarrito) C().pintarCarrito(); };

  /* ---------- ubicar al cliente ---------- */
  function sufijoCiudad() {
    // "Av. San Martín 1234, Ciudad, Mendoza" → ", Ciudad, Mendoza": así "Belgrano 450" se busca en la ciudad del local
    const d = String((aj && aj.direccion) || ""), i = d.indexOf(",");
    return i > 0 ? d.slice(i) + (/argentina/i.test(d) ? "" : ", Argentina") : ", Argentina";
  }
  async function ubicarDireccion() {
    const dir = $("pedDir").value.trim();
    if (!activo() || !conEnvio() || dir.length < 6 || dir === ultimaDir) return;
    if (cli && cli.fuente === "gps" && cli.dir === dir) return;
    ultimaDir = dir; buscando = true; fallo = false; repintar();
    const u = await E.geocodificar(dir.includes(",") ? dir + (/argentina/i.test(dir) ? "" : ", Argentina") : dir + sufijoCiudad(), aj.ubicacion);
    if ($("pedDir").value.trim() !== dir) return; // escribió otra cosa mientras buscábamos
    buscando = false;
    if (u) { cli = { lat: u.lat, lng: u.lng, fuente: "dir", dir }; fallo = false; } else { cli = null; fallo = true; }
    guardar(); repintar();
  }
  async function gps() {
    bGps.disabled = true; buscando = true; repintar();
    try {
      const u = await E.miUbicacion();
      cli = { lat: u.lat, lng: u.lng, fuente: "gps", dir: $("pedDir").value.trim() }; fallo = false;
    } catch (e) { C() && C().avisar(e.message); }
    finally { buscando = false; bGps.disabled = false; guardar(); repintar(); }
  }
  let espera;
  $("pedDir").addEventListener("input", () => {
    if (cli && cli.fuente === "dir") { cli = null; guardar(); }
    fallo = false; clearTimeout(espera); espera = setTimeout(ubicarDireccion, 1300); pintar();
  });
  $("pedDir").addEventListener("change", () => { clearTimeout(espera); ubicarDireccion(); });
  document.addEventListener("change", (e) => { if (e.target && e.target.name === "entrega") { pintar(); if (conEnvio() && !cli) ubicarDireccion(); } });

  /* ---------- lo que usan el carrito y el cobro online ---------- */
  window.PlanEnvio = (total) => {
    if (!conEnvio()) return null;
    const c = estado(total); if (!c) return null;
    const km = c.km != null ? E.km(c.km) : "";
    if (c.estado === "buscando") return { etiqueta: "Envío", valor: "calculando…", monto: 0, mensaje: "" };
    if (c.estado === "sin_dato") return { etiqueta: "Envío", valor: "a calcular", monto: 0, mensaje: "" };
    if (c.estado === "sin_ubicar") return { etiqueta: "Envío", valor: "a coordinar", monto: 0, mensaje: "envío a coordinar" };
    if (c.estado === "ok") return { etiqueta: `Envío (${km})`, valor: plata(c.monto), monto: c.monto, mensaje: `a ${km} · envío ${plata(c.monto)}` };
    if (c.estado === "gratis") return { etiqueta: `Envío (${km})`, valor: "Gratis", monto: 0, mensaje: `a ${km} · envío gratis` };
    if (c.estado === "coordinar") return { etiqueta: `Envío (${km})`, valor: "A coordinar", monto: 0, mensaje: `a ${km} · envío a coordinar` };
    return { etiqueta: `Envío (${km})`, valor: "Sin envío", monto: 0, mensaje: `a ${km} · fuera de la zona` };
  };
  window.EnvioBloqueo = () => {
    if (!conEnvio()) return "";
    const total = C() ? (C().subtotal ? C().subtotal() : C().total()) : 0, c = estado(total);
    if (c && c.estado === "buscando") return "Esperá un segundo: estamos calculando el envío.";
    if (c && c.estado === "fuera") return `Tu dirección queda a ${E.km(c.km)} y hacemos envíos hasta ${E.km(c.max)}. Elegí retiro en el local.`;
    return "";
  };
  window.EnvioPedido = () => ({ entrega: conEnvio() ? "envio" : "retiro", ubicacion: conEnvio() && cli ? { lat: cli.lat, lng: cli.lng } : null, direccion: conEnvio() ? $("pedDir").value.trim() : "" });

  function conAjustes(a) { aj = a || null; repintar(); }
  document.addEventListener("ey:ajustes", (e) => conAjustes(e.detail));
  document.addEventListener("ey:carrito", pintar); // el "sumá $X y es gratis" sigue al total
  if (window.EY_AJUSTES) conAjustes(window.EY_AJUSTES);
})();
