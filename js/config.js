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

  // Opcional (recomendado): protección anti-robots en el ingreso del administrador.
  // Clave de sitio de Cloudflare Turnstile (gratis). Ver LEEME.md → Seguridad. Dejar vacío para no usarla.
  TURNSTILE_SITE_KEY: "",

  INSTAGRAM: "entreyerbas",
  NOMBRE: "Entre Yerbas"
};
