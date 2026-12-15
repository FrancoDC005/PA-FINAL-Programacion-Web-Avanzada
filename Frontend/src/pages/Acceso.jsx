import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ShieldCheck, KeyRound } from "lucide-react";

import { useAuth } from "../context/useAuth";
import logger from "../utils/logger";

/**
 * Pantalla de acceso.
 *
 * Antes de enviar el formulario se solicita un token CSRF anónimo al
 * backend, porque la validación de CSRF se aplica también al inicio
 * de sesión y al registro.
 */
function Acceso() {
  const navigate = useNavigate();
  const ubicacion = useLocation();
  const { login, registro, refrescarTokenCsrf } = useAuth();

  const modo = ubicacion.pathname.includes("registro") ? "registro" : "acceso";

  const [formulario, setFormulario] = useState({
    nombre: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  // Token CSRF anónimo, necesario para enviar el formulario.
  useEffect(() => {
    refrescarTokenCsrf().catch((err) => {
      logger.error("No se pudo obtener el token CSRF", { mensaje: err.message });
      setError(
        "No se pudo conectar con el servidor. Verifica que el backend este en ejecucion."
      );
    });
  }, [refrescarTokenCsrf]);

  const handleChange = (e) => {
    setFormulario({ ...formulario, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    try {
      if (modo === "registro") {
        await registro(formulario);
        navigate("/panel");
        return;
      }

      const respuesta = await login({
        email: formulario.email,
        password: formulario.password,
      });

      navigate(respuesta.usuario.rol === "administrativo" ? "/administracion" : "/panel");
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
          "No se pudo completar la operacion. Inténtalo de nuevo."
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="acceso">
      <aside className="acceso-arte">
        <img src="/img/fondo-codigo.jpg" alt="" aria-hidden="true" />
        <div className="acceso-arte-velo" />
        <div className="acceso-arte-texto">
          <span className="acceso-kicker">ISIL · Programacion Web II · 30690</span>
          <h1 className="acceso-titulo">
            El expediente de cada trámite académico, en un solo lugar.
          </h1>
          <p className="acceso-descripcion">
            Registra una solicitud, sigue su estado y recibe la respuesta de la
            oficina de registros sin filas ni colas.
          </p>
        </div>
      </aside>

      <main className="acceso-panel">
        <div className="acceso-tarjeta">
          <h1>{modo === "registro" ? "Crear cuenta" : "Iniciar sesion"}</h1>
          <p className="acceso-sub">
            {modo === "registro"
              ? "Registrate como estudiante para presentar solicitudes."
              : "Ingresa con tu cuenta institucional para continuar."}
          </p>

          {error && (
            <div className="alerta alerta-error" role="alert">
              <KeyRound size={17} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {modo === "registro" && (
              <div className="campo">
                <label htmlFor="nombre">Nombre completo</label>
                <input
                  id="nombre"
                  name="nombre"
                  type="text"
                  value={formulario.nombre}
                  onChange={handleChange}
                  placeholder="Nombre y apellidos"
                  minLength={3}
                  maxLength={80}
                  required
                />
              </div>
            )}

            <div className="campo">
              <label htmlFor="email">Correo electrónico</label>
              <input
                id="email"
                name="email"
                type="email"
                value={formulario.email}
                onChange={handleChange}
                placeholder="correo@isil.edu.pe"
                required
              />
            </div>

            <div className="campo">
              <label htmlFor="password">Contraseña</label>
              <input
                id="password"
                name="password"
                type="password"
                value={formulario.password}
                onChange={handleChange}
                placeholder="Minimo 6 caracteres"
                minLength={6}
                maxLength={72}
                required
              />
              {modo === "registro" && (
                <span className="campo-ayuda">
                  Usa al menos 6 caracteres. No la compartas con otras personas.
                </span>
              )}
            </div>

            <button
              type="submit"
              className="boton boton-primario"
              disabled={cargando}
              style={{ width: "100%" }}
            >
              {cargando
                ? "Verificando..."
                : modo === "registro"
                  ? "Crear cuenta"
                  : "Entrar"}
            </button>
          </form>

          <p className="acceso-alternativa">
            {modo === "registro" ? (
              <>
                Ya tienes cuenta? <Link to="/acceso">Inicia sesión</Link>
              </>
            ) : (
              <>
                Todavia no tienes cuenta? <Link to="/registro">Registrate</Link>
              </>
            )}
          </p>

          {modo === "acceso" && (
            <div className="credenciales-demo">
              <strong>
                <ShieldCheck size={14} aria-hidden="true" /> Cuentas de demostracion
              </strong>
              <ul>
                <li>
                  Estudiante: <code>estudiante@isil.edu.pe</code> /{" "}
                  <code>Demo123</code>
                </li>
                <li>
                  Administrativo: <code>admin@isil.edu.pe</code> /{" "}
                  <code>Admin123</code>
                </li>
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Acceso;
