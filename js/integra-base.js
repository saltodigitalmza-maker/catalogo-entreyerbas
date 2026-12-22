/* =========================================================
   PEDIDOS CON ESTADO (Pro) y META ADS (Max) — base compartida por el catálogo y el panel.
   Sitio real: habla con api/pedidos.php y api/admin.php. Demo: todo queda en este navegador
   (no se carga el píxel ni se manda nada a Meta).
   ========================================================= */
(() => {
  const C = window.CONFIG || {}, P = window.Planes, K = window.Cobros;
  if (!K) return;
  const PFX = C.DEMO_CLAVE ? C.DEMO_CLAVE + "_" : "";
  const L = { ped: PFX + "ey_demo_pedidos_v1", msj: PFX + "ey_demo_mensajes_v1", meta: PFX + "ey_demo_meta_v1", ev: PFX + "ey_demo_meta_ev_v1" };
  const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const demo = K.demo;

  const ESTADOS = { nuevo: "Nuevo", preparando: "Preparando", camino: "En camino", listo: "Listo para retirar", entregado: "Entregado", cancelado: "Cancelado" };
  const MENSAJES = {
    recibido: "¡Hola {nombre}! Recibimos tu pedido #{numero} en {negocio} por {total}. En un ratito te confirmamos.",
    pago: "¡Hola {nombre}! Recibimos tu pago de {total} por el pedido #{numero}. ¡Gracias! Ya lo estamos preparando.",
    preparando: "¡Hola {nombre}! Estamos preparando tu pedido #{numero}. Te avisamos apenas salga.",
    camino: "¡Hola {nombre}! Tu pedido #{numero} ya va en camino a {direccion}.",
    listo: "¡Hola {nombre}! Tu pedido #{numero} está listo para retirar en {local}.",
    entregado: "¡Gracias por tu compra, {nombre}! Esperamos que lo disfrutes. Cualquier cosa, escribinos por acá.",
    cancelado: "Hola {nombre}, cancelamos tu pedido #{numero}. Si querés, escribinos y lo vemos."
  };
  const nuevoId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
  const numero = (id) => String(id).slice(0, 5).toUpperCase();

  // Celular argentino → 549 + área + número (lo que pide wa.me). "" si no se entiende. Igual que celular() en PHP.
  function celular(v) {
    let d = String(v || "").replace(/\D/g, "").replace(/^0+/, "");
    if (d.length > 10 && d.startsWith("54")) { d = d.slice(2).replace(/^0+/, ""); if (d.length === 11 && d[0] === "9") d = d.slice(1); }
    if (d.length === 12) { const m = d.match(/^(11|[23]\d{2}|[23]\d{3})15(\d{6,8})$/); if (m && (m[1] + m[2]).length === 10) d = m[1] + m[2]; }
    return d.length === 10 ? "549" + d : "";
  }
  const mostrarCel = (t) => (t ? "+54 9 " + t.slice(3, 6) + " " + t.slice(6, 9) + "-" + t.slice(9) : "");

  /* ---------------- demo ---------------- */
  function cambiarDemo(id, f) { const l = leer(L.ped, []), p = l.find((x) => x.id === id); if (!p) throw new Error("No encontramos ese pedido."); f(p); guardar(L.ped, l); return p; }
  function metaDemo(nombre, datos) { const l = leer(L.ev, []); l.unshift({ nombre, ...datos, t: Date.now() }); guardar(L.ev, l.slice(0, 60)); }
  function semilla(prods) {
    if (leer(L.ped, null)) return;
    const con = prods.filter((p) => window.Util.precioFinal(p) > 0); if (!con.length) return;
    const li = (...ix) => ix.map(([i, cant]) => { const p = con[i % con.length]; return { id: p.id, titulo: p.titulo, cant, precio: window.Util.precioFinal(p) }; });
    const hace = (min) => new Date(Date.now() - min * 60000).toISOString();
    const o = (min, d) => { const lineas = d.lineas, envio = d.envio || 0; return { id: nuevoId(), creado: hace(min), via: "whatsapp", gestion: "nuevo", pagado: false, online: false, ref: "", entrega: "retiro", direccion: "", nota: "", aviso: "", confirmar: false, ejemplo: true, ...d, envio, total: lineas.reduce((s, l) => s + l.precio * l.cant, 0) + envio }; };
    guardar(L.ped, [
      o(12, { nombre: "Laura Gómez", telefono: "5492614000011", lineas: li([1, 1], [3, 2]), entrega: "envio", direccion: "Belgrano 450", envio: 1500 }),
      o(95, { nombre: "Diego Paz", telefono: "5492614000012", lineas: li([2, 1]), via: "mp", pagado: true, online: true, ref: "918273645", aviso: "pago" }),
      o(260, { nombre: "Marta Ruiz", telefono: "5492614000013", lineas: li([4, 2], [0, 1]), gestion: "camino", aviso: "camino", pagado: true, entrega: "envio", direccion: "Colón 1220, piso 3", envio: 2500 }),
      o(1560, { nombre: "Nicolás Vera", telefono: "", lineas: li([5, 1]), gestion: "entregado", aviso: "entregado", pagado: true })
    ]);
  }

  /* ---------------- pedidos ---------------- */
  const Pedidos = {
    async crear(d) {
      if (!demo) return K.api("pedidos.php", { metodo: "POST", cuerpo: { accion: "crear", ...d }, vivo: true });
      const l = leer(L.ped, []); const ya = l.find((x) => x.id === d.id);
      if (ya) return ya;
      const p = { id: d.id, creado: new Date().toISOString(), via: d.via || "whatsapp", gestion: "nuevo", pagado: !!d.pagado, online: !!d.pagado, ref: d.ref || "", lineas: d.lineas, total: d.total, envio: d.envio || 0,
        entrega: d.entrega, confirmar: !!d.confirmar, nombre: d.cliente.nombre, telefono: celular(d.cliente.telefono), direccion: d.cliente.direccion || "", nota: d.cliente.nota || "", aviso: d.pagado ? "pago" : "" };
      guardar(L.ped, [p, ...l].slice(0, 100)); return p;
    },
    async lista(prods) {
      if (demo) { semilla(prods || []); return { pedidos: leer(L.ped, []), mensajes: { ...MENSAJES, ...leer(L.msj, {}) } }; }
      const r = await K.api("pedidos.php", { admin: true });
      return { pedidos: r.pedidos || [], mensajes: { ...MENSAJES, ...(r.mensajes || {}) } };
    },
    async cambiar(id, c) {
      if (c.telefono != null && !celular(c.telefono)) throw new Error("Revisá el celular: código de área y número, sin 0 ni 15.");
      if (!demo) return (await K.api("pedidos.php", { metodo: "POST", admin: true, cuerpo: { accion: "cambiar", id, ...c } })).pedido;
      return cambiarDemo(id, (p) => {
        if (c.gestion) { p.gestion = c.gestion; p.aviso = c.gestion === "nuevo" ? "" : c.gestion; }
        if (c.telefono != null) p.telefono = celular(c.telefono);
        if (c.pagado != null && !p.online) {
          p.pagado = !!c.pagado; p.aviso = c.pagado ? "pago" : "";
          if (c.pagado && !p.enMeta && P.tiene("max") && leer(L.meta, null)?.token) { p.enMeta = true; metaDemo("Purchase", { valor: p.total, origen: "servidor" }); }
        }
      });
    },
    async borrar(id) { if (!demo) return K.api("pedidos.php", { metodo: "POST", admin: true, cuerpo: { accion: "borrar", id } }); guardar(L.ped, leer(L.ped, []).filter((x) => x.id !== id)); },
    async mensajes(m) { if (!demo) return K.api("pedidos.php", { metodo: "POST", admin: true, cuerpo: { accion: "mensajes", mensajes: m } }); guardar(L.msj, m); }
  };
  /* Texto del aviso: reemplaza {datos}; si falta el nombre o la dirección, la frase queda prolija. */
  function texto(plantilla, p, aj) {
    const plata = window.Util.plata, dir = p.direccion || "";
    const v = { nombre: (p.nombre || "").split(" ")[0], numero: numero(p.id), total: plata(p.total), negocio: aj?.nombre || C.NOMBRE || "la tienda", direccion: dir, local: aj?.direccion || "nuestro local" };
    let t = plantilla; if (!dir) t = t.replace(/\s+a \{direccion\}/g, "");
    return t.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)).replace(/\s+([!,.])/g, "$1").replace(/,\s*([!.])/g, "$1").trim();
  }

  /* ---------------- Meta ---------------- */
  const Meta = {
    // lo que ve el catálogo: { pixel, compras } o null
    publico(cfg) { if (!P.tiene("max")) return null; if (demo) { const m = leer(L.meta, null); return m ? { pixel: m.pixel, compras: !!m.token } : null; } return cfg?.meta || null; },
    registrar: metaDemo,
    eventos: () => leer(L.ev, []),
    async estado() { if (demo) return { meta: leer(L.meta, null), feed: "" }; const e = await K.estado(); return { meta: e.meta, feed: e.feed }; },
    async conectar(d) {
      if (!demo) { const e = await K.accion("meta_conectar", d); return { meta: e.meta, feed: e.feed }; }
      const px = String(d.pixel || "").replace(/\D/g, ""), tk = String(d.token || "").trim(), antes = leer(L.meta, null);
      if (px.length < 13) throw new Error("El identificador del píxel son 15 o 16 números. Copialo del Administrador de eventos.");
      if (tk && !/^EAA[A-Za-z0-9]{30,500}$/.test(tk)) throw new Error("Esa no parece la clave de Meta. Empieza con EAA y es larga.");
      const sigue = !tk && antes?.pixel === px ? antes.token : "";
      guardar(L.meta, { pixel: px, token: !!tk || !!sigue, fin: tk ? tk.slice(-4) : sigue ? antes.fin : "", prueba: d.prueba || "", desde: new Date().toISOString() }); // en la demo no se guarda la clave
      return Meta.estado();
    },
    async desconectar() { if (demo) { guardar(L.meta, null); guardar(L.ev, null); return Meta.estado(); } const e = await K.accion("desconectar", { pasarela: "meta" }); return { meta: e.meta, feed: e.feed }; },
    /* Archivo de productos (CSV) para el Administrador de ventas de Meta. Mismo formato que api/productos.php. */
    csv(prods, base, marca) {
      const q = (s) => `"${String(s ?? "").replace(/[\u0000-\u001f]+/g, " ").replace(/"/g, '""').trim()}"`;
      const abs = (u) => { try { return new URL(u, base).href; } catch { return ""; } };
      const num = (n) => Number(n).toFixed(2) + " ARS";
      const validos = prods.filter((p) => p.activo !== false && window.Util.precioFinal(p) > 0 && (p.imagenes || []).length && !/^(data|blob):/.test(p.imagenes[0]));
      const filas = validos.map((p) => { const f = window.Util.precioFinal(p); const fotos = p.imagenes.filter((u) => !/^(data|blob):/.test(u));
        return [p.id, p.titulo.slice(0, 150), (p.descripcion || p.titulo).slice(0, 4000), p.agotado ? "out of stock" : "in stock", "new", num(p.precio), f < Number(p.precio) ? num(f) : "", enlace(p.id, base), abs(fotos[0]), fotos.slice(1, 5).map(abs).join(","), marca, p.categoria || ""].map(q).join(","); });
      return { texto: "id,title,description,availability,condition,price,sale_price,link,image_link,additional_image_link,brand,product_type\r\n" + filas.join("\r\n") + "\r\n", cantidad: validos.length };
    }
  };
  const base = () => new URL(".", location.href).href;
  const enlace = (id, b = base()) => new URL("index.html?producto=" + encodeURIComponent(id), b).href;

  window.Integra = { demo, ESTADOS, MENSAJES, Pedidos, Meta, celular, mostrarCel, nuevoId, numero, texto, enlace, base };
})();
