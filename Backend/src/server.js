import http from "node:http";
import https from "node:https";
import fs from "node:fs";

import app from "./app.js";
import config from "./config/config.js";
import logger from "./utils/logger.js";
import { conectarBaseDatos, cerrarBaseDatos } from "./config/database.js";
import { sembrarDatosDemo } from "./config/datosDemo.js";

/**
 * Creación del servidor. Si se configuran rutas de certificado SSL,
 * se levanta el servidor HTTPS nativo; en caso contrario, HTTP
 * (Render y Vercel terminan TLS en su borde y cifran hacia el origen).
 */
const crearServidor = () => {
  const usarSsl = Boolean(config.ssl.clave && config.ssl.certificado);

  if (!usarSsl) return http.createServer(app);

  const opcionesSsl = {
    key: fs.readFileSync(config.ssl.clave),
    cert: fs.readFileSync(config.ssl.certificado),
  };

  return https.createServer(opcionesSsl, app);
};

const iniciar = async () => {
  await conectarBaseDatos();

  if (process.env.SEMBRAR_DATOS !== "false") {
    const sembrado = await sembrarDatosDemo();

    if (sembrado) {
      logger.info("Datos de demostración cargados", {
        estudiante: "estudiante@isil.edu.pe / Demo123",
        administrativo: "admin@isil.edu.pe / Admin123",
      });
    }
  }

  const servidor = crearServidor();

  servidor.listen(config.puerto, () => {
    logger.info("Backend iniciado", {
      puerto: config.puerto,
      entorno: config.entorno,
      url: `http://localhost:${config.puerto}`,
    });
  });

  const apagar = async (senal) => {
    logger.info("Apagando el backend", { senal });
    servidor.close(async () => {
      await cerrarBaseDatos();
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => apagar("SIGTERM"));
  process.on("SIGINT", () => apagar("SIGINT"));
};

iniciar().catch((error) => {
  logger.error("No se pudo iniciar el backend", { mensaje: error.message });
  process.exit(1);
});
