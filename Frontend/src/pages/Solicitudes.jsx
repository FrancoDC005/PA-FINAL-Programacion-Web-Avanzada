
import { useSolicitudes } from "../context/SolicitudContext";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";

function Solicitudes() {
  const {
    solicitudes,
    solicitudesFiltradas,
    cargando,
    error,
    filtroTipo,
    setFiltroTipo,
    filtroEstado,
    setFiltroEstado,
    terminoBusqueda,
    setTerminoBusqueda,
    eliminarSolicitud,
  } = useSolicitudes();

  const { usuario } = useAuth();

  const esAdmin = usuario?.rol === "administrativo";

  const limpiarFiltros = () => {
    setFiltroTipo("");
    setFiltroEstado("");
    setTerminoBusqueda("");
  };

  const esPropietario = (solicitud) => {
    const idEstudiante =
      solicitud.estudiante?._id || solicitud.estudiante;

    return String(idEstudiante) === String(usuario?._id);
  };

  const puedeEditar = (solicitud) => {
    return (
      !esAdmin &&
      esPropietario(solicitud) &&
      solicitud.estado === "Pendiente"
    );
  };

  const puedeEliminar = (solicitud) => {
    if (esAdmin) return true;

    return (
      esPropietario(solicitud) &&
      solicitud.estado === "Pendiente"
    );
  };

  const handleEliminar = async (solicitud) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar la solicitud #${solicitud._id.slice(-6)}?`
    );

    if (!confirmar) return;

    try {
      await eliminarSolicitud(solicitud._id);
      window.alert("Solicitud eliminada correctamente.");
    } catch (err) {
      window.alert(
        err.response?.data?.mensaje ||
        "No se pudo eliminar la solicitud."
      );
    }
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return "Sin fecha";

    return new Date(fecha).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const obtenerClaseEstado = (estado) => {
    const clases = {
      "Pendiente": "pendiente",
      "En revisión": "en-revision",
      "Aprobada": "aprobada",
      "Rechazada": "rechazada",
    };

    return clases[estado] || "";
  };

  return (
    <main className="requests-page">
      <section className="requests-section">

        <div className="section-header">
          <div>
            <h1>Catálogo de Solicitudes Académicas</h1>
            <p>
              Consulta y seguimiento de trámites académicos.
            </p>
          </div>

          {!esAdmin && (
            <Link
              to="/solicitudes/nueva"
              className="btn-nuevo-nav"
            >
              + Nueva solicitud
            </Link>
          )}
        </div>

        <div className="filters-container">

          <div className="filtro-item">
            <label htmlFor="busqueda">
              Buscar solicitud
            </label>

            <input
              id="busqueda"
              type="text"
              placeholder="Buscar por asunto, estudiante o descripción..."
              value={terminoBusqueda}
              onChange={(e) => setTerminoBusqueda(e.target.value)}
              className="input-filtro"
            />
          </div>

          <div className="filtro-item">
            <label htmlFor="tipo">
              Filtrar por tipo
            </label>

            <select
              id="tipo"
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="select-filtro"
            >
              <option value="">Todos los tipos</option>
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
            <label htmlFor="estado">
              Filtrar por estado
            </label>

            <select
              id="estado"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="select-filtro"
            >
              <option value="">Todos los estados</option>
              <option value="Pendiente">Pendiente</option>
              <option value="En revisión">En revisión</option>
              <option value="Aprobada">Aprobada</option>
              <option value="Rechazada">Rechazada</option>
            </select>
          </div>

          <div className="filtro-item">
            <label>Acciones</label>

            <button
              type="button"
              onClick={limpiarFiltros}
              className="btn-secondary"
            >
              Limpiar filtros
            </button>
          </div>

        </div>

        <div className="solicitudes-count-header">
          <span>
            Mostrando{" "}
            <strong>{solicitudesFiltradas.length}</strong> de{" "}
            <strong>{solicitudes.length}</strong> solicitudes
          </span>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        {cargando ? (
          <div className="empty-state">
            Cargando solicitudes...
          </div>
        ) : solicitudesFiltradas.length === 0 ? (

          <div className="empty-state">
            <h3>No se encontraron solicitudes</h3>

            <p>
              No existen registros que coincidan con los filtros seleccionados.
            </p>

            {!esAdmin && (
              <Link
                to="/solicitudes/nueva"
                className="btn-primary"
              >
                Crear nueva solicitud
              </Link>
            )}
          </div>

        ) : (

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Estudiante</th>
                  <th>Tipo de trámite</th>
                  <th>Asunto</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {solicitudesFiltradas.map((solicitud) => (
                  <tr key={solicitud._id}>

                    <td>
                      <strong>
                        #{solicitud._id.slice(-6)}
                      </strong>
                    </td>

                    <td>
                      {solicitud.estudiante?.nombre || "Estudiante"}
                    </td>

                    <td>{solicitud.tipo}</td>

                    <td>{solicitud.asunto}</td>

                    <td>
                      {formatearFecha(solicitud.createdAt)}
                    </td>

                    <td>
                      <span
                        className={`status ${obtenerClaseEstado(
                          solicitud.estado
                        )}`}
                      >
                        {solicitud.estado}
                      </span>
                    </td>

                    <td>
                      <div className="table-header-actions">

                        <Link
                          to={`/solicitudes/${solicitud._id}`}
                          className="btn-table-view"
                        >
                          Ver detalle
                        </Link>

                        {puedeEditar(solicitud) && (
                          <Link
                            to={`/solicitudes/${solicitud._id}/editar`}
                            className="btn-secondary"
                          >
                            Editar
                          </Link>
                        )}

                        {puedeEliminar(solicitud) && (
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={() => handleEliminar(solicitud)}
                          >
                            Eliminar
                          </button>
                        )}

                      </div>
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

export default Solicitudes;
