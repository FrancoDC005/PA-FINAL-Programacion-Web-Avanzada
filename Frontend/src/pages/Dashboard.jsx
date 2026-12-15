
import { useSolicitudes } from "../context/SolicitudContext";
import { Link } from "react-router-dom";

function Dashboard() {
  const {
    solicitudes,
    cargando,
    error,
    cargarSolicitudes,
  } = useSolicitudes();

  const total = solicitudes.length;

  const pendientes = solicitudes.filter(
    (s) => s.estado === "Pendiente" || s.estado === "En revisión"
  ).length;

  const aprobadas = solicitudes.filter(
    (s) => s.estado === "Aprobada"
  ).length;

  const rechazadas = solicitudes.filter(
    (s) => s.estado === "Rechazada"
  ).length;

  const estadisticas = [
    {
      titulo: "Total Solicitudes",
      cantidad: total,
      icono: "📋",
      color: "#2563eb",
      bg: "#eff6ff",
    },
    {
      titulo: "En Evaluación",
      cantidad: pendientes,
      icono: "⏳",
      color: "#d97706",
      bg: "#fffbeb",
    },
    {
      titulo: "Solicitudes Aprobadas",
      cantidad: aprobadas,
      icono: "✅",
      color: "#16a34a",
      bg: "#f0fdf4",
    },
    {
      titulo: "Solicitudes Rechazadas",
      cantidad: rechazadas,
      icono: "❌",
      color: "#dc2626",
      bg: "#fef2f2",
    },
  ];

  const formatearFecha = (fecha) => {
    if (!fecha) return "Sin fecha";

    return new Date(fecha).toLocaleDateString("es-PE");
  };

  return (
    <main className="dashboard">

      {/* Bienvenida */}
      <section className="welcome-card">
        <div>
          <h2>¡Bienvenido a Gestión Académica!</h2>

          <p>
            Sistema de gestión y seguimiento de solicitudes
            y trámites académicos para estudiantes.
          </p>

          <div className="welcome-buttons">
            <Link
              to="/solicitudes/nueva"
              className="btn-welcome-primary"
            >
              ＋ Registrar Nueva Solicitud
            </Link>

            <Link
              to="/solicitudes"
              className="btn-welcome-secondary"
            >
              Ver Todas las Solicitudes
            </Link>
          </div>
        </div>

        <span className="welcome-icon">🎓</span>
      </section>

      {/* Estadísticas */}
      <section className="statistics">
        {estadisticas.map((item) => (
          <article className="stat-card" key={item.titulo}>
            <div className="stat-header">
              <span
                className="stat-icon-wrapper"
                style={{
                  background: item.bg,
                  color: item.color,
                }}
              >
                {item.icono}
              </span>

              <span
                className="stat-pill"
                style={{ color: item.color }}
              >
                Actualizado
              </span>
            </div>

            <p className="stat-title">{item.titulo}</p>

            <h2 className="stat-number">
              {item.cantidad}
            </h2>
          </article>
        ))}
      </section>

      {/* Solicitudes recientes */}
      <section className="requests-section">
        <div className="section-header">
          <div>
            <h2>Solicitudes Recientes</h2>
            <span>
              Últimos trámites ingresados al sistema
            </span>
          </div>

          <div className="table-header-actions">
            <button
              onClick={cargarSolicitudes}
              className="btn-restablecer"
              disabled={cargando}
            >
              🔄 Actualizar
            </button>

            <Link
              to="/solicitudes"
              className="link-ver-todo"
            >
              Ver todas ({total}) →
            </Link>
          </div>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {cargando ? (
          <div className="empty-state">
            <p>Cargando solicitudes...</p>
          </div>
        ) : solicitudes.length === 0 ? (
          <div className="empty-state">
            <p>No hay solicitudes registradas actualmente.</p>

            <Link
              to="/solicitudes/nueva"
              className="btn-nuevo-nav"
            >
              Crear la primera solicitud
            </Link>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Estudiante</th>
                  <th>Tipo de Trámite</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>

              <tbody>
                {solicitudes.slice(0, 5).map((s) => (
                  <tr key={s._id}>
                    <td>
                      <strong>
                        #{s._id.slice(-6)}
                      </strong>
                    </td>

                    <td>
                      {s.estudiante?.nombre || "Estudiante"}
                    </td>

                    <td>{s.tipo}</td>

                    <td>
                      {formatearFecha(s.createdAt)}
                    </td>

                    <td>
                      <span
                        className={`status ${s.estado
                          ?.toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {s.estado}
                      </span>
                    </td>

                    <td>
                      <Link
                        to={`/solicitudes/${s._id}`}
                        className="btn-table-view"
                      >
                        Detalle
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

    </main>
  );
}

export default Dashboard;
