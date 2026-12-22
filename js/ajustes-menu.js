/* Panel → Ajustes organizado en secciones con su propio menú.
   Computadora: menú a la izquierda y la sección elegida a la derecha.
   Celular: lista de secciones (como los ajustes del teléfono); al tocar una se abre con "← Ajustes".
   Las secciones del formulario general (tienda, mensaje, portadas, ofertas, test) comparten el botón "Guardar ajustes". */
(function () {
  const panel = document.getElementById("panelAj");
  const form = document.getElementById("formAj");
  if (!panel || !form) return;
  const P = window.Planes;
  const ns = "http://www.w3.org/2000/svg";
  const ICONOS = {
    diseno: "M12 3a9 9 0 1 0 0 18c1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.6 17 3 12 3zM7.5 12.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm2-4a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm5 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm2.5 4a1 1 0 1 1 0-2 1 1 0 0 1 0 2z",
    logo: "M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9zM9 12.5l2 2 4-4.5",
    portadas: "M4 5h16v14H4zM4 15l4.5-4.5 4 4 2.5-2.5L20 17M15.5 9.5h.01",
    ofertas: "M3 12V4h8l10 10-8 8zM7.5 7.5h.01",
    test: "M12 3l2.2 4.6 5 .7-3.6 3.5.9 5L12 14.5 7.5 16.8l.9-5L4.8 8.3l5-.7z",
    categorias: "M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v6H4zM14 15h6v6h-6z",
    tienda: "M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6",
    negocio: "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    mensaje: "M4 5h16v11H9l-5 4z M8 9.5h8 M8 12.5h5",
    agotados: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
    cobros: "M3 6h18v12H3zM3 10h18M7 15h3",
    dominio: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9h17M3.5 15h17M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z",
    club: "M3.5 8.5l4.5 3.5L12 5l4 7 4.5-3.5L18.5 18h-13zM6 21h12",
    meta: "M4 10v4h3l8 4V6l-8 4zM18.5 9.5a4 4 0 0 1 0 5M8 14l1.5 5H12l-1.3-4.2",
    cuenta: "M6 10V8a6 6 0 0 1 12 0v2M5 10h14v11H5zM12 14v3"
  };
  const GRUPOS = [
    { titulo: "Tu catálogo", secciones: [
      { id: "diseno", titulo: "Diseño del catálogo", desc: "Elegí entre los Diseños Salto y probalos con tus productos." },
      { id: "logo", titulo: "Logo y nombre", desc: "Tu logo en la barra de arriba del catálogo." },
      { id: "portadas", titulo: "Portadas", desc: "Las imágenes grandes de arriba del catálogo.", form: true },
      { id: "ofertas", titulo: "Ofertas", desc: "La categoría de ofertas y qué productos entran.", form: true },
      { id: "test", titulo: "Test de recomendación", desc: "Las 3 preguntas que ayudan a elegir.", form: true },
      { id: "categorias", titulo: "Categorías", desc: "Nombres, orden y explicación de cada categoría.", plan: "max" } ] },
    { titulo: "Tu negocio", secciones: [
      { id: "negocio", titulo: "Mi negocio", desc: "Dirección, tu local en el mapa y precio del envío por distancia.", form: true },
      { id: "tienda", titulo: "Datos de la tienda", desc: "WhatsApp, alias para transferir, Instagram y horarios.", form: true },
      { id: "mensaje", titulo: "Mensaje del pedido", desc: "El texto que te llega por WhatsApp con cada pedido.", form: true },
      { id: "agotados", titulo: "Productos agotados", desc: "Marcá lo que no tenés en stock." },
      { id: "cobros", titulo: "Cobros online", desc: "Mercado Pago y Openpay: tus clientes pagan desde el carrito.", plan: "pro" },
      { id: "club", titulo: "Tu club vip", desc: "Tarjeta de fidelización: sellos y premios automáticos." },
      { id: "meta", titulo: "Meta Ads", desc: "Medí tus anuncios de Instagram y Facebook y sincronizá tus productos.", plan: "max" },
      { id: "dominio", titulo: "Dominio propio", desc: "Tu catálogo con dirección propia, por ejemplo tutienda.com.ar.", plan: "pro" } ] },
    { titulo: "Tu cuenta", secciones: [
      { id: "cuenta", titulo: "Cuenta y seguridad", desc: "Correo para recuperar el acceso y contraseña." } ] }
  ];
  const TODAS = GRUPOS.flatMap((g) => g.secciones);
  const info = (id) => TODAS.find((s) => s.id === id);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const icono = (id) => { const s = document.createElementNS(ns, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS(ns, "path"); p.setAttribute("d", ICONOS[id] || ""); s.append(p); return s; };
  const nombrePlan = { pro: "Pro", max: "Max" };

  /* ---------- armado ---------- */
  const layout = el("div", "aj-layout");
  const menu = el("nav", "aj-menu"); menu.setAttribute("aria-label", "Secciones de ajustes");
  const contenido = el("div", "aj-contenido");
  const volver = el("button", "aj-volver", "← Ajustes"); volver.type = "button";
  contenido.append(volver);
  layout.append(menu, contenido);

  const secs = {};
  function seccion(id) {
    if (secs[id]) return secs[id];
    const s = info(id), box = el("section", "aj-sec");
    box.dataset.sec = id; box.hidden = true;
    const cab = el("header", "aj-cab");
    cab.append(el("h2", "", s.titulo), el("p", "ayuda", s.desc));
    box.append(cab);
    secs[id] = box;
    return box;
  }

  // 1) formulario general: se parte en grupos según sus títulos
  const enForm = {};
  const destinoForm = (h2) => {
    const t = h2.textContent;
    if (/Portadas/i.test(t)) return "portadas";
    if (/Test/i.test(t)) return "test-ofertas";
    if (/Mi negocio/i.test(t)) return "negocio";
    if (/Datos de la tienda/i.test(t)) return "tienda";
    if (/Mensaje/i.test(t)) return "mensaje";
    return "tienda";
  };
  const btnGuardar = document.getElementById("btnGuardarAj");
  let actualForm = null;
  [...form.children].forEach((c) => {
    if (c === btnGuardar || c.tagName === "BR") return;
    if (c.matches("h2.subt")) { actualForm = destinoForm(c); c.remove(); return; }
    if (actualForm === "test-ofertas") {
      if (c.matches(".bloque-sec")) { const id = c.querySelector("#ajTestActivo") ? "test" : "ofertas"; (enForm[id] ||= []).push(c); }
      else if (c.matches("p.ayuda")) { c.textContent = "Los textos se guardan con “Guardar ajustes”."; (enForm.test ||= []).push(c); }
      return;
    }
    (enForm[actualForm || "tienda"] ||= []).push(c);
  });
  ["portadas", "ofertas", "test", "negocio", "tienda", "mensaje"].forEach((id) => {
    const box = seccion(id);
    (enForm[id] || []).forEach((n) => box.append(n));
    form.insertBefore(box, btnGuardar);
  });
  const pie = el("div", "aj-guardar");
  if (btnGuardar) { form.append(pie); pie.append(btnGuardar, el("span", "ayuda", "Guardá para aplicar los cambios.")); }
  contenido.append(form);

  // 2) bloques sueltos del panel
  function ubicar(n) {
    if (!n || n === layout) return;
    let id = n.dataset && n.dataset.sec;
    if (!id) {
      if (n.id === "bloqueTemas") id = "diseno";
      else if (n.id === "bloqueAgotados") id = "agotados";
      else if (["formCorreo", "formClave", "zonaDemo"].includes(n.id)) id = "cuenta";
      else if (n.classList && n.classList.contains("catm")) id = "categorias";
      else id = "cuenta";
    }
    const box = seccion(id);
    n.querySelectorAll(":scope > h2.subt").forEach((h) => { if (/Cambiar contraseña/i.test(h.textContent)) h.className = "aj-subt"; else h.remove(); });
    box.append(n);
    if (!box.isConnected) contenido.append(box);
  }
  [...panel.children].forEach(ubicar);
  panel.append(layout);
  // si otro módulo agrega algo después, va a su sección
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n !== layout && n.parentElement === panel) ubicar(n); }))).observe(panel, { childList: true });

  // 3) secciones que dependen del plan y no vinieron con contenido
  TODAS.forEach((s) => {
    const box = seccion(s.id);
    if (!box.isConnected) contenido.append(box);
    const tieneAlgo = box.children.length > 1;
    if (!tieneAlgo && s.plan) {
      const n = el("div", "aj-bloqueado");
      n.append(el("b", "", `Disponible en el plan ${nombrePlan[s.plan]}`),
        el("p", "", s.id === "meta" ? "Con el plan Max conectás tu cuenta de Meta: se miden visitas, carritos y compras de tus anuncios, y tus productos se sincronizan solos para mostrarlos en Instagram y Facebook." : s.plan === "max" ? "Con el plan Max editás nombres, orden y explicación de las categorías, y movés productos entre ellas." :
          s.id === "cobros" ? "Con el plan Pro tus clientes pagan con Mercado Pago u Openpay desde el carrito, y el pedido llega marcado como pagado." : "Con el plan Pro conectás tu propio dominio (.com.ar) al catálogo."),
        el("p", "ayuda", "Escribile a Salto Digital para cambiar de plan."));
      box.append(n);
      box.dataset.bloqueada = "1";
    }
  });

  /* ---------- menú ---------- */
  const botones = {};
  GRUPOS.forEach((g) => {
    menu.append(el("p", "aj-grupo", g.titulo));
    const ul = el("ul", "aj-lista");
    g.secciones.forEach((s) => {
      const li = el("li"), b = el("button", "aj-item"); b.type = "button";
      const textos = el("span", "aj-txt"); textos.append(el("b", "", s.titulo), el("small", "", s.desc));
      b.append(icono(s.id), textos);
      if (secs[s.id].dataset.bloqueada) b.append(el("span", "aj-plan", nombrePlan[s.plan]));
      b.append(el("i", "aj-flecha", "›"));
      b.onclick = () => abrir(s.id, true);
      botones[s.id] = b; li.append(b); ul.append(li);
    });
    menu.append(ul);
  });

  /* ---------- navegación ---------- */
  const angosto = () => window.matchMedia("(max-width: 819px)").matches;
  let activa = null;
  try { activa = sessionStorage.getItem("ey_aj_sec"); } catch {}
  if (!info(activa)) activa = null;
  function abrir(id, desdeMenu) {
    activa = id;
    try { id ? sessionStorage.setItem("ey_aj_sec", id) : sessionStorage.removeItem("ey_aj_sec"); } catch {}
    pintar();
    if (desdeMenu && angosto()) layout.scrollIntoView({ block: "start" });
  }
  function pintar() {
    const id = activa || (angosto() ? null : "diseno");
    layout.classList.toggle("en-seccion", !!id);
    Object.entries(secs).forEach(([k, box]) => { box.hidden = k !== id; });
    Object.entries(botones).forEach(([k, b]) => b.setAttribute("aria-current", k === id ? "true" : "false"));
    pie.hidden = !(id && info(id).form);
  }
  volver.onclick = () => abrir(null);
  window.matchMedia("(max-width: 819px)").addEventListener?.("change", pintar);
  pintar();
})();
