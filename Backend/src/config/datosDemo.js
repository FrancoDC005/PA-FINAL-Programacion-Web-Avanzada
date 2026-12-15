import mongoose from "mongoose";

import Usuario from "../models/Usuario.js";
import Solicitud from "../models/Solicitud.js";

/**
 * Datos de demostración.
 *
 * Se insertan al arrancar el servidor cuando la base de datos está
 * vacía y SEMBRAR_DATOS no está en "false". Así el proyecto puede
 * revisarse de inmediato con contenido realista.
 *
 * Credenciales de demostración (no son secretos de producción):
 *   estudiante@isil.edu.pe  / Demo123   → rol estudiante
 *   admin@isil.edu.pe       / Admin123  → rol administrativo
 */
const USUARIOS = [
  {
    nombre: "Estudiante Demo",
    email: "estudiante@isil.edu.pe",
    password: "Demo123",
    rol: "estudiante",
  },
  {
    nombre: "Administrativo Demo",
    email: "admin@isil.edu.pe",
    password: "Admin123",
    rol: "administrativo",
  },
];

const SOLICITUDES = [
  {
    tipo: "certificado",
    asunto: "Certificado de matrícula 2026-1",
    descripcion:
      "Solicito el certificado de matrícula correspondiente al ciclo 2026-1 para trámites académicos.",
    estado: "aprobada",
    respuesta: "El certificado fue emitido y se encuentra disponible para su descarga.",
  },
  {
    tipo: "constancia",
    asunto: "Constancia de notas del ciclo 2025-2",
    descripcion:
      "Requiero una constancia con el historial de notas del ciclo anterior para un proceso de transferencia.",
    estado: "en_proceso",
    respuesta: "Su solicitud esta en revisión por la oficina de registros.",
  },
  {
    tipo: "recurso",
    asunto: "Recurso contra nota de examen parcial",
    descripcion:
      "Presento el recurso correspondiente a la nota obtenida en el examen parcial de la asignatura.",
    estado: "pendiente",
    respuesta: "",
  },
  {
    tipo: "matricula",
    asunto: "Ampliacion de matrícula a cuatro creditos",
    descripcion:
      "Solicito la ampliacion de matrícula para incorporar cuatro creditos adicionales en el ciclo actual.",
    estado: "pendiente",
    respuesta: "",
  },
  {
    tipo: "otro",
    asunto: "Copia autenticada de expediente académico",
    descripcion:
      "Solicito una copia autenticada de mi expediente académico completo para un trámite institucional.",
    estado: "rechazada",
    respuesta:
      "El trámite requiere adjuntar la constancia de identidad y el formato de solicitud.",
  },
];

/**
 * Carga los datos de demostración si la base de datos está vacía.
 * @returns {boolean} true si se sembró la base de datos.
 */
export const sembrarDatosDemo = async () => {
  const totalUsuarios = await Usuario.countDocuments();

  if (totalUsuarios > 0) return false;

  const creados = [];

  for (const datos of USUARIOS) {
    creados.push(await Usuario.create(datos));
  }

  const estudiante = creados.find((u) => u.rol === "estudiante");

  let contador = 1;

  for (const datos of SOLICITUDES) {
    const codigo = `SOL-${new Date().getFullYear()}-${String(contador).padStart(3, "0")}`;
    contador += 1;

    await Solicitud.create({
      ...datos,
      codigo,
      estudiante: {
        id: estudiante._id,
        nombre: estudiante.nombre,
        email: estudiante.email,
      },
      historial: [
        {
          estado: "pendiente",
          respuesta: "Solicitud registrada por el sistema.",
          por: estudiante.email,
        },
        ...(datos.estado !== "pendiente"
          ? [
              {
                estado: datos.estado,
                respuesta: datos.respuesta,
                por: "admin@isil.edu.pe",
              },
            ]
          : []),
      ],
    });
  }

  return true;
};

export default sembrarDatosDemo;
