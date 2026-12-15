import { Router } from "express";
import { body } from "express-validator";
import { rateLimit } from "express-rate-limit";

import Usuario from "../models/Usuario.js";
import { firmarToken } from "../utils/jwt.js";
import { generarSecretoCsrf } from "../middleware/csrf.js";
import { validarCampos } from "../middleware/validacion.js";
import { requiereAutenticacion } from "../middleware/autenticacion.js";
import config from "../config/config.js";

const router = Router();

/**
 * Límite de peticiones específico para autenticación.
 * Mitiga ataques de fuerza bruta y de credential stuffing.
 */
const limiteAuth = rateLimit({
  windowMs: config.limites.ventanaMin * 60 * 1000,
  max: config.limites.authMaximo,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    error: "Demasiados intentos",
    mensaje:
      "Se ha superado el límite de intentos de acceso. Espera unos minutos antes de reintentar.",
  },
});

const reglasRegistro = [
  body("nombre")
    .trim()
    .escape()
    .isLength({ min: 3, max: 80 })
    .withMessage("El nombre debe tener entre 3 y 80 caracteres."),
  body("email")
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage("Ingresa un correo electrónico válido."),
  body("password")
    .isLength({ min: 6, max: 72 })
    .withMessage("La contraseña debe tener entre 6 y 72 caracteres."),
];

const reglasLogin = [
  body("email")
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage("Ingresa un correo electrónico válido."),
  body("password")
    .notEmpty()
    .withMessage("La contraseña es obligatoria."),
];

/**
 * POST /api/auth/registro
 * Crea una cuenta de estudiante y devuelve el token de sesión.
 */
router.post(
  "/registro",
  limiteAuth,
  reglasRegistro,
  validarCampos,
  async (req, res, next) => {
    try {
      const { nombre, email, password } = req.body;

      const existente = await Usuario.findOne({ email });
      if (existente) {
        return res.status(409).json({
          error: "Correo duplicado",
          mensaje: "Ya existe una cuenta registrada con ese correo.",
        });
      }

      const usuario = await Usuario.create({
        nombre,
        email,
        password,
        rol: "estudiante",
      });

      const csrf = generarSecretoCsrf();
      const token = firmarToken(usuario, csrf);

      res.cookie("token", token, {
        httpOnly: true,
        secure: config.http.cookieSegura,
        sameSite: config.http.cookieMismoSitio,
        path: "/",
        maxAge: 2 * 60 * 60 * 1000,
      });

      return res.status(201).json({
        mensaje: "Cuenta creada correctamente.",
        token,
        csrfToken: csrf,
        usuario: usuario.aObjetoPublico(),
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({
          error: "Correo duplicado",
          mensaje: "Ya existe una cuenta registrada con ese correo.",
        });
      }
      return next(error);
    }
  }
);

/**
 * POST /api/auth/login
 * Verifica las credenciales y devuelve el token de sesión.
 */
router.post("/login", limiteAuth, reglasLogin, validarCampos, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const usuario = await Usuario.findOne({ email }).select("+password");

    // Mensaje idéntico en ambos casos para no revelar qué correos existen.
    if (!usuario || !(await usuario.compararPassword(password))) {
      return res.status(401).json({
        error: "Credenciales inválidas",
        mensaje: "El correo o la contraseña son incorrectos.",
      });
    }

    if (!usuario.activo) {
      return res.status(403).json({
        error: "Cuenta inactiva",
        mensaje: "Tu cuenta está desactivada. Contacta al administrador.",
      });
    }

    const csrf = generarSecretoCsrf();
    const token = firmarToken(usuario, csrf);

    res.cookie("token", token, {
      httpOnly: true,
      secure: config.http.cookieSegura,
      sameSite: config.http.cookieMismoSitio,
      path: "/",
      maxAge: 2 * 60 * 60 * 1000,
    });

    return res.json({
      mensaje: "Sesión iniciada correctamente.",
      token,
      csrfToken: csrf,
      usuario: usuario.aObjetoPublico(),
    });
  } catch (error) {
    return next(error);
  }
});

/**
 * GET /api/auth/perfil
 * Devuelve los datos del usuario autenticado.
 */
router.get("/perfil", requiereAutenticacion, async (req, res, next) => {
  try {
    const usuario = await Usuario.findById(req.usuario.id);

    if (!usuario) {
      return res.status(404).json({
        error: "Usuario no encontrado",
        mensaje: "La cuenta asociada al token ya no existe.",
      });
    }

    return res.json({ usuario: usuario.aObjetoPublico() });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/auth/logout
 * Elimina la cookie de sesión.
 */
router.post("/logout", (req, res) => {
  res.clearCookie("token", { path: "/" });

  return res.json({ mensaje: "Sesión cerrada correctamente." });
});

export default router;
