
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { obtenerSolicitud } from "../api/solicitudesService";

function DetalleSolicitud() {
  const { id } = useParams();

  const [solicitud, setSolicitud] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    const cargarDetalle = async () => {
      try {
        setCargando(true);
        setError("");

        const respuesta = await obtenerSolicitud(id);

        if (activo) {
          setSolicitud(respuesta.solicitud || respuesta);
        }
      } catch (err) {
        if (activo) {
          setError(
            err.response?.data?.mensaje ||
            "No se pudo cargar el detalle de la solicitud."
          );
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    cargarDetalle();

    return () => {
      activo = false;
    };
  }, [id]);

  const formatearFecha = (fecha) => {
    if (!fecha) return "Sin fecha";

    return new Date(fecha).toLocaleString("es-PE", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const obtenerClaseEstado = (estado) => {
    const clases = {
      Pendiente: "pendiente",
      "En revisión": "en-revision",
      Aprobada: "aprobada",
      Rechazada: "rechazada",
    };

    return clases[estado] || "";
  };

  if (cargando) {
    return (
      <main className="detalle-page">
        <section className="detalle-card">
          <div className="detalle-cargando">
            <span>⏳</span>
            <h2>Cargando solicitud...</h2>
            <p>Estamos recuperando la información del trámite.</p>
          </div>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="detalle-page">
        <section className="detalle-card">
          <div className="error-message">{error}</div>
          <Link to="/solicitudes" className="btn-secondary">
            ← Volver a solicitudes
          </Link>
        </section>
      </main>
    );
  }

  if (!solicitud) return null;

  return (
    <main className="detalle-page">
      <section className="detalle-card">

        {/* ENCABEZADO */}

        <div className="detalle-encabezado">
          <div>
            <span className="detalle-etiqueta">
              SEGUIMIENTO DE TRÁMITE
            </span>

            <h1>Detalle de solicitud</h1>

            <p>
              Consulta toda la información y el estado de tu trámite académico.
            </p>
          </div>

          <div className="detalle-codigo">
            <span>Código de solicitud</span>
            <strong>#{solicitud._id.slice(-6)}</strong>
          </div>
        </div>

        {/* ESTADO */}

        <div className="detalle-estado">
          <div>
            <span className="detalle-estado-label">
              Estado actual
            </span>

            <span
              className={`status ${obtenerClaseEstado(solicitud.estado)}`}
            >
              {solicitud.estado}
            </span>
          </div>

          <span className="detalle-estado-icono">📋</span>
        </div>

        {/* INFORMACIÓN */}

        <div className="detalle-seccion">
          <h2>Información del trámite</h2>

          <div className="detalle-grid">

            <div className="detalle-campo">
              <span>Estudiante</span>
              <strong>
                {solicitud.estudiante?.nombre || "Estudiante"}
              </strong>
            </div>

            <div className="detalle-campo">
              <span>Tipo de trámite</span>
              <strong>{solicitud.tipo}</strong>
            </div>

            <div className="detalle-campo">
              <span>Fecha de registro</span>
              <strong>{formatearFecha(solicitud.createdAt)}</strong>
            </div>

            <div className="detalle-campo">
              <span>Última actualización</span>
              <strong>{formatearFecha(solicitud.updatedAt)}</strong>
            </div>

          </div>
        </div>

        {/* DESCRIPCIÓN */}

        <div className="detalle-seccion">
          <h2>Descripción de la solicitud</h2>

          <div className="detalle-texto">
            <span>Asunto</span>
            <strong>{solicitud.asunto}</strong>

            <span>Descripción</span>
            <p>{solicitud.descripcion}</p>
          </div>
        </div>

        {/* RESPUESTA ADMINISTRATIVA */}

        <div className="detalle-seccion">
          <h2>Respuesta administrativa</h2>

          <div className="detalle-respuesta">
            {solicitud.respuesta?.trim() ? (
              <p>{solicitud.respuesta}</p>
            ) : (
              <p className="respuesta-pendiente">
                ℹ️ Todavía no hay una respuesta administrativa.
                Tu solicitud está pendiente de atención.
              </p>
            )}
          </div>
        </div>

        {/* BOTÓN DE REGRESO */}

        <div className="detalle-footer">
          <Link to="/solicitudes" className="btn-secondary">
            ← Volver al catálogo
          </Link>
        </div>

      </section>
    </main>
  );
}

export default DetalleSolicitud;
