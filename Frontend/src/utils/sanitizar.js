import DOMPurify from "dompurify";

/**
 * Sanitización de contenidoproveniente de la base de datos.
 *
 * React escapa por defecto el contenido que se renderiza como texto,
 * pero cuando un texto puede contener HTML (por ejemplo, la respuesta
 * de la oficina administrativa) se sanitiza con DOMPurify antes de
 * insertarlo. Esta es la defensa del lado del cliente contra XSS.
 */
export const sanitizar = (contenido, etiquetasPermitidas) => {
  const opciones = etiquetasPermitidas
    ? { ALLOWED_TAGS: etiquetasPermitidas, ALLOWED_ATTR: [] }
    : { ALLOWED_TAGS: ["b", "i", "em", "strong", "p", "br", "ul", "li"], ALLOWED_ATTR: [] };

  return DOMPurify.sanitize(String(contenido ?? ""), opciones);
};

/**
 * Convierte texto plano en HTML escapado, para los casos en que no
 * se admite ninguna etiqueta.
 */
export const escaparTexto = (contenido) =>
  String(contenido ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export default sanitizar;
