import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";

/**
 * Ruta protegida.
 *
 * Sin sesión, el usuario es enviado a la pantalla de acceso. Si se
 * exigen roles concretos y el usuario no los tiene, vuelve al panel
 * que le corresponde.
 */
const ProtectedRoute = ({ roles }) => {
  const { usuario, cargando } = useAuth();
  const ubicacion = useLocation();

  if (cargando) {
    return (
      <div className="cargador" role="status" aria-live="polite">
        <span className="cargador-punto" />
        <span className="cargador-punto" />
        <span className="cargador-punto" />
        <span>Verificando la sesión...</span>
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/acceso" state={{ desde: ubicacion.pathname }} replace />;
  }

  if (roles && !roles.includes(usuario.rol)) {
    return <Navigate to="/panel" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
