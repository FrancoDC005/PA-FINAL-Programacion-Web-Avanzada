import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";

import config from "./config/config.js";
import logger from "./utils/logger.js";
import { estadoBaseDatos } from "./config/database.js";
import { registrarPeticion, manejadorErrores, noEncontrado } from "./middleware/errores.js";
import { emitirTokenCsrf, verificarTokenCsrf } from "./middleware/csrf.js";
import rutasAuth from "./routes/auth.js";
import rutasSolicitudes from "./routes/solicitudes.js";

const app = express();

// En Render/Vercel el proxy termina TLS; confiamos en las cabeceras
// `x-forwarded-proto` para saber si la petición original era HTTPS.
app.set("trust proxy", 1);

app.disable("x-powered-by");

/**
 * ── Helmet.js ────────────────────────────────────────────────
 * Activa en una sola línea todas las cabeceras de seguridad:
 *  - Content-Security-Policy: controla qué recursos puede cargar el navegador.
 *  - X-Frame-Options: previene clickjacking.
 *  - X-Content-Type-Options: evita que el navegador adivine el tipo MIME.
 *  - Strict-Transport-Security: fuerza el uso de HTTPS.
 *  - Referrer-Policy, X-DNS-Prefetch-Control, y oculta el X-Powered-By.
 */
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        fontSrc: ["'self'", "https:", "data:"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", "data:", "https:"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        upgradeInsecureRequests: config.esProduccion ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: config.esProduccion
      ? { maxAge: 15552000, includeSubDomains: true, preload: true }
      : false,
  })
);

/**
 * Redirección de HTTP a HTTPS cuando el servidor gestiona el TLS.
 */
if (config.ssl.forzarHttps) {
  app.use((req, res, next) => {
    if (req.secure || req.get("x-forwarded-proto") === "https") return next();

    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  });
}

app.use(compression());
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());

/**
 * CORS: solo los orígenes del frontend configurados en FRONTEND_URL.
 * `credentials: true` permite enviar la cookie httpOnly de sesión,
 * imprescindible para la protección CSRF entre dominios distintos
 * (Vercel → Render).
 */
app.use(
  cors({
    origin: (origen, callback) => {
      if (!origen) return callback(null, true);

      const permitido =
        config.http.origenesPermitidos.includes(origen) ||
        (!config.esProduccion && config.http.origenesLocales.includes(origen));

      if (permitido) {
        return callback(null, true);
      }

      logger.warn("Origen bloqueado por CORS", { origen });

      // Se rechaza sin cabecera `Access-Control-Allow-Origin`: el
      // navegador bloquea la respuesta en el cliente. Se responde 403
      // en lugar de un error interno, para que quede claro que se
      // trata de un control de acceso y no de una falla del servicio.
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-CSRF-Token"],
  })
);

/**
 * Límite global de peticiones por IP.
 */
app.use(
  rateLimit({
    windowMs: config.limites.ventanaMin * 60 * 1000,
    max: config.limites.maximo,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error: "Demasiadas peticiones",
      mensaje: "Se ha superado el límite de peticiones. Espera unos minutos.",
    },
  })
);

app.use(registrarPeticion);

/**
 * Token CSRF: se emite en cada respuesta y se exige en las peticiones
 * que modifican datos.
 */
app.use(emitirTokenCsrf);
app.use(verificarTokenCsrf);

/**
 * Rutas de la API.
 */
app.get("/api/health", (req, res) => {
  res.json({
    mensaje: "API funcionando",
    estado: "ok",
    entorno: config.entorno,
    baseDatos: estadoBaseDatos(),
    hora: new Date().toISOString(),
  });
});

/** Token CSRF explícito para el frontend (se renueva al iniciar sesión). */
app.get("/api/csrf", (req, res) => {
  res.json({ csrfToken: res.locals.csrfToken });
});

app.use("/api/auth", rutasAuth);
app.use("/api/solicitudes", rutasSolicitudes);

app.get("/", (req, res) => {
  res.json({
    mensaje: "API de la Plataforma de Gestión de Solicitudes Académicas",
    version: "1.0.0",
    endpoints: ["/api/health", "/api/auth", "/api/solicitudes"],
  });
});

app.use(noEncontrado);
app.use(manejadorErrores);

export default app;
