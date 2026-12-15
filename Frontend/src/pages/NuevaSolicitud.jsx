
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSolicitudes } from "../context/SolicitudContext";

function NuevaSolicitud() {
  const navigate = useNavigate();
  const { agregarSolicitud } = useSolicitudes();

  const [datos, setDatos] = useState({
    tipo: "",
    asunto: "",
    descripcion: "",
  });

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const manejarCambio = (e) => {
    const { name, value } = e.target;

    setDatos((actuales) => ({
      ...actuales,
      [name]: value,
    }));

    setError("");
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setError("");

    const datosLimpios = {
      tipo: datos.tipo,
      asunto: datos.asunto.trim(),
      descripcion: datos.descripcion.trim(),
    };

    if (!datosLimpios.tipo) {
      setError("Selecciona un tipo de trámite.");
      return;
    }

    if (!datosLimpios.asunto) {
      setError("El asunto es obligatorio.");
      return;
    }

    if (datosLimpios.asunto.length > 120) {
      setError("El asunto no puede superar los 120 caracteres.");
      return;
    }

    if (datosLimpios.descripcion.length < 10) {
      setError("La descripción debe tener al menos 10 caracteres.");
      return;
    }

    try {
      setCargando(true);

      await agregarSolicitud(datosLimpios);

      window.alert("Solicitud registrada correctamente.");
      navigate("/solicitudes");
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
        "No se pudo registrar la solicitud. Inténtalo nuevamente."
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="formulario-solicitud-page">
      <section className="requests-section">

        <div className="section-header">
          <div>
            <h1>Nueva solicitud académica</h1>
            <p>
              Completa los siguientes datos para registrar tu trámite.
            </p>
          </div>

          <Link
            to="/solicitudes"
            className="btn-secondary"
          >
            ← Volver
          </Link>
        </div>

        <div className="formulario-solicitud">

          <div className="formulario-intro">
            <div className="formulario-icono">📄</div>
            <h2>Datos de la solicitud</h2>
            <p>
              Proporciona información clara para facilitar la atención de tu trámite.
            </p>
          </div>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={manejarEnvio}>

            <div className="filtro-item">
              <label htmlFor="tipo">
                Tipo de trámite <span className="campo-obligatorio">*</span>
              </label>

              <select
                id="tipo"
                name="tipo"
                value={datos.tipo}
                onChange={manejarCambio}
                required
                disabled={cargando}
                className="select-filtro"
              >
                <option value="">Selecciona un trámite</option>
                <option value="Constancia de estudios">
                  Constancia de estudios
                </option>
                <option value="Rectificación de nota">
                  Rectificación de nota
                </option>
                <option value="Retiro de curso">
                  Retiro de curso
                </option>
                <option value="Reserva de matrícula">
                  Reserva de matrícula
                </option>
                <option value="Convalidación">
                  Convalidación
                </option>
                <option value="Otro">Otro</option>
              </select>
            </div>

            <div className="filtro-item">
              <label htmlFor="asunto">
                Asunto <span className="campo-obligatorio">*</span>
              </label>

              <input
                id="asunto"
                name="asunto"
                type="text"
                maxLength={120}
                value={datos.asunto}
                onChange={manejarCambio}
                placeholder="Ejemplo: Solicitud de constancia de estudios"
                required
                disabled={cargando}
                className="input-filtro"
              />

              <span className="contador-caracteres">
                {datos.asunto.length}/120 caracteres
              </span>
            </div>

            <div className="filtro-item">
              <label htmlFor="descripcion">
                Descripción <span className="campo-obligatorio">*</span>
              </label>

              <textarea
                id="descripcion"
                name="descripcion"
                value={datos.descripcion}
                onChange={manejarCambio}
                placeholder="Explica detalladamente el motivo de tu solicitud..."
                minLength={10}
                required
                disabled={cargando}
                rows={7}
                className="input-filtro"
              />

              <span className="contador-caracteres">
                {datos.descripcion.length} caracteres. Mínimo 10.
              </span>
            </div>

            <div className="formulario-nota">
              <span>ℹ️</span>
              <p>
                Tu solicitud será registrada con estado Pendiente.
                Podrás consultar su seguimiento desde el catálogo de solicitudes.
              </p>
            </div>

            <div className="formulario-botones">
              <button
                type="submit"
                className="btn-primary"
                disabled={cargando}
              >
                {cargando ? "Registrando solicitud..." : "Registrar solicitud"}
              </button>

              <Link
                to="/solicitudes"
                className="btn-secondary"
              >
                Cancelar
              </Link>
            </div>

          </form>
        </div>
      </section>
    </main>
  );
}

export default NuevaSolicitud;
