/* Se carga en el <head>: pone el tema guardado antes de que se dibuje la página, así no "parpadea".
   Orden: vista previa (?tema=) → último tema usado en este navegador → el que trae el HTML. */
(function () {
  var html = document.documentElement, id = "";
  try { id = new URLSearchParams(location.search).get("tema") || ""; } catch (e) {}
  if (!/^[a-z]{3,20}$/.test(id)) { id = ""; try { id = localStorage.getItem("ey_tema") || ""; } catch (e) {} }
  if (!/^[a-z]{3,20}$/.test(id)) id = html.getAttribute("data-tema") || "natural";
  html.setAttribute("data-tema", id);
  if (id !== "natural" && !document.querySelector('link[href^="css/tema-' + id + '.css"]')) {
    var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/tema-" + id + ".css"; l.id = "hojaTema";
    document.head.appendChild(l);
  }
})();
