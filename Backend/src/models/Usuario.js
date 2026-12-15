import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const esquemaUsuario = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      minlength: [3, "El nombre debe tener al menos 3 caracteres"],
      maxlength: [80, "El nombre no puede superar 80 caracteres"],
    },
    email: {
      type: String,
      required: [true, "El correo es obligatorio"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "El correo no tiene un formato válido"],
    },
    password: {
      type: String,
      required: [true, "La contraseña es obligatoria"],
      minlength: [6, "La contraseña debe tener al menos 6 caracteres"],
      select: false,
    },
    rol: {
      type: String,
      enum: ["estudiante", "administrativo"],
      default: "estudiante",
    },
    activo: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "usuarios",
  }
);

// Hash de la contraseña antes de guardar (no se guarda en texto plano).
esquemaUsuario.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(Number(process.env.BCRYPT_SALT_ROUNDS || 10));
  this.password = await bcrypt.hash(this.password, salt);
});

// Comparación de contraseña en tiempo constante.
esquemaUsuario.methods.compararPassword = function (passwordPlano) {
  return bcrypt.compare(passwordPlano, this.password);
};

// Vista pública: nunca expone el hash.
esquemaUsuario.methods.aObjetoPublico = function () {
  return {
    id: this._id.toString(),
    nombre: this.nombre,
    email: this.email,
    rol: this.rol,
    activo: this.activo,
    creadoEn: this.createdAt,
  };
};

export const Usuario = mongoose.model("Usuario", esquemaUsuario);
export default Usuario;
