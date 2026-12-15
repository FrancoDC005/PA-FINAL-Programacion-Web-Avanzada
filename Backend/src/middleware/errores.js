import logger from "../utils/logger.js";

/**
 * Middleware de registro de peticiones.
 * Anota cada respuesta con su código HTTP y su duración en ms.
 */
export const registrarPeticion = (req, res, next) => {
  const inicio = process.hrtime.bigint();

  res.on("finish", () => {
    const duracionMs = Number(process.hrtime.bigint() - inicio) / 1_000_000;

    const datos = {
      metodo: req.method,
      ruta: req.originalUrl,
      estado: res.statusCode,
      duracionMs: Number(duracionMs.toFixed(2)),
      ip: req.ip,
      usuario: req.usuario?.email,
    };

    if (res.statusCode >= 500) logger.error("Petición completada con error", datos);
    else if (res.statusCode >= 400) logger.warn("Petición rechazada", datos);
    else logger.info("Petición completada", datos);
  });

  next();
};

/**
 * Manejador central de errores.
 * Devuelve un JSON consistente y no filtra detalles internos
 * de la pila de llamadas al cliente.
 */
export const manejadorErrores = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  logger.error("Error no controlado", {
    ruta: req.originalUrl,
    metodo: req.method,
    mensaje: error.message,
  });

  const codigo = error.statusCode || 500;

  res.status(codigo).json({
    error: codigo === 500 ? "Error interno del servidor" : error.message,
    mensaje:
      codigo === 500
        ? "Ocurrió un error inesperado. Inténtalo de nuevo en unos minutos."
        : error.message,
  });
};

/**
 * Ruta no encontrada.
 */
export const noEncontrado = (req, res) => {
  res.status(404).json({
    error: "Recurso no encontrado",
    mensaje: `No existe el recurso ${req.method} ${req.originalUrl}.`,
  });
};
