import api, { establecerTokenCsrf } from "./axios";

/**
 * Registra un estudiante.
 * @returns {Promise<object>} Respuesta con token, csrfToken y usuario.
 */
export const registrarUsuario = async (datos) => {
  const { data } = await api.post("/auth/registro", datos);

  if (data.token) {
    sessionStorage.setItem("token", data.token);
    establecerTokenCsrf(data.csrfToken);
  }

  return data;
};

/**
 * Inicia sesión.
 */
export const iniciarSesion = async (datos) => {
  const { data } = await api.post("/auth/login", datos);

  if (data.token) {
    sessionStorage.setItem("token", data.token);
    establecerTokenCsrf(data.csrfToken);
  }

  return data;
};

/**
 * Obtiene el perfil del usuario autenticado.
 */
export const obtenerPerfil = async () => {
  const { data } = await api.get("/auth/perfil");
  return data;
};

/**
 * Solicita un token CSRF anónimo (para registro e inicio de sesión).
 */
export const obtenerTokenCsrf = async () => {
  const { data } = await api.get("/csrf");
  establecerTokenCsrf(data.csrfToken);
  return data.csrfToken;
};

/**
 * Cierra sesión.
 */
export const cerrarSesion = async () => {
  try {
    await api.post("/auth/logout");
  } catch {
    // Si el backend no responde, la sesión local se cierra igual.
  }

  sessionStorage.removeItem("token");
  establecerTokenCsrf(null);
};
