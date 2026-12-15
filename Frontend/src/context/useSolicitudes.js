import { useContext } from "react";

import { SolicitudContext } from "./solicitudContextDef";

/**
 * Hook de acceso al contexto de solicitudes.
 *
 * Vive en un archivo aparte del proveedor para que el componente y el
 * hook no se mezclen en el mismo módulo: así la recarga en caliente de
 * Vite funciona correctamente y ESLint no lo señala.
 */
export const useSolicitudes = () => {
  const context = useContext(SolicitudContext);

  if (!context) {
    throw new Error(
      "useSolicitudes debe utilizarse dentro de SolicitudProvider"
    );
  }

  return context;
};

export default useSolicitudes;
