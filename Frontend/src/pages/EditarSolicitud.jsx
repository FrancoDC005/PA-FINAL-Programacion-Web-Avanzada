
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useSolicitudes } from "../context/SolicitudContext";
import { useAuth } from "../context/AuthContext";

function EditarSolicitud() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { obtenerPorId, actualizarSolicitud } = useSolicitudes();
  const { usuario } = useAuth();

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [formulario, setFormulario] = useState({
    tipo: "",
    asunto: "",
    descripcion: "",
  });

  useEffect(() => {
    const cargarSolicitud = async () => {
      try {
        setCargando(true);
        setError("");

        const resultado = await obtenerPorId(id);
        const solicitud = resultado.solicitud || resultado;

        const idEstudiante =
          solicitud.estudiante?._id || solicitud.estudiante;

        if (String(idEstudiante) !== String(usuario?._id)) {
          setError("No tienes permiso para editar esta solicitud.");
          return;
        }

        if (solicitud.estado !== "Pendiente") {
          setError("Solo puedes editar solicitudes pendientes.");
          return;
        }

        setFormulario({
          tipo: solicitud.tipo || "",
          asunto: solicitud.asunto || "",
          descripcion: solicitud.descripcion || "",
        });
      } catch (err) {
        setError(
          err.response?.data?.mensaje ||
          "No se pudo cargar la solicitud."
        );
      } finally {
        setCargando(false);
      }
    };

    if (usuario?._id) {
      cargarSolicitud();
    }
  }, [id, usuario, obtenerPorId]);

  const manejarCambio = (e) => {
    const { name, value } = e.target;

    setFormulario((actual) => ({
      ...actual,
      [name]: value,
    }));
  };

  const manejarEnvio = async (e) => {
    e.preventDefault();

    if (!formulario.asunto.trim()) {
      setError("Debes ingresar un asunto.");
      return;
    }

    if (!formulario.descripcion.trim() ||
        formulario.descripcion.trim().length < 10) {
      setError("La descripción debe tener al menos 10 caracteres.");
      return;
    }

    try {
      setGuardando(true);
      setError("");

      await actualizarSolicitud(id, {
        tipo: formulario.tipo,
        asunto: formulario.asunto.trim(),
        descripcion: formulario.descripcion.trim(),
      });

      window.alert("Solicitud modificada correctamente.");
      navigate("/solicitudes");
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
        "No se pudo modificar la solicitud."
      );
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <main className="dashboard">
        <div className="empty-state">
          Cargando solicitud...
        </div>
      </main>
    );
  }

  if (error && !formulario.tipo) {
    return (
      <main className="dashboard">
        <section className="requests-section">
          <h2>No se puede editar</h2>
          <p className="error-message">{error}</p>
          <Link to="/solicitudes" className="btn-secondary">
            Volver a solicitudes
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard">
      <section className="requests-section">
        <div className="section-header">
          <div>
            <h1>Editar solicitud académica</h1>
            <p>Modifica los datos de tu solicitud pendiente.</p>
          </div>
        </div>

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <form onSubmit={manejarEnvio} className="admin-acciones">
          <div className="filtro-item">
            <label htmlFor="tipo">Tipo de trámite</label>

            <select
              id="tipo"
              name="tipo"
              value={formulario.tipo}
              onChange={manejarCambio}
              required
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
            <label htmlFor="asunto">Asunto</label>

            <input
              id="asunto"
              name="asunto"
              type="text"
              maxLength={120}
              value={formulario.asunto}
              onChange={manejarCambio}
              required
              placeholder="Escribe el asunto"
            />
          </div>

          <div className="filtro-item">
            <label htmlFor="descripcion">Descripción</label>

            <textarea
              id="descripcion"
              name="descripcion"
              rows={5}
              minLength={10}
              value={formulario.descripcion}
              onChange={manejarCambio}
              required
              placeholder="Describe tu solicitud..."
            />
          </div>

          <div className="admin-botones">
            <button
              type="submit"
              className="btn-aprobar"
              disabled={guardando}
            >
              {guardando ? "Guardando..." : "Guardar cambios"}
            </button>

            <Link
              to="/solicitudes"
              className="btn-secondary"
            >
              Cancelar
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}

export default EditarSolicitud;
