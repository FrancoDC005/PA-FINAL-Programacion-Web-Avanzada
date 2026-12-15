import { useState } from "react";
import { ShieldCheck, Check } from "lucide-react";

import { useSolicitudes } from "../context/useSolicitudes";
import logger from "../utils/logger";

const ESTADOS = [
  { valor: "pendiente", texto: "Pendiente" },
  { valor: "en_proceso", texto: "En proceso" },
  { valor: "aprobada", texto: "Aprobada" },
  { valor: "rechazada", texto: "Rechazada" },
];

/**
 * Panel administrativo: revisión y resolucion de expedientes.
 */
const PanelAdministracion = () => {
  const { solicitudes, resumen, cargando, error, actualizarEstado } = useSolicitudes();

  const [seleccion, setSeleccion] = useState({});
  const [respuestas, setRespuestas] = useState({});
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const resolver = async (codigo) => {
    const estado = seleccion[codigo];
    const respuesta = respuestas[codigo] || "";

    if (!estado) {
      setMensaje({
        tipo: "error",
        texto: "Elige un estado antes de guardar la resolucion.",
      });
      return;
    }

    setGuardando(true);
    setMensaje(null);

    try {
      await actualizarEstado(codigo, estado, respuesta);

      setMensaje({
        tipo: "exito",
        texto: `El expediente ${codigo} pasó a "${estado.replace("_", " ")}".`,
      });
    } catch (err) {
      setMensaje({
        tipo: "error",
        texto:
          err.response?.data?.mensaje ||
          "No se pudo guardar la resolucion. Inténtalo de nuevo.",
      });
      logger.error("No se pudo actualizar el estado", { mensaje: err.message });
    } finally {
      setGuardando(false);
    }
  };

  const formatoFecha = (fecha) =>
    new Date(fecha).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  return (
    <section className="panel">
      <div className="contenedor">
        <div className="panel-encabezado">
          <div className="panel-titulo">
            <h1>Mesa de trabajo</h1>
            <p className="panel-sub">
              Expedientes recibidos de toda la comunidad académica.
            </p>
          </div>
        </div>

        <div className="estadisticas">
          <div className="estadistica">
            <div className="estadistica-valor">{resumen.total}</div>
            <div className="estadistica-etiqueta">Recibidas</div>
          </div>
          <div className="estadistica ambar">
            <div className="estadistica-valor">{resumen.pendiente}</div>
            <div className="estadistica-etiqueta">Pendientes</div>
          </div>
          <div className="estadistica">
            <div className="estadistica-valor">{resumen.en_proceso}</div>
            <div className="estadistica-etiqueta">En proceso</div>
          </div>
          <div className="estadistica verde">
            <div className="estadistica-valor">{resumen.aprobada}</div>
            <div className="estadistica-etiqueta">Aprobadas</div>
          </div>
          <div className="estadistica rojo">
            <div className="estadistica-valor">{resumen.rechazada}</div>
            <div className="estadistica-etiqueta">Rechazadas</div>
          </div>
        </div>

        {mensaje && (
          <div
            className={`alerta alerta-${mensaje.tipo === "exito" ? "exito" : "error"}`}
            role="status"
          >
            {mensaje.tipo === "exito" ? (
              <Check size={17} aria-hidden="true" />
            ) : (
              <ShieldCheck size={17} aria-hidden="true" />
            )}
            <span>{mensaje.texto}</span>
          </div>
        )}

        {error && (
          <div className="alerta alerta-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        {cargando && (
          <div className="cargador" role="status" aria-live="polite">
            <span className="cargador-punto" />
            <span className="cargador-punto" />
            <span className="cargador-punto" />
            <span>Cargando expedientes...</span>
          </div>
        )}

        {!cargando && (
          <div className="admin-rejilla">
            {solicitudes.map((solicitud) => (
              <article key={solicitud.codigo} className="admin-fila">
                <div>
                  <p className="fila-codigo">{solicitud.codigo}</p>
                  <p className="fila-meta">{formatoFecha(solicitud.createdAt)}</p>
                </div>

                <div>
                  <h3 className="fila-asunto">{solicitud.asunto}</h3>
                  <p className="fila-meta">
                    {solicitud.estudiante.nombre} · {solicitud.estudiante.email}
                  </p>
                  <p
                    style={{
                      fontSize: "0.86rem",
                      color: "var(--texto-tenue)",
                      marginTop: 6,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {solicitud.descripcion}
                  </p>
                </div>

                <div className="admin-control">
                  <span className={`distintivo distintivo-${solicitud.estado}`}>
                    {solicitud.estado.replace("_", " ")}
                  </span>

                  <select
                    aria-label={`Nuevo estado de ${solicitud.codigo}`}
                    value={seleccion[solicitud.codigo] || ""}
                    onChange={(e) =>
                      setSeleccion({ ...seleccion, [solicitud.codigo]: e.target.value })
                    }
                  >
                    <option value="">Cambiar estado a...</option>
                    {ESTADOS.map((estado) => (
                      <option key={estado.valor} value={estado.valor}>
                        {estado.texto}
                      </option>
                    ))}
                  </select>

                  <textarea
                    aria-label={`Respuesta para ${solicitud.codigo}`}
                    placeholder="Respuesta para el estudiante (opcional)"
                    value={respuestas[solicitud.codigo] || ""}
                    onChange={(e) =>
                      setRespuestas({ ...respuestas, [solicitud.codigo]: e.target.value })
                    }
                  />

                  <button
                    type="button"
                    className="boton boton-oscuro boton-pequeno"
                    onClick={() => resolver(solicitud.codigo)}
                    disabled={guardando}
                  >
                    <Check size={14} aria-hidden="true" /> Guardar resolucion
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default PanelAdministracion;
