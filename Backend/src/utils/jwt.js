import jwt from "jsonwebtoken";
import config from "../config/config.js";
import logger from "../utils/logger.js";

/**
 * Genera un token JWT firmado con HS256.
 *
 * El payload incluye el secreto CSRF de la sesión (`csrf`), que el
 * frontend replica en la cabecera `X-CSRF-Token` de las peticiones
 * que modifican datos. Al estar firmado dentro del JWT, un origen no
 * confiable no puede conocerlo ni falsificar la cabecera.
 *
 * @param {object} usuario Objeto con id, email y rol.
 * @param {string} csrf Secreto CSRF de la sesión.
 */
export const firmarToken = (usuario, csrf) =>
  jwt.sign(
    {
      sub: usuario._id.toString(),
      email: usuario.email,
      rol: usuario.rol,
      nombre: usuario.nombre,
      csrf,
    },
    config.jwt.secreto,
    { expiresIn: config.jwt.expiraEn, algorithm: "HS256" }
  );

/**
 * Verifica un token JWT.
 * @returns {object|null} Payload del token o null si es inválido/expirado.
 */
export const verificarToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.secreto, { algorithms: ["HS256"] });
  } catch (error) {
    logger.debug("Token rechazado", { motivo: error.name });
    return null;
  }
};
