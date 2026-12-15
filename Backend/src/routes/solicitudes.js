import { Router } from "express";
import { body, param, query } from "express-validator";

import Solicitud, { TIPOS_SOLICITUD, ESTADOS_SOLICITUD } from "../models/Solicitud.js";
import Usuario from "../models/Usuario.js";
import { validarCampos } from "../middleware/validacion.js";
import { requiereAutenticacion, requiereRol } from "../middleware/autenticacion.js";

const router = Router();

/**
 * Genera un código de solicitud legible y único: SOL-2026-004.
 */
const generarCodigo = async () => {
  const anio = new Date().getFullYear();
  const prefijo = `SOL-${anio}-`;

  const total = await Solicitud.countDocuments({
    codigo: { $regex: new RegExp(`^${prefijo}`) },
  });

  return `${prefijo}${String(total + 1).padStart(3, "0")}`;
};

const reglasCrear = [
  body("tipo")
    .trim()
    .isIn(TIPOS_SOLICITUD)
    .withMessage(`El tipo debe ser uno de: ${TIPOS_SOLICITUD.join(", ")}.`),
  body("asunto")
    .trim()
    .escape()
    .isLength({ min: 4, max: 140 })
    .withMessage("El asunto debe tener entre 4 y 140 caracteres."),
  body("descripcion")
    .trim()
    .escape()
    .isLength({ min: 10, max: 2000 })
    .withMessage("La descripción debe tener entre 10 y 2000 caracteres."),
];

const reglasActualizarEstado = [
  body("estado")
    .trim()
    .isIn(ESTADOS_SOLICITUD)
    .withMessage(`El estado debe ser uno de: ${ESTADOS_SOLICITUD.join(", ")}.`),
  body("respuesta")
    .optional()
    .trim()
    .escape()
    .isLength({ max: 1000 })
    .withMessage("La respuesta no puede superar 1000 caracteres."),
];

/**
 * GET /api/solicitudes
 * Lista las solicitudes.
 *  - Estudiante: solo las propias.
 *  - Administrativo: todas, con filtros por estado, tipo y búsqueda.
 */
