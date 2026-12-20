/* Panel → Ajustes → "Diseño del catálogo" (Diseños Salto).
   El dueño prueba cada diseño (abre el catálogo con ?tema=) y elige uno; se guarda en ajustes.tema.
   Planes Pro y Max: lo cambia el dueño. Plan Esencial: lo elige Salto Digital al armar el catálogo.
   Interruptor "Fiestas automático": del 1/12 al 6/1 el catálogo usa el diseño Fiestas y después vuelve solo. */
(function () {
  const LISTA = window.TEMAS || [];
  const panel = document.getElementById("panelAj");
  if (!panel || !LISTA.length) return;
  const P = window.Planes;
  const puede = () => !P || P.tiene("pro");
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs = {}, ...hijos) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "text") e.textContent = v; else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v === true ? "" : v);
    }
    hijos.flat().filter(Boolean).forEach((h) => e.append(h));
    return e;
  };

  const caja = el("div", { class: "temas-caja", id: "bloqueTemas" });
  panel.prepend(caja);

  async function usar(t) {
    if (!window.Admin || !puede()) return;
    const aj = Admin.ajustes();
    aj.tema = t.id;
    try {
      await Datos.guardarAjustes(aj);
      try { localStorage.setItem("ey_tema", t.id); } catch {}
      Admin.avisar(`Diseño «${t.nombre}» aplicado ✓`);
      pintar();
    } catch (e) { Admin.avisar("No se pudo guardar: " + e.message); }
  }

  async function fiestas(activo) {
    if (!window.Admin || !puede()) return;
    const aj = Admin.ajustes();
    aj.tema_fiestas = !!activo;
    try { await Datos.guardarAjustes(aj); Admin.avisar(activo ? "Listo: del 1/12 al 6/1 se usa el diseño Fiestas ✓" : "Fiestas automático desactivado"); }
    catch (e) { Admin.avisar("No se pudo guardar: " + e.message); }
  }

  function pintar() {
    const aj = window.Admin ? Admin.ajustes() : {};
    const enUso = LISTA.some((t) => t.id === aj.tema) ? aj.tema : ((window.CONFIG || {}).TEMA || "natural");
    const ok = puede();
    const actual = LISTA.find((t) => t.id === enUso) || LISTA[0];
    caja.replaceChildren(
      el("p", { class: "ayuda temas-intro" }, "Elegí entre los ", el("b", { text: `${LISTA.length} Diseños Salto` }), ". Tocá ", el("b", { text: "Probar" }),
        " para ver tu catálogo con ese diseño (con tus productos) antes de elegirlo. Tus productos, precios y datos no cambian."),
      el("p", { class: "temas-actual" }, "Diseño actual: ", el("b", { text: actual.nombre })),
      ok ? null : el("p", { class: "temas-plan" }, el("b", { text: "Tu plan Esencial incluye un diseño." }),
        " Lo elegimos con vos al armar el catálogo. Con el plan Pro o Max lo cambiás vos cuando quieras, desde acá."),
      el("div", { class: "temas-grilla", role: "list" }, ...LISTA.map((t) => {
        const activo = t.id === enUso;
        return el("article", { class: "tema-tarjeta" + (activo ? " activo" : ""), role: "listitem", "aria-label": `Diseño ${t.nombre}${activo ? " (en uso)" : ""}` },
          el("div", { class: "tema-foto" },
            el("img", { src: `img/temas/${t.id}.jpg`, alt: "", loading: "lazy" }),
            activo ? el("span", { class: "tema-uso", text: "En uso" }) : null),
          el("div", { class: "tema-info" },
            el("div", { class: "tema-cab" }, el("h3", { text: t.nombre }),
              el("span", { class: "tema-colores", "aria-hidden": "true" }, ...t.colores.map((c) => { const s = el("i"); s.style.background = c; return s; }))),
            el("p", { class: "tema-lema", text: t.lema }),
            el("p", { class: "tema-ideal" }, el("b", { text: "Ideal para: " }), t.ideal),
            el("div", { class: "tema-acc" },
              el("a", { class: "btn claro", href: `index.html?tema=${t.id}`, target: "_blank", rel: "noopener", text: "Probar" }),
              activo ? el("button", { class: "btn", type: "button", disabled: true, text: "En uso ✓" })
                : el("button", { class: "btn salvia", type: "button", disabled: !ok, title: ok ? null : "Disponible en los planes Pro y Max", text: "Usar este diseño", onclick: () => usar(t) }))));
      })),
      el("label", { class: "interruptor temas-fiestas" },
        el("span", {}, el("b", { text: "Fiestas automático" }), el("br"),
          el("small", { class: "ayuda", text: "Del 1 de diciembre al 6 de enero el catálogo usa el diseño Fiestas (luces, nieve y cuenta regresiva). Después vuelve solo a tu diseño." })),
        el("input", { type: "checkbox", id: "ajFiestas", disabled: !ok, onchange: (e) => fiestas(e.target.checked) }))
    );
    $("ajFiestas").checked = !!aj.tema_fiestas;
  }

  document.addEventListener("ey:panel", pintar);
  if (window.Admin) pintar();
})();
