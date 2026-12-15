
import api from "./axios";

// Registrar un estudiante
export const registrarUsuario = async (datos) => {
  const { data } = await api.post("/auth/registro", datos);
  return data;
};

// Iniciar sesión
export const iniciarSesion = async (datos) => {
  const { data } = await api.post("/auth/login", datos);

  if (data.token) {
    sessionStorage.setItem("token", data.token);
  }

  return data;
};

// Obtener perfil del usuario autenticado
export const obtenerPerfil = async () => {
  const { data } = await api.get("/auth/perfil");
  return data;
};

// Cerrar sesión
export const cerrarSesion = () => {
  sessionStorage.removeItem("token");
};
