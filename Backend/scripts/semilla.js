import mongoose from "mongoose";

import { conectarBaseDatos, cerrarBaseDatos } from "../src/config/database.js";
import { sembrarDatosDemo } from "../src/config/datosDemo.js";

/**
 * Carga de datos de demostración.
 *
 * Uso:  npm run seed
 *
 * Borra los datos existentes y vuelve a cargar las cuentas de prueba
 * y las solicitudes de ejemplo. Las credenciales son de demostración
 * y no son secretos de producción.
 */
const ejecutar = async () => {
  await conectarBaseDatos();

  await mongoose.connection.collection("usuarios").deleteMany({});
  await mongoose.connection.collection("solicitudes").deleteMany({});

  await sembrarDatosDemo();

  console.log("Datos de demostración cargados:");
  console.log("  Estudiante    → estudiante@isil.edu.pe / Demo123");
  console.log("  Administrativo → admin@isil.edu.pe / Admin123");
  console.log("  5 solicitudes de ejemplo.");

  await mongoose.connection.close();
  await cerrarBaseDatos();
  process.exit(0);
};

ejecutar().catch(async (error) => {
  console.error("Error al cargar los datos:", error.message);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
