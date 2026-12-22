/* Envío por distancia — funciones comunes del panel y del catálogo.
   ajustes.ubicacion = { lat, lng, fuente: "direccion" | "gps" | "manual" }
   ajustes.envio     = { activo, tramos: [{ km, precio }], fuera: "coordinar" | "no", gratis_desde }
   La distancia es en línea recta desde el local (un radio en el mapa). */
(function () {
  const R = 6371;
  const rad = (x) => (x * Math.PI) / 180;
  const num = (x) => (typeof x === "number" ? x : parseFloat(String(x).replace(",", ".")));
  const valida = (u) => !!u && Number.isFinite(num(u.lat)) && Number.isFinite(num(u.lng)) && Math.abs(num(u.lat)) <= 90 && Math.abs(num(u.lng)) <= 180 && !(num(u.lat) === 0 && num(u.lng) === 0);

  function distanciaKm(a, b) {
    if (!valida(a) || !valida(b)) return null;
    const dLat = rad(num(b.lat) - num(a.lat)), dLng = rad(num(b.lng) - num(a.lng));
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(num(a.lat))) * Math.cos(rad(num(b.lat))) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  // limpia lo que guarda el panel (también lo usa el servidor con la misma regla)
  function normalizar(e) {
    const t = (Array.isArray(e && e.tramos) ? e.tramos : [])
      .map((x) => ({ km: Math.round(num(x.km) * 10) / 10, precio: Math.round(num(x.precio)) }))
      .filter((x) => Number.isFinite(x.km) && x.km > 0 && x.km <= 100 && Number.isFinite(x.precio) && x.precio >= 0 && x.precio <= 10000000)
      .sort((a, b) => a.km - b.km)
      .filter((x, i, arr) => i === 0 || x.km !== arr[i - 1].km)
      .slice(0, 6);
    const g = Math.round(num(e && e.gratis_desde));
    return { activo: !!(e && e.activo) && t.length > 0, tramos: t, fuera: e && e.fuera === "no" ? "no" : "coordinar", gratis_desde: Number.isFinite(g) && g > 0 ? g : null };
  }

  /* Costo para un cliente a `km` del local con un pedido de `total`.
     estado: "ok" (monto > 0), "gratis", "coordinar" (más lejos o sin dato), "fuera" (no hay envío),
             "sin_dato" (todavía no sabemos dónde está el cliente). */
  function costo(aj, km, total) {
    const e = normalizar(aj && aj.envio);
    if (!e.activo || !valida(aj && aj.ubicacion)) return { estado: "apagado", monto: 0 };
    if (km == null || !Number.isFinite(km)) return { estado: "sin_dato", monto: 0 };
    const tramo = e.tramos.find((x) => km <= x.km);
    if (!tramo) return { estado: e.fuera === "no" ? "fuera" : "coordinar", monto: 0, km, max: e.tramos[e.tramos.length - 1].km };
    if (e.gratis_desde && total >= e.gratis_desde) return { estado: "gratis", monto: 0, km, tramo };
    return { estado: tramo.precio > 0 ? "ok" : "gratis", monto: tramo.precio, km, tramo };
  }

  // "-32.8895, -68.8458", o un link largo de Google Maps (@lat,lng · !3dlat!4dlng · q=lat,lng · ll=lat,lng)
  function leerCoordenadas(txt) {
    const s = String(txt || "").trim(); if (!s) return null;
    const pat = [/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/, /@(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/, /[?&](?:q|ll|query|destination)=(-?\d{1,2}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)/i, /^(-?\d{1,2}[.,]\d+)\s*[,;\s]\s*(-?\d{1,3}[.,]\d+)$/];
    for (const p of pat) { const m = s.match(p); if (m) { const u = { lat: num(m[1]), lng: num(m[2]) }; if (valida(u)) return u; } }
    return null;
  }

  // Busca una dirección en OpenStreetMap (gratis, sin clave). `cerca`: el local, para preferir resultados de su zona.
  let ultima = 0;
  async function geocodificar(texto, cerca) {
    const q = String(texto || "").trim(); if (q.length < 4) return null;
    const espera = 1100 - (Date.now() - ultima); if (espera > 0) await new Promise((r) => setTimeout(r, espera)); // máximo 1 pedido por segundo
    ultima = Date.now();
    const p = new URLSearchParams({ format: "jsonv2", limit: "1", countrycodes: "ar", "accept-language": "es", q });
    if (valida(cerca)) { const la = num(cerca.lat), ln = num(cerca.lng); p.set("viewbox", `${ln - 0.35},${la + 0.35},${ln + 0.35},${la - 0.35}`); }
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?" + p, { signal: ctl.signal, headers: { Accept: "application/json" } });
      if (!r.ok) return null;
      const d = await r.json();
      if (!Array.isArray(d) || !d[0]) return null;
      const u = { lat: Math.round(num(d[0].lat) * 1e6) / 1e6, lng: Math.round(num(d[0].lon) * 1e6) / 1e6, nombre: d[0].display_name || "" };
      return valida(u) ? u : null;
    } catch { return null; } finally { clearTimeout(t); }
  }

  function miUbicacion() {
    return new Promise((ok, mal) => {
      if (!navigator.geolocation) return mal(new Error("Este navegador no comparte la ubicación."));
      navigator.geolocation.getCurrentPosition(
        (p) => ok({ lat: Math.round(p.coords.latitude * 1e6) / 1e6, lng: Math.round(p.coords.longitude * 1e6) / 1e6, precision: p.coords.accuracy }),
        (e) => mal(new Error(e && e.code === 1 ? "No diste permiso para usar la ubicación." : "No se pudo obtener la ubicación. Probá de nuevo.")),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
    });
  }

  const coord = (u) => `${num(u.lat).toFixed(6)},${num(u.lng).toFixed(6)}`;
  const mapaUrl = (u, z = 15) => `https://www.google.com/maps?q=${coord(u)}&z=${z}&hl=es&output=embed`;
  const linkMaps = (u) => `https://www.google.com/maps/search/?api=1&query=${coord(u)}`;
  const km = (x) => (x < 1 ? `${Math.round(x * 1000)} m` : `${(Math.round(x * 10) / 10).toLocaleString("es-AR")} km`);

  window.Envio = { distanciaKm, normalizar, costo, leerCoordenadas, geocodificar, miUbicacion, mapaUrl, linkMaps, valida, km };
})();
