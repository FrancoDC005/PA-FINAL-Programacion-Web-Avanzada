import mongoose from "mongoose";
import config from "../config/config.js";
import logger from "../utils/logger.js";

let servidorMemoria = null;

/**
 * Conexión a la base de datos.
 *
 * En producción se usa MongoDB Atlas mediante MONGODB_URI.
 * Si la variable no está definida, se levanta un MongoDB efímero en
 * memoria (mongodb-memory-server) para que el proyecto pueda revisarse
 * y probarse en local sin depender de credenciales.
 */
export const conectarBaseDatos = async () => {
  let uri = config.mongodb.uri;
  let motor = "mongodb-atlas";

  if (!uri) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    servidorMemoria = await MongoMemoryServer.create();
    uri = servidorMemoria.getUri();
    motor = "mongodb-memoria";
    logger.warn(
      "MONGODB_URI no está definida: se usará una base de datos temporal en memoria. Los datos no se persisten.",
      { motor }
    );
  }

  mongoose.set("strictQuery", true);

  await mongoose.connect(uri, {
    dbName: config.mongodb.nombreBase,
    serverSelectionTimeoutMS: 10000,
  });

  logger.info("Base de datos conectada", {
    motor,
    base: config.mongodb.nombreBase,
  });

  return { motor, uri: uri.replace(/\/\/([^:]+):([^@]+)@/, "//***:***@") };
};

export const cerrarBaseDatos = async () => {
  await mongoose.connection.close();

  if (servidorMemoria) {
    await servidorMemoria.stop();
    servidorMemoria = null;
  }
};

export const estadoBaseDatos = () => ({
  conectado: mongoose.connection.readyState === 1,
  motor: mongoose.connection.name,
  base: mongoose.connection.name,
});
