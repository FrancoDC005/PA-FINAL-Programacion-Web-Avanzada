import axios from "axios";
import configuracion from "../config/configuracion";
import logger from "../utils/logger";

const api = axios.create({
  baseURL: configuracion.api.urlBase,
  timeout: configuracion.api.timeout,
  headers: {
    "Content-Type": "application/json",
  },
  // Necesario para enviar la cookie de sesión cuando el frontend
  // y el backend se despliegan en dominios distintos (Vercel → Render).
  withCredentials: true,
});

/**
 * Token CSRF de la sesión.
 *
 * El backend lo entrega dentro del JWT al iniciar sesión y lo
 * replica en la cabecera `X-CSRF-Token` de las peticiones que
 * modifican datos. Se mantiene en memoria: no se guarda en
 * sessionStorage ni en localStorage para reducir la superficie de
 * ataque en el navegador.
 */
let tokenCsrf = null;

export const establecerTokenCsrf = (token) => {
  tokenCsrf = token || null;
};

export const obtenerTokenCsrf = () => tokenCsrf;

// Adjuntar el token JWT y el token CSRF automáticamente.
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const metodoSeguro = ["get", "head", "options"].includes(
      (config.method || "get").toLowerCase()
    );

    if (!metodoSeguro && tokenCsrf) {
      config.headers["X-CSRF-Token"] = tokenCsrf;
    }

    return config;
  },
  (error) => {
    logger.error("No se pudo enviar la petición", { mensaje: error.message });
    return Promise.reject(error);
  }
);

// Gestionar errores de autenticación y conexión.
api.interceptors.response.use(
  (respuesta) => {
    // El backend renueva el token CSRF en cada respuesta JSON.
    const nuevoToken = respuesta.data?.csrfToken;

    if (nuevoToken && nuevoToken !== tokenCsrf) {
      tokenCsrf = nuevoToken;
    }

    return respuesta;
  },
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new Event("sesion-expirada"));
    }

    if (error.response?.status === 403 && /csrf/i.test(error.response.data?.error || "")) {
      logger.aviso("El token CSRF fue rechazado: se solicita uno nuevo");
    }

    return Promise.reject(error);
  }
);

export default api;
