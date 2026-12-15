import "dotenv/config";

const aNumero = (valor, porDefecto) => {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : porDefecto;
};

const entorno = process.env.NODE_ENV || "development";
const esProduccion = entorno === "production";

const lista = (valor) =>
  (valor || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

export const config = {
  entorno,
  esProduccion,
  puerto: aNumero(process.env.PORT, 4000),

  mongodb: {
    uri: process.env.MONGODB_URI || "",
    nombreBase: process.env.MONGODB_DB_NAME || "solicitudes_academicas",
  },

  jwt: {
    secreto:
      process.env.JWT_SECRET ||
      (esProduccion
        ? null
        : "secreto-de-desarrollo-cambiar-en-produccion"),
    expiraEn: process.env.JWT_EXPIRES_IN || "2h",
    rondasSal: aNumero(process.env.BCRYPT_SALT_ROUNDS, 10),
  },

  http: {
    origenesPermitidos: lista(
      process.env.CORS_ORIGINS || process.env.FRONTEND_URL || "http://localhost:5173"
    ),
    /**
     * En desarrollo el frontend puede abrirse en `localhost` o en
     * `127.0.0.1`; ambos son el mismo servidor pero de origen distinto
     * para el navegador, por lo que se admiten los dos.
     */
    origenesLocales: [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:4173",
      "http://127.0.0.1:4173",
    ],
    cookieSegura:
      process.env.COOKIE_SECURE === "true" || (esProduccion && process.env.COOKIE_SECURE !== "false"),
    cookieMismoSitio: process.env.COOKIE_SAME_SITE || "lax",
  },

  ssl: {
    clave: process.env.SSL_KEY_PATH || "",
    certificado: process.env.SSL_CERT_PATH || "",
    forzarHttps: process.env.FORCE_HTTPS === "true",
  },

  registro: {
    nivel: process.env.LOG_LEVEL || (esProduccion ? "info" : "debug"),
  },

  limites: {
    ventanaMin: aNumero(process.env.RATE_LIMIT_WINDOW_MIN, 15),
    maximo: aNumero(process.env.RATE_LIMIT_MAX, 300),
    authMaximo: aNumero(process.env.AUTH_RATE_LIMIT_MAX, 20),
  },
};

if (esProduccion && !config.jwt.secreto) {
  throw new Error(
    "Falta la variable de entorno JWT_SECRET. No se puede iniciar el backend en producción sin ella."
  );
}

export default config;
