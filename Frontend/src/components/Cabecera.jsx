import { Link, useNavigate, useLocation } from "react-router-dom";
import { FileText, LayoutGrid, ShieldCheck, LogOut, Plus } from "lucide-react";

import { useAuth } from "../context/useAuth";
import configuracion from "../config/configuracion";

/**
 * Cabecera de la aplicación: marca, navegación contextual y sesión.
 */
const Cabecera = () => {
  const { usuario, logout, esAdministrativo } = useAuth();
  const navigate = useNavigate();
  const ubicacion = useLocation();

  const rutas = esAdministrativo
    ? [
        { a: "/administracion", texto: "Administracion", icono: ShieldCheck },
        { a: "/solicitudes", texto: "Solicitudes", icono: FileText },
      ]
    : [
        { a: "/panel", texto: "Mi panel", icono: LayoutGrid },
        { a: "/solicitudes", texto: "Mis solicitudes", icono: FileText },
        { a: "/solicitudes/nueva", texto: "Nueva solicitud", icono: Plus },
      ];

  const activo = (ruta) =>
    ubicacion.pathname === ruta ||
    (ruta !== "/panel" && ruta !== "/administracion" && ubicacion.pathname.startsWith(ruta));

  const cerrarSesion = () => {
    logout();
    navigate("/acceso");
  };

  return (
    <header className="cabecera">
      <div className="contenedor cabecera-contenido">
        <Link to={esAdministrativo ? "/administracion" : "/panel"} className="marca">
          <span className="marca-icono" aria-hidden="true">
            <FileText size={20} />
          </span>
          <span className="marca-texto">
            <span className="marca-titulo">{configuracion.proyecto.nombre}</span>
            <span className="marca-sub">{configuracion.proyecto.curso}</span>
          </span>
        </Link>

        {usuario && (
          <>
            <nav className="navegacion" aria-label="Navegacion principal">
              {rutas.map(({ a, texto, icono: Icono }) => (
                <Link key={a} to={a} className={activo(a) ? "activo" : ""}>
                  <Icono size={15} aria-hidden="true" /> {texto}
                </Link>
              ))}
            </nav>

            <div className="usuario-menu">
              <span className="usuario-datos">
                <span className="usuario-nombre">{usuario.nombre}</span>
                <span className="usuario-rol">{usuario.rol}</span>
              </span>
              <button
                type="button"
                className="boton boton-secundario boton-pequeno"
                onClick={cerrarSesion}
                style={{ color: "#f2f4f7", borderColor: "rgba(255,255,255,0.3)" }}
              >
                <LogOut size={14} aria-hidden="true" /> Salir
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
};

export default Cabecera;
