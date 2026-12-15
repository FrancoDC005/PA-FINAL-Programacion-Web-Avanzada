import { useEffect, useState } from "react";

import { AuthContext } from "./authContextDef";

import {
  iniciarSesion,
  registrarUsuario,
  obtenerPerfil,
  cerrarSesion,
  obtenerTokenCsrf,
} from "../api/authService";
import logger from "../utils/logger";

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Recuperar la sesión al recargar la página.
  useEffect(() => {
    const verificarSesion = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        setCargando(false);
        return;
      }

      try {
        const perfil = await obtenerPerfil();
        setUsuario(perfil.usuario);
      } catch {
        cerrarSesion();
        setUsuario(null);
      } finally {
        setCargando(false);
      }
    };

    verificarSesion();

    const manejarExpiracion = () => {
      logger.aviso("La sesión expiró o fue invalidada");
      cerrarSesion();
      setUsuario(null);
    };

    window.addEventListener("sesion-expirada", manejarExpiracion);

    return () => {
      window.removeEventListener("sesion-expirada", manejarExpiracion);
    };
  }, []);

  // Iniciar sesión.
  const login = async (datos) => {
    const respuesta = await iniciarSesion(datos);

    setUsuario(respuesta.usuario);
    window.dispatchEvent(new Event("sesion-iniciada"));

    return respuesta;
  };

  // Registrar usuario.
  const registro = async (datos) => {
    const respuesta = await registrarUsuario(datos);

    if (respuesta.token) {
      setUsuario(respuesta.usuario);
      window.dispatchEvent(new Event("sesion-iniciada"));
    }

    return respuesta;
  };

  // Cerrar sesión.
  const logout = () => {
    cerrarSesion();
    setUsuario(null);
  };

  // Solicita un token CSRF anónimo, necesario antes de registrarse
  // o de iniciar sesión.
  const refrescarTokenCsrf = () => obtenerTokenCsrf();

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargando,
        login,
        registro,
        logout,
        refrescarTokenCsrf,
        autenticado: Boolean(usuario),
        esAdministrativo: usuario?.rol === "administrativo",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
