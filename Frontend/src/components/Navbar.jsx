
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const esAdmin = usuario?.rol === "administrativo";

  const estilos = {
    contenedor: {
      background: "#172554",
      color: "white",
      padding: "0 5%",
      minHeight: "72px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "15px",
      boxShadow: "0 3px 12px rgba(15,23,42,0.15)"
    },
    logo: {
      color: "white",
      fontSize: "20px",
      fontWeight: "800",
      textDecoration: "none"
    },
    enlaces: {
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "18px"
    },
    enlace: {
      color: "#dbeafe",
      textDecoration: "none",
      fontSize: "14px",
      fontWeight: "600"
    },
    boton: {
      padding: "9px 14px",
      borderRadius: "8px",
      border: "1px solid rgba(255,255,255,0.6)",
      background: "transparent",
      color: "white",
      fontWeight: "700",
      cursor: "pointer"
    },
    usuario: {
      color: "#bfdbfe",
      fontSize: "12px"
    }
  };

  const cerrarSesion = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header style={estilos.contenedor}>
      <Link
        to={esAdmin ? "/admin" : "/"}
        style={estilos.logo}
      >
        🎓 Gestión Académica
      </Link>

      <nav style={estilos.enlaces}>
        <NavLink
          to={esAdmin ? "/admin" : "/"}
          style={({ isActive }) => ({
            ...estilos.enlace,
            color: isActive ? "white" : "#dbeafe"
          })}
        >
          Inicio
        </NavLink>

        <NavLink
          to="/solicitudes"
          style={({ isActive }) => ({
            ...estilos.enlace,
            color: isActive ? "white" : "#dbeafe"
          })}
        >
          Solicitudes
        </NavLink>

        {!esAdmin && (
          <Link
            to="/solicitudes/nueva"
            style={estilos.enlace}
          >
            + Nueva solicitud
          </Link>
        )}

        <span style={estilos.usuario}>
          {usuario?.nombre || "Usuario"} · {usuario?.rol || ""}
        </span>

        <button
          type="button"
          onClick={cerrarSesion}
          style={estilos.boton}
        >
          Cerrar sesión
        </button>
      </nav>
    </header>
  );
}

export default Navbar;
