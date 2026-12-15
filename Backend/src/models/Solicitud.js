import mongoose from "mongoose";

export const TIPOS_SOLICITUD = [
  "certificado",
  "matricula",
  "constancia",
  "recurso",
  "otro",
];

export const ESTADOS_SOLICITUD = [
  "pendiente",
  "en_proceso",
  "aprobada",
  "rechazada",
];

const esquemaSolicitud = new mongoose.Schema(
  {
    codigo: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    tipo: {
      type: String,
      required: [true, "El tipo de solicitud es obligatorio"],
      enum: {
        values: TIPOS_SOLICITUD,
        message: "El tipo de solicitud no es válido",
      },
    },
    asunto: {
      type: String,
      required: [true, "El asunto es obligatorio"],
      trim: true,
      minlength: [4, "El asunto debe tener al menos 4 caracteres"],
      maxlength: [140, "El asunto no puede superar 140 caracteres"],
    },
    descripcion: {
      type: String,
      required: [true, "La descripción es obligatoria"],
      trim: true,
      minlength: [10, "La descripción debe tener al menos 10 caracteres"],
      maxlength: [2000, "La descripción no puede superar 2000 caracteres"],
    },
    estado: {
      type: String,
      enum: {
        values: ESTADOS_SOLICITUD,
        message: "El estado no es válido",
      },
      default: "pendiente",
      index: true,
    },
    respuesta: {
      type: String,
      trim: true,
      maxlength: [1000, "La respuesta no puede superar 1000 caracteres"],
      default: "",
    },
    estudiante: {
      id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        required: true,
        index: true,
      },
      nombre: { type: String, required: true },
      email: { type: String, required: true },
    },
    historial: [
      {
        estado: String,
        respuesta: String,
        fecha: { type: Date, default: Date.now },
        por: { type: String, default: "sistema" },
      },
    ],
  },
  {
    timestamps: true,
    collection: "solicitudes",
  }
);

// Índice compuesto para el filtro habitual por estado y fecha.
esquemaSolicitud.index({ estado: 1, createdAt: -1 });

export const Solicitud = mongoose.model("Solicitud", esquemaSolicitud);
export default Solicitud;
