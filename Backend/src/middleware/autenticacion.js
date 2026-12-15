import { verificarToken } from "../utils/jwt.js";
import logger from "../utils/logger.js";

/**
 * Middleware de autenticación por token JWT.
 *
 * Acepta el token en la cabecera `Authorization: Bearer <token>`
 * o en la cookie httpOnly `token`. La cookie permite que el panel
 * funcione con `withCredentials` desde el frontend desplegado.
 */
export const requiereAutenticacion = (req, res, next) => {
  const cabecera = req.headers.authorization || "";
  const tokenDeCabecera = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : null;
  const tokenDeCookie = req.cookies?.token || null;

  const token = tokenDeCabecera || tokenDeCookie;

  if (!token) {
    return res.status(401).json({
      error: "No autorizado",
      mensaje: "Debes iniciar sesión para acceder a este recurso.",
    });
  }

  const payload = verificarToken(token);

  if (!payload) {
    logger.warn("Intento de acceso con token inválido", { ruta: req.originalUrl });
    return res.status(401).json({
      error: "Token inválido",
      mensaje: "Tu sesión expiró o el token no es válido. Vuelve a iniciar sesión.",
    });
  }

  req.usuario = {
    id: payload.sub,
    email: payload.email,
    rol: payload.rol,
    nombre: payload.nombre,
  };

  next();
};

/**
 * Middleware de autorización por rol.
 * Debe ejecutarse después de `requiereAutenticacion`.
 */
export const requiereRol = (...rolesPermitidos) => (req, res, next) => {
  if (!req.usuario) {
    return res.status(401).json({
      error: "No autorizado",
      mensaje: "Debes iniciar sesión para acceder a este recurso.",
    });
  }

  if (!rolesPermitidos.includes(req.usuario.rol)) {
    logger.warn("Acceso denegado por rol", {
      ruta: req.originalUrl,
      rol: req.usuario.rol,
    });

    return res.status(403).json({
      error: "Acceso denegado",
      mensaje: "No tienes permisos para realizar esta acción.",
    });
  }

  next();
};
