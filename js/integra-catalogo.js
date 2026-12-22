/* Catálogo → guarda el pedido en el panel (Pro) y mide con el píxel de Meta (Max). Ver integra-base.js. */
(() => {
  const I = window.Integra, P = window.Planes, K = window.Cobros;
  if (!I || !P.tiene("pro")) return;
  const { el, precioFinal, sinPrecio } = window.Util;
  const $ = (id) => document.getElementById(id);
  const C = () => window.Catalogo;
  const K_TEL = "ey_mi_tel";

  /* ---------- "Tu WhatsApp" en el pedido ---------- */
  const tel = el("input", { id: "pedTel", type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: "22", placeholder: "Ej: 261 412-3456" });
  try { tel.value = localStorage.getItem(K_TEL) || ""; } catch {}
  const err = el("p", { class: "ayuda tel-error", hidden: "", text: "Revisá el número: código de área y número, sin 0 ni 15." });
  const campo = el("div", { class: "tel-caja" }, el("label", { class: "campo" }, el("span", {}, "Tu WhatsApp ", el("small", { class: "ayuda", text: "(opcional, para avisarte cuándo sale)" })), tel), err);
  $("pedNombre")?.closest(".campo")?.after(campo);
  tel.addEventListener("change", () => { err.hidden = !tel.value.trim() || !!I.celular(tel.value); try { tel.value.trim() ? localStorage.setItem(K_TEL, tel.value.trim()) : localStorage.removeItem(K_TEL); } catch {} });
  const telefono = () => { const a = tel.value.trim(), b = $("pedClub")?.value || ""; return I.celular(a) ? a : /^cvip/i.test(b.trim()) ? "" : I.celular(b) ? b : ""; };

  /* ---------- número de pedido: el mismo en WhatsApp y en el panel ---------- */
  let id = I.nuevoId(), enviada = "";
  const firma = () => JSON.stringify(C().lineas().map((l) => [l.id, l.cant]));
  document.addEventListener("ey:carrito", () => { if (enviada && C() && C().lineas().length && firma() !== enviada) { id = I.nuevoId(); enviada = ""; } });
  window.PedidoNumero = () => I.numero(id);

  const rastro = () => { const c = (n) => (document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]+)")) || [])[1] || ""; return meta ? { fbp: c("_fbp"), fbc: c("_fbc") } : {}; };
  // datos extra que viajan con el pago online (cobros-catalogo.js)
  window.PedidoExtra = () => ({ telefono: telefono(), nota: $("pedNota").value.trim(), ...rastro() });

  function datos(extra = {}) {
    const ls = C().lineas(), ent = window.EnvioPedido ? window.EnvioPedido() : { entrega: "retiro" }, total = C().total();
    return { id, items: ls.map((l) => ({ id: l.id, cant: l.cant })), lineas: ls.map((l) => ({ id: l.id, titulo: l.p.titulo, cant: l.cant, precio: precioFinal(l.p) })),
      total, envio: Math.max(0, total - C().subtotal()), confirmar: ls.some((l) => sinPrecio(l.p)), entrega: ent.entrega, ubicacion: ent.ubicacion || null,
      cliente: { nombre: $("pedNombre").value.trim(), telefono: telefono(), direccion: ent.direccion || "", nota: $("pedNota").value.trim() }, ...rastro(), ...extra };
  }
  document.addEventListener("ey:pedido", (e) => {
    if (e.detail.pagado) return;                         // ya quedó guardado al confirmarse el pago
    enviada = firma();
    I.Pedidos.crear(datos()).catch(() => {});            // si falla, el pedido igual llega por WhatsApp
    evento("Lead", { value: e.detail.total, currency: "ARS", ...contenido(C().lineas()) }, "pedido-" + id);
  });
  document.addEventListener("ey:pagoid", (e) => { id = e.detail.id; });
  // vuelta del pago online: usa el número del pedido pagado
  document.addEventListener("ey:pagado", (e) => {
    const p = e.detail; id = p.id; enviada = firma();
    if (I.demo) I.Pedidos.crear(datos({ pagado: true, ref: p.ref, via: p.pasarela, total: p.total })).catch(() => {});
    let hecho = false; try { hecho = sessionStorage.getItem("ey_compra") === p.id; sessionStorage.setItem("ey_compra", p.id); } catch {}
    if (!hecho) evento("Purchase", { value: p.total, currency: "ARS", ...contenido(C().lineas()) }, "compra-" + p.id);
  });

  /* ---------- píxel de Meta ---------- */
  let meta = null; const cola = [];
  const contenido = (ls) => ({ content_type: "product", content_ids: ls.map((l) => l.id), contents: ls.map((l) => ({ id: l.id, quantity: l.cant })) });
  let listo = false;
  function evento(nombre, d = {}, eid) {
    if (!P.tiene("max")) return;
    if (!listo) { cola.push([nombre, d, eid]); return; }
    if (!meta) return;
    if (I.demo) { I.Meta.registrar(nombre, { valor: d.value || 0, origen: "catálogo" }); return; }
    window.fbq("track", nombre, d, eid ? { eventID: eid } : undefined);
  }
  if (P.tiene("max")) {
    let abierto = false;
    const uno = (pid, cant = 1) => { const p = C()?.prod(pid); return p ? { content_type: "product", content_ids: [pid], content_name: p.titulo, content_category: p.categoria || "", value: precioFinal(p) * cant, currency: "ARS" } : null; };
    document.addEventListener("ey:vista", (e) => { if (e.detail.origen === "ventana") return; const d = uno(e.detail.id); if (d) evento("ViewContent", d); });
    document.addEventListener("ey:agregado", (e) => { const d = uno(e.detail.id, e.detail.cant || 1); if (d) evento("AddToCart", d); });
    ["btnPedido", "btnFlotante"].forEach((b) => $(b)?.addEventListener("click", () => { if (abierto || !C() || !C().lineas().length) return; abierto = true; evento("InitiateCheckout", { value: C().total(), currency: "ARS", ...contenido(C().lineas()) }); }));
    Promise.resolve(I.demo ? null : K.publico()).then((cfg) => {
      meta = I.Meta.publico(cfg);
      if (meta && !I.demo) {
        /* eslint-disable */
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
        window.fbq("init", meta.pixel);
      }
      if (meta) document.querySelector(".pie .envoltura, .pie")?.append(el("p", { class: "pie-meta", text: "Usamos el píxel de Meta para medir nuestros anuncios." }));
      listo = true; evento("PageView"); cola.splice(0).forEach((x) => evento(...x));
    });
  }
})();
