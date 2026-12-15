
import axios from "axios";
import configuracion from "../config/configuracion";

const api = axios.create({
  baseURL: configuracion.api.urlBase,
  timeout: configuracion.api.timeout,
  headers: {
    "Content-Type": "application/json"
  }
});

// Adjuntar el token JWT automáticamente
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Gestionar errores de autenticación y conexión
api.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new Event("sesion-expirada"));
    }

    return Promise.reject(error);
  }
);

export default api;
