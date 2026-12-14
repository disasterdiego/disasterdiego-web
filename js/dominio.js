// Un solo dominio (14/12/2026): si alguien entra por *.pages.dev (la dirección interna de Cloudflare),
// pasa a https://disasterdiego.com con la misma ruta. Cloudflare no deja hacer este 301 desde el repo
// (hace falta una regla en su panel); mientras, esto lo resuelve en el navegador antes de pintar nada.
// Para probar una rama sin que salte: añade ?rama a la dirección.
if (/\.pages\.dev$/.test(location.hostname) && !/[?&]rama\b/.test(location.search)) {
  location.replace('https://disasterdiego.com' + location.pathname + location.search + location.hash);
}
