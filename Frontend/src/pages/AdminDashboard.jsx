
import { useState } from "react";
import { useSolicitudes } from "../context/SolicitudContext";
import { Link } from "react-router-dom";

function AdminDashboard() {
  const {
    solicitudes,
    cargando,
    error,
    actualizarEstado,
    cargarSolicitudes,
  } = useSolicitudes();

  const [respuestas, setRespuestas] = useState({});
  const [procesando, setProcesando] = useState(null);

  const pendientes = solicitudes.filter(
    (s) => s.estado === "Pendiente"
  ).length;

  const enRevision = solicitudes.filter(
    (s) => s.estado === "En revisión"
  ).length;

  const aprobadas = solicitudes.filter(
    (s) => s.estado === "Aprobada"
  ).length;

  const rechazadas = solicitudes.filter(
    (s) => s.estado === "Rechazada"
  ).length;

  const cambiarEstado = async (id, estado) => {
    const respuesta = respuestas[id] || "";

    if (
      (estado === "Aprobada" || estado === "Rechazada") &&
      !respuesta.trim()
    ) {
      alert("Escribe una respuesta antes de finalizar la solicitud.");
      return;
    }

    try {
      setProcesando(id);

      await actualizarEstado(id, estado, respuesta);

      setRespuestas((actuales) => ({
        ...actuales,
        [id]: "",
      }));

      alert("Solicitud actualizada correctamente.");
    } catch (err) {
      alert(
        err.response?.data?.mensaje ||
          "No se pudo actualizar la solicitud."
      );
    } finally {
      setProcesando(null);
    }
  };

  return (
    <main className="dashboard">
      <section className="welcome-card">
        <div>
          <h1>Panel administrativo</h1>
          <p>
            Gestiona, revisa y responde las solicitudes académicas.
          </p>
        </div>
        <span className="welcome-icon">🛡️</span>
      </section>

      <section className="statistics">
        {[
          ["Total", solicitudes.length, "📋"],
          ["Pendientes", pendientes, "⏳"],
          ["En revisión", enRevision, "🔎"],
          ["Aprobadas", aprobadas, "✅"],
          ["Rechazadas", rechazadas, "❌"],
        ].map(([titulo, cantidad, icono]) => (
          <article className="stat-card" key={titulo}>
            <div className="stat-header">
              <span className="stat-icon-wrapper">{icono}</span>
            </div>
            <p className="stat-title">{titulo}</p>
            <h2 className="stat-number">{cantidad}</h2>
          </article>
        ))}
      </section>

      <section className="requests-section">
        <div className="section-header">
          <div>
            <h2>Solicitudes recibidas</h2>
            <span>Administración de trámites académicos</span>
          </div>

          <button
            className="btn-restablecer"
            onClick={cargarSolicitudes}
            disabled={cargando}
          >
            🔄 Actualizar
          </button>
        </div>

        {error && <p className="error-message">{error}</p>}

        {cargando ? (
          <p>Cargando solicitudes...</p>
        ) : solicitudes.length === 0 ? (
          <div className="empty-state">
            No hay solicitudes registradas.
          </div>
        ) : (
          <div className="admin-solicitudes">
            {solicitudes.map((s) => (
              <article className="admin-solicitud-card" key={s._id}>
                <div className="admin-solicitud-header">
                  <div>
                    <h3>{s.asunto}</h3>
                    <span>
                      {s.estudiante?.nombre || "Estudiante"} · {s.tipo}
                    </span>
                  </div>

                  <span
                    className={`status ${s.estado
                      ?.toLowerCase()
                      .replace(" ", "-")}`}
                  >
                    {s.estado}
                  </span>
                </div>

                <p className="admin-descripcion">
                  {s.descripcion}
                </p>

                <p className="admin-respuesta-actual">
                  <strong>Respuesta actual:</strong>{" "}
                  {s.respuesta || "Sin respuesta"}
                </p>

                <Link
                  className="admin-detalle-link"
                  to={`/solicitudes/${s._id}`}
                >
                  Ver detalle
                </Link>

                {s.estado !== "Aprobada" &&
                  s.estado !== "Rechazada" && (
                    <div className="admin-acciones">
                      <label htmlFor={`respuesta-${s._id}`}>
                        Respuesta administrativa
                      </label>

                      <textarea
                        id={`respuesta-${s._id}`}
                        rows={3}
                        value={respuestas[s._id] || ""}
                        onChange={(e) =>
                          setRespuestas((actuales) => ({
                            ...actuales,
                            [s._id]: e.target.value,
                          }))
                        }
                        placeholder="Escribe una respuesta para el estudiante..."
                      />

                      <div className="admin-botones">
                        <button
                          className="btn-revision"
                          onClick={() =>
                            cambiarEstado(s._id, "En revisión")
                          }
                          disabled={procesando === s._id}
                        >
                          {procesando === s._id
                            ? "Procesando..."
                            : "En revisión"}
                        </button>

                        <button
                          className="btn-aprobar"
                          onClick={() =>
                            cambiarEstado(s._id, "Aprobada")
                          }
                          disabled={procesando === s._id}
                        >
                          Aprobar
                        </button>

                        <button
                          className="btn-rechazar"
                          onClick={() =>
                            cambiarEstado(s._id, "Rechazada")
                          }
                          disabled={procesando === s._id}
                        >
                          Rechazar
                        </button>
                      </div>
                    </div>
                  )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
