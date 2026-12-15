import configuracion from "../config/configuracion";

const NIVELES = {
  info: "[INFO]",
  aviso: "[AVISO]",
  error: "[ERROR]",
  depuracion: "[DEPURACION]",
};

/**
 * Registro de eventos en la consola del navegador.
 * En producción solo se conservan las advertencias y los errores,
 * para no saturar la consola ni exponer datos de la sesión.
 */
const registrar = (nivel, mensaje, datos = {}) => {
  if (!configuracion.caracteristicas.habilitarLogs) return;

  if (nivel === "depuracion" && !configuracion.caracteristicas.modoDebug) return;

  const etiqueta = NIVELES[nivel] || NIVELES.info;

  if (nivel === "error") console.error(etiqueta, mensaje, datos);
  else if (nivel === "aviso") console.warn(etiqueta, mensaje, datos);
  else console.info(etiqueta, mensaje, datos);
};

export const logger = {
  info: (mensaje, datos) => registrar("info", mensaje, datos),
  aviso: (mensaje, datos) => registrar("aviso", mensaje, datos),
  error: (mensaje, datos) => registrar("error", mensaje, datos),
  depuracion: (mensaje, datos) => registrar("depuracion", mensaje, datos),
};

export default logger;
