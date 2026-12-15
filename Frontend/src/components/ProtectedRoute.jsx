
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ roles }) => {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return <p className="loading">Verificando sesión...</p>;
  }

  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(usuario.rol)) {
    const destino =
      usuario.rol === "administrativo" ? "/admin" : "/";

    return <Navigate to={destino} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
