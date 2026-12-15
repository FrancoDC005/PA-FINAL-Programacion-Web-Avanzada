import crypto from "node:crypto";
import config from "../config/config.js";
import logger from "../utils/logger.js";
import { verificarToken } from "../utils/jwt.js";

const NOMBRE_COOKIE = "csrf_token";
const VENTANA_HORARIA_MS = 60 * 60 * 1000;

/**
 * ── Token CSRF vinculado a la sesión ─────────────────────────
 *
 * Seeligió un esquema que no depende de cookies de terceros porque
 * el frontend (Vercel) y el backend (Render) viven en dominios
 * distintos: los navegadores modernos bloquean las cookies
 * entre sitios, de modo que un esquema basado solo en cookie + cabecera
 * fallaría en producción.
 *
 * En su lugar el token CSRF viaja dentro del propio JWT:
 *
 *  1. Al iniciar sesión el servidor genera un secreto aleatorio de
 *     32 bytes (`csrf`) y lo firma dentro del token JWT.
 *  2. El frontend lo recibe en la respuesta y lo replica en la
 *     cabecera `X-CSRF-Token` de cada petición que modifica datos.
 *  3. El backend lo extrae del JWT verificado y lo compara con la
 *     cabecera en tiempo constante.
 *
 * ¿Por qué detiene un ataque CSRF? Un sitio malicioso puede provocar
 * que el navegador envíe una petición, pero no puede leer la
 * respuesta ni conocer el contenido firmado del JWT de la víctima,
 * de modo que nunca puede construir una cabecera `X-CSRF-Token`
 * válida. El token no es adivinable (32 bytes aleatorios) y solo
 * existe dentro de la sesión legítima.
 *
 * Para los endpoints anónimos (registro e inicio de sesión) se usa un
 * token firmado por hora con HMAC, que el frontend obtiene de
 * `GET /api/csrf` y que un origen no permitido tampoco puede leer.
 */

const comparacionSegura = (a, b) => {
  const bufferA = Buffer.from(String(a || ""), "utf8");
  const bufferB = Buffer.from(String(b || ""), "utf8");

  if (bufferA.length === 0 || bufferA.length !== bufferB.length) return false;

  return crypto.timingSafeEqual(bufferA, bufferB);
};

/** Ventana horaria actual, usada para rotar el token anónimo. */
const ventanaActual = (fecha = Date.now()) =>
  Math.floor(fecha / VENTANA_HORARIA_MS);

/**
 * Genera el secreto CSRF que se incrusta en el JWT.
 */
export const generarSecretoCsrf = () => crypto.randomBytes(32).toString("hex");

/**
 * Token CSRF anónimo firmado con HMAC, rotado cada hora.
 * El frontend lo obtiene de `GET /api/csrf` antes de registrarse
 * o iniciar sesión.
 */
export const tokenCsrfAnonimo = (fecha = Date.now()) => {
  const ventana = ventanaActual(fecha);

  return crypto
    .createHmac("sha256", config.jwt.secreto)
    .update(`csrf-anon:${ventana}`)
    .digest("hex");
};

/**
 * Emite el token CSRF anónimo y lo deja disponible en `res.locals`.
 * La cookie se escribe solo como refuerzo para despliegues de un
 * mismo origen; el frontend usa sobre todo el valor del cuerpo.
 */
export const emitirTokenCsrf = (req, res, next) => {
  const token = tokenCsrfAnonimo();

  res.cookie(NOMBRE_COOKIE, token, {
    httpOnly: true,
    secure: config.http.cookieSegura,
    sameSite: config.http.cookieMismoSitio,
    path: "/",
    maxAge: VENTANA_HORARIA_MS,
  });

  res.locals.csrfToken = token;

  next();
};

/**
 * Verifica el token CSRF de las peticiones que modifican datos.
 *
 * El token esperado se determina así:
 *  - Si la petición lleva un JWT (cabecera `Authorization` o cookie
 *    de sesión), se toma el secreto `csrf` firmado dentro del JWT.
 *  - Si es una petición anónima, se acepta el token HMAC de la
 *    ventana horaria actual o de la inmediatamente anterior
 *    (para tolerar un pequeño desfase entre cliente y servidor).
 */
export const verificarTokenCsrf = (req, res, next) => {
  const metodoSeguro = ["GET", "HEAD", "OPTIONS"].includes(req.method);

  if (metodoSeguro) return next();

  const tokenCabecera = req.get("X-CSRF-Token") || req.get("x-csrf-token");

  if (!tokenCabecera) {
    logger.warn("Petición rechazada: token CSRF ausente", {
      ruta: req.originalUrl,
      metodo: req.method,
    });

    return res.status(403).json({
      error: "Token CSRF inválido",
      mensaje:
        "Falta el token de protección CSRF. Recarga la página e inténtalo de nuevo.",
    });
  }

  // El secreto CSRF viaja dentro del JWT. A este punto del flujo el
  // middleware de autenticación por ruta aún no se ha ejecutado, por lo
  // que el token se verifica directamente aquí.
  const cabecera = req.headers.authorization || "";
  const tokenJwt = cabecera.startsWith("Bearer ") ? cabecera.slice(7) : null;

  const payload = tokenJwt ? verificarToken(tokenJwt) : null;
  const tokenSesion = payload?.csrf || req.usuario?.csrf || null;
  if (tokenSesion) {
    if (comparacionSegura(tokenSesion, tokenCabecera)) return next();

    logger.warn("Petición rechazada: token CSRF de sesión no coincide", {
      ruta: req.originalUrl,
      metodo: req.method,
    });

    return res.status(403).json({
      error: "Token CSRF inválido",
      mensaje:
        "La validación de seguridad CSRF falló. Recarga la página e inténtalo de nuevo.",
    });
  }

  // Petición anónima: se valida el token HMAC de la ventana actual
  // o de la anterior.
  const tokenValido = [tokenCsrfAnonimo(), tokenCsrfAnonimo(Date.now() - VENTANA_HORARIA_MS)];

  if (tokenValido.some((esperado) => comparacionSegura(esperado, tokenCabecera))) {
    return next();
  }

  logger.warn("Petición rechazada: token CSRF anónimo no coincide", {
    ruta: req.originalUrl,
    metodo: req.method,
  });

  return res.status(403).json({
    error: "Token CSRF inválido",
    mensaje:
      "La validación de seguridad CSRF falló. Recarga la página e inténtalo de nuevo.",
  });
};

export { NOMBRE_COOKIE };