router.get(
  "/",
  requiereAutenticacion,
  query("estado")
    .optional()
    .trim()
    .isIn(ESTADOS_SOLICITUD)
    .withMessage("El estado del filtro no es válido."),
  query("tipo")
    .optional()
    .trim()
    .isIn(TIPOS_SOLICITUD)
    .withMessage("El tipo del filtro no es válido."),
  query("busqueda")
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage("La búsqueda es demasiado larga."),
  validarCampos,
  async (req, res, next) => {
    try {
      const filtros = {};

      if (req.usuario.rol === "administrativo") {
        if (req.query.estado) filtros.estado = req.query.estado;
        if (req.query.tipo) filtros.tipo = req.query.tipo;

        if (req.query.busqueda) {
          const termino = new RegExp(
            req.query.busqueda.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
            "i"
          );
          filtros.$or = [
            { asunto: termino },
            { descripcion: termino },
            { codigo: termino },
            { "estudiante.nombre": termino },
          ];
        }
      } else {
        filtros["estudiante.id"] = req.usuario.id;
      }

      const solicitudes = await Solicitud.find(filtros).sort({ createdAt: -1 });

      return res.json({
        total: solicitudes.length,
        solicitudes,
      });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * GET /api/solicitudes/:codigo
 * Detalle de una solicitud.
 */
router.get(
  "/:codigo",
  requiereAutenticacion,
  param("codigo")
    .trim()
    .isLength({ min: 3, max: 40 })
    .withMessage("El código de solicitud no es válido."),
  validarCampos,
  async (req, res, next) => {
    try {
      const solicitud = await Solicitud.findOne({ codigo: req.params.codigo });

      if (!solicitud) {
        return res.status(404).json({
          error: "Solicitud no encontrada",
          mensaje: "No existe una solicitud con ese código.",
        });
      }

      const esDueño = solicitud.estudiante.id.toString() === req.usuario.id;
      const esAdministrativo = req.usuario.rol === "administrativo";

      if (!esDueño && !esAdministrativo) {
        return res.status(403).json({
          error: "Acceso denegado",
          mensaje: "No tienes permisos para ver esta solicitud.",
        });
      }

      return res.json({ solicitud });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * POST /api/solicitudes
 * Crea una solicitud (estudiante autenticado).
 */
router.post(
  "/",
  requiereAutenticacion,
  requiereRol("estudiante", "administrativo"),
  reglasCrear,
  validarCampos,
  async (req, res, next) => {
    try {
      const { tipo, asunto, descripcion } = req.body;

      const usuario = await Usuario.findById(req.usuario.id);
      if (!usuario) {
        return res.status(404).json({
          error: "Usuario no encontrado",
          mensaje: "No se pudo asociar la solicitud a tu cuenta.",
        });
      }

      const codigo = await generarCodigo();

      const solicitud = await Solicitud.create({
        codigo,
        tipo,
        asunto,
        descripcion,
        estado: "pendiente",
        estudiante: {
          id: usuario._id,
          nombre: usuario.nombre,
          email: usuario.email,
        },
        historial: [
          {
            estado: "pendiente",
            respuesta: "Solicitud registrada por el sistema.",
            por: usuario.email,
          },
        ],
      });

      return res.status(201).json({
        mensaje: "Solicitud registrada correctamente.",
        solicitud,
      });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * PUT /api/solicitudes/:codigo
 * Edita asunto y descripción de una solicitud propia que siga pendiente.
 */
router.put(
  "/:codigo",
  requiereAutenticacion,
  requiereRol("estudiante"),
  param("codigo")
    .trim()
    .isLength({ min: 3, max: 40 })
    .withMessage("El código de solicitud no es válido."),
  body("asunto")
    .optional()
    .trim()
    .escape()
    .isLength({ min: 4, max: 140 })
    .withMessage("El asunto debe tener entre 4 y 140 caracteres."),
  body("descripcion")
    .optional()
    .trim()
    .escape()
    .isLength({ min: 10, max: 2000 })
    .withMessage("La descripción debe tener entre 10 y 2000 caracteres."),
  validarCampos,
  async (req, res, next) => {
    try {
      const solicitud = await Solicitud.findOne({ codigo: req.params.codigo });

      if (!solicitud) {
        return res.status(404).json({
          error: "Solicitud no encontrada",
          mensaje: "No existe una solicitud con ese código.",
        });
      }

      if (solicitud.estudiante.id.toString() !== req.usuario.id) {
        return res.status(403).json({
          error: "Acceso denegado",
          mensaje: "Solo puedes editar tus propias solicitudes.",
        });
      }

      if (solicitud.estado !== "pendiente") {
        return res.status(409).json({
          error: "Solicitud en proceso",
          mensaje:
            "La solicitud ya fue revisada por el área administrativa y no puede editarse.",
        });
      }

      if (req.body.asunto) solicitud.asunto = req.body.asunto;
      if (req.body.descripcion) solicitud.descripcion = req.body.descripcion;

      await solicitud.save();

      return res.json({
        mensaje: "Solicitud actualizada correctamente.",
        solicitud,
      });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * PATCH /api/solicitudes/:codigo/estado
 * Cambia el estado de una solicitud (solo administrativo).
 */
router.patch(
  "/:codigo/estado",
  requiereAutenticacion,
  requiereRol("administrativo"),
  param("codigo")
    .trim()
    .isLength({ min: 3, max: 40 })
    .withMessage("El código de solicitud no es válido."),
  reglasActualizarEstado,
  validarCampos,
  async (req, res, next) => {
    try {
      const solicitud = await Solicitud.findOne({ codigo: req.params.codigo });

      if (!solicitud) {
        return res.status(404).json({
          error: "Solicitud no encontrada",
          mensaje: "No existe una solicitud con ese código.",
        });
      }

      const { estado, respuesta = "" } = req.body;

      solicitud.estado = estado;
      solicitud.respuesta = respuesta;
      solicitud.historial.push({
        estado,
        respuesta,
        por: req.usuario.email,
      });

      await solicitud.save();

      return res.json({
        mensaje: `Solicitud actualizada a "${estado}".`,
        solicitud,
      });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * DELETE /api/solicitudes/:codigo
 * Elimina una solicitud propia que siga pendiente.
 */
router.delete(
  "/:codigo",
  requiereAutenticacion,
  param("codigo")
    .trim()
    .isLength({ min: 3, max: 40 })
    .withMessage("El código de solicitud no es válido."),
  validarCampos,
  async (req, res, next) => {
    try {
      const solicitud = await Solicitud.findOne({ codigo: req.params.codigo });

      if (!solicitud) {
        return res.status(404).json({
          error: "Solicitud no encontrada",
          mensaje: "No existe una solicitud con ese código.",
        });
      }

      const esDueño = solicitud.estudiante.id.toString() === req.usuario.id;
      const esAdministrativo = req.usuario.rol === "administrativo";

      if (!esDueño && !esAdministrativo) {
        return res.status(403).json({
          error: "Acceso denegado",
          mensaje: "No tienes permisos para eliminar esta solicitud.",
        });
      }

      if (solicitud.estado !== "pendiente" && !esAdministrativo) {
        return res.status(409).json({
          error: "Solicitud en proceso",
          mensaje: "La solicitud ya fue revisada y no puede eliminarse.",
        });
      }

      await solicitud.deleteOne();

      return res.json({ mensaje: "Solicitud eliminada correctamente." });
    } catch (error) {
      return next(error);
    }
  }
);

export default router;
