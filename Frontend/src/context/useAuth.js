import { useContext } from "react";

import { AuthContext } from "./authContextDef";

/**
 * Hook de acceso al contexto de sesión.
 *
 * Vive en un archivo aparte del proveedor para que el componente y el
 * hook no se mezclen en el mismo módulo: así la recarga en caliente de
 * Vite funciona correctamente y ESLint no lo señala.
 */
export const useAuth = () => {
  const contexto = useContext(AuthContext);

  if (!contexto) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider");
  }

  return contexto;
};

export default useAuth;
