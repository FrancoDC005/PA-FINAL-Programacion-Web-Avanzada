import config from "../config/config.js";

const NIVELES = { error: 50, warn: 40, info: 30, debug: 20 };

const nivelActivo = NIVELES[config.registro.nivel] ?? NIVELES.info;

/**
 * Registro estructurado en formato JSON (una línea por evento).
 * En producción la salida de consola es consumida por el agregador
 * de logs de Render; en desarrollo se mantiene igual para que el
 * formato sea idéntico en ambos entornos.
 */
const emitir = (nivel, mensaje, datos = {}) => {
  if ((NIVELES[nivel] ?? 0) < nivelActivo) return;

  const registro = {
    timestamp: new Date().toISOString(),
    nivel,
    mensaje,
    ...datos,
  };

  const linea = JSON.stringify(registro);

  if (nivel === "error") console.error(linea);
  else if (nivel === "warn") console.warn(linea);
  else console.log(linea);
};

export const logger = {
  error: (mensaje, datos) => emitir("error", mensaje, datos),
  warn: (mensaje, datos) => emitir("warn", mensaje, datos),
  info: (mensaje, datos) => emitir("info", mensaje, datos),
  debug: (mensaje, datos) => emitir("debug", mensaje, datos),
  nivelActivo: config.registro.nivel,
};

export default logger;
