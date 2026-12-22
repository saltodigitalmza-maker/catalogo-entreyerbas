/* =========================================================
   CONFIGURACIÓN DEL CATÁLOGO — Entre Yerbas
   Completá estos datos una sola vez (ver LEEME.md).
   Si SUPABASE_URL queda vacío, el catálogo funciona en
   "modo demo": los cambios se guardan solo en este navegador.
   ========================================================= */
window.CONFIG = {
  // Datos de tu proyecto en supabase.com → Project Settings → API
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",

  // Número de WhatsApp que recibe los pedidos (se puede cambiar
  // después desde el panel de administrador → Ajustes).
  // Formato: 549 + código de área sin 0 + número sin 15. Ej: 5492614123456
  WHATSAPP: "5492610000000",

  // Al ingresar como administrador podés escribir solo el usuario
  // (ej: "admin"); se completa como admin@DOMINIO_USUARIO.
  DOMINIO_USUARIO: "entreyerbas.com",

  // Demo de planes (Esencial / Pro / Max) para mostrar en presentaciones.
  // En el sitio real del cliente: DEMO_PLANES: false y PLAN con el plan contratado.
  DEMO_PLANES: true,
  PLAN: "esencial",

  // Cobros online (Mercado Pago / Openpay) y Club vip: servidor PHP en Hostinger (carpeta api/).
  // En el sitio real: API_COBROS: "api/". Vacío = demo simulada (no cobra nada).
  API_COBROS: "",
  DEMO_PREMIO: "1 yerba de 500 g de regalo",

  // Opcional (recomendado): protección anti-robots en el ingreso del administrador.
  // Clave de sitio de Cloudflare Turnstile (gratis). Ver LEEME.md → Seguridad. Dejar vacío para no usarla.
  TURNSTILE_SITE_KEY: "",

  INSTAGRAM: "entreyerbas",
  NOMBRE: "Entre Yerbas",

  // Categorías en el orden en que aparecen, con una línea que explica el término técnico
  // en palabras simples. Las categorías que no estén acá se muestran después, sin explicación.
  CATEGORIAS: [
    { nombre: "Para empezar a probar", detalle: "Kits con paquetes chicos para descubrir tu yerba" },
    { nombre: "Suaves y equilibradas", detalle: "Con palo, sabor amable. Ideales si venís del súper" },
    { nombre: "Intensas y rendidoras", detalle: "Tipo uruguaya: sin palo, rinden muchos mates sin lavarse" },
    { nombre: "Sabor ahumado a leña", detalle: "Barbacuá: secadas con humo de leña, sabor tradicional" },
    { nombre: "Naturales y orgánicas", detalle: "Cultivadas sin agroquímicos, sabor limpio" },
    { nombre: "Con hierbas y sabores", detalle: "Compuestas y blends: más aromáticas y digestivas" }
  ],

  // Test "Encontrá tu yerba ideal" (debajo de la portada). Para no mostrarlo: TEST: null.
  // Cada producto se marca en el panel con las etiquetas que lo describen; el test
  // recomienda el que más coincide con las respuestas (el paso 1 pesa más que el 3).
  TEST: {
    titulo: "¿No sabés cuál elegir?",
    subtitulo: "Encontrá tu yerba ideal en 3 pasos",
    // grupo: cómo se ordenan en el desplegable "Perfil para el test" del panel
    etiquetas: [
      { id: "suave", grupo: "Sabor", nombre: "Suave", razon: "Es suave y amable desde el primer mate" },
      { id: "intensa", grupo: "Sabor", nombre: "Intensa", razon: "Tiene carácter: amargor intenso y con cuerpo" },
      { id: "rinde", grupo: "Uso y sensación", nombre: "Rinde mucho", razon: "Rinde muchos mates sin lavarse" },
      { id: "terere", grupo: "Uso y sensación", nombre: "Para tereré", razon: "Su molienda gruesa va muy bien con agua fría" },
      { id: "sin_acidez", grupo: "Uso y sensación", nombre: "No da acidez", razon: "No suele dar acidez" },
      { id: "energia", grupo: "Uso y sensación", nombre: "Con cuerpo", razon: "Tiene cuerpo para acompañarte en mateadas largas" },
      { id: "ahumado", grupo: "Sabor", nombre: "Ahumada", razon: "Tiene sabor ahumado a leña (barbacuá)" },
      { id: "clasica", grupo: "Sabor", nombre: "Clásica", razon: "Tiene el sabor tradicional de siempre" },
      { id: "yuyos", grupo: "Tipo de yerba", nombre: "Con hierbas", razon: "Suma otros sabores además de la yerba" },
      { id: "compuesta", grupo: "Tipo de yerba", nombre: "Compuesta / blend", razon: "Es un blend, ideal si te gustan las compuestas" },
      { id: "super", grupo: "Tipo de yerba", nombre: "Para quien viene del súper", razon: "Es un buen primer paso si venís de las yerbas del súper" }
    ],
    pasos: [
      { pregunta: "¿Cómo te gusta tomar el mate?", peso: 3, opciones: [
        { texto: "Suave y amigable", etiquetas: ["suave"] },
        { texto: "Con carácter e intenso", etiquetas: ["intensa"] },
        { texto: "Que rinda muchos litros sin lavarse", etiquetas: ["rinde"] },
        { texto: "Para tereré", etiquetas: ["terere"] }
      ] },
      { pregunta: "¿Qué sensación buscás?", peso: 2, opciones: [
        { texto: "Que no dé acidez", etiquetas: ["sin_acidez"] },
        { texto: "Energía natural y duradera", etiquetas: ["energia", "intensa"] },
        { texto: "Un sabor ahumado o tradicional", etiquetas: ["ahumado", "clasica"] },
        { texto: "Frescura con yuyos", etiquetas: ["yuyos", "compuesta"] }
      ] },
      { pregunta: "¿Qué tomás actualmente?", peso: 1, opciones: [
        { texto: "Me gustan las suaves del súper", etiquetas: ["super", "suave"] },
        { texto: "Tomo las clásicas tradicionales", etiquetas: ["clasica"] },
        { texto: "Me gustan las compuestas con hierbas", etiquetas: ["compuesta", "yuyos"] }
      ] }
    ]
  }
};
