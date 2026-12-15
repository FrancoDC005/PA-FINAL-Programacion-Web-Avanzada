
import { createContext, useContext, useEffect, useState } from "react";

import {
  iniciarSesion,
  registrarUsuario,
  obtenerPerfil,
  cerrarSesion,
} from "../api/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  // Recuperar sesión al recargar la página
  useEffect(() => {
    const verificarSesion = async () => {
      const token = sessionStorage.getItem("token");

      if (!token) {
        setCargando(false);
        return;
      }

      try {
        const perfil = await obtenerPerfil();
        setUsuario(perfil);
      } catch {
        cerrarSesion();
        setUsuario(null);
      } finally {
        setCargando(false);
      }
    };

    verificarSesion();

    const manejarExpiracion = () => {
      cerrarSesion();
      setUsuario(null);
      window.dispatchEvent(new Event("sesion-expirada"));
    };

    window.addEventListener("sesion-expirada", manejarExpiracion);

    return () => {
      window.removeEventListener("sesion-expirada", manejarExpiracion);
    };
  }, []);

  // Iniciar sesión
  const login = async (datos) => {
    const respuesta = await iniciarSesion(datos);

    setUsuario(respuesta.usuario);

    window.dispatchEvent(new Event("sesion-iniciada"));

    return respuesta;
  };

  // Registrar usuario
  const registro = async (datos) => {
    const respuesta = await registrarUsuario(datos);

    if (respuesta.token) {
      sessionStorage.setItem("token", respuesta.token);
      setUsuario(respuesta.usuario);

      window.dispatchEvent(new Event("sesion-iniciada"));
    }

    return respuesta;
  };

  // Cerrar sesión
  const logout = () => {
    cerrarSesion();
    setUsuario(null);

    window.dispatchEvent(new Event("sesion-expirada"));
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        cargando,
        login,
        registro,
        logout,
        autenticado: Boolean(usuario),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider");
  }

  return contexto;
};
