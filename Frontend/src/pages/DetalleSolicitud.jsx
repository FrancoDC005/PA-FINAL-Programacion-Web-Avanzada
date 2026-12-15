import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2, FileText, ShieldCheck } from "lucide-react";

import { useSolicitudes } from "../context/useSolicitudes";
import { useAuth } from "../context/useAuth";
import { sanitizar } from "../utils/sanitizar";

/**
 * Detalle de un expediente, con su historial de estados.
 */
const DetalleSolicitud = () => {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const { obtenerPorId, eliminarSolicitud } = useSolicitudes();
  const { esAdministrativo } = useAuth();

  const [solicitud, setSolicitud] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;

    const cargar = async () => {
      setCargando(true);
      setError("");

      try {
        const datos = await obtenerPorId(codigo);
        if (vigente) setSolicitud(datos);
      } catch (err) {
        if (vigente) {
          setError(
            err.response?.data?.mensaje ||
              "No se pudo cargar el expediente solicitado."
          );
        }
      } finally {
        if (vigente) setCargando(false);
      }
    };

    cargar();

    return () => {
      vigente = false;
    };
  }, [codigo, obtenerPorId]);

  const eliminar = async () => {
    const confirmado = window.confirm(
      "¿Eliminar este expediente? Esta accion no se puede deshacer."
    );

    if (!confirmado) return;

    try {
      await eliminarSolicitud(codigo);
      navigate("/solicitudes");
    } catch (err) {
      setError(err.response?.data?.mensaje || "No se pudo eliminar el expediente.");
    }
  };

  const formatoFecha = (fecha) =>
    new Date(fecha).toLocaleString("es-PE", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  if (cargando) {
    return (
      <section className="detalle">
        <div className="contenedor">
          <div className="cargador" role="status" aria-live="polite">
            <span className="cargador-punto" />
            <span className="cargador-punto" />
            <span className="cargador-punto" />
            <span>Abriendo el expediente...</span>
          </div>
        </div>
      </section>
    );
  }

  if (error || !solicitud) {
    return (
      <section className="detalle">
        <div className="contenedor">
          <Link to="/solicitudes" className="detalle-volver">
            <ArrowLeft size={15} aria-hidden="true" /> Volver al listado
          </Link>

          <div className="alerta alerta-error" role="alert">
            <FileText size={17} aria-hidden="true" />
            <span>{error || "El expediente no existe."}</span>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="detalle">
      <div className="contenedor">
        <Link to="/solicitudes" className="detalle-volver">
          <ArrowLeft size={15} aria-hidden="true" /> Volver al listado
        </Link>

        <div className="detalle-cabecera">
          <div>
            <p className="fila-codigo" style={{ marginBottom: 6 }}>
              {solicitud.codigo}
            </p>
            <h1 className="detalle-titulo">{solicitud.asunto}</h1>
          </div>

          {solicitud.estado === "pendiente" && (
            <button type="button" className="boton boton-peligro" onClick={eliminar}>
              <Trash2 size={15} aria-hidden="true" /> Eliminar
            </button>
          )}
        </div>

        <div className="detalle-etiquetas">
          <span className={`distintivo distintivo-${solicitud.estado}`}>
            {solicitud.estado.replace("_", " ")}
          </span>
          <span className="distintivo distintivo-tipo">{solicitud.tipo}</span>
        </div>

        <div className="detalle-rejilla">
          <div>
            <div className="bloque">
              <h2 className="bloque-titulo">Descripción presentada</h2>
              <p>{solicitud.descripcion}</p>
            </div>

            {solicitud.respuesta && (
              <div className="bloque">
                <h2 className="bloque-titulo">Respuesta de la oficina</h2>
                {/*
                  La respuesta proviene de la base de datos y se muestra
                  como texto plano de React (escapado automaticamente).
                  El sanitizador se aplica igual antes de insertarla.
                */}
                <p>{sanitizar(solicitud.respuesta)}</p>
              </div>
            )}

            <div className="bloque">
              <h2 className="bloque-titulo">Historial del expediente</h2>

              <ol className="historial">
                {solicitud.historial.map((evento, indice) => (
                  <li key={`${evento.fecha}-${indice}`} className="historial-item">
                    <span className="historial-marca" aria-hidden="true" />
                    <div className="historial-cuerpo">
                      <span className="historial-estado">
                        {evento.estado.replace("_", " ")}
                      </span>
                      <span className="historial-fecha">
                        {formatoFecha(evento.fecha)} · {evento.por}
                      </span>
                      {evento.respuesta && (
                        <span className="historial-nota">{evento.respuesta}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <aside>
            <div className="bloque">
              <h2 className="bloque-titulo">Datos del expediente</h2>

              <div className="datos-linea">
                <span className="datos-clave">Código</span>
                <span className="datos-valor">{solicitud.codigo}</span>
              </div>

              <div className="datos-linea">
                <span className="datos-clave">Tipo</span>
                <span className="datos-valor">{solicitud.tipo}</span>
              </div>

              <div className="datos-linea">
                <span className="datos-clave">Estado</span>
                <span className="datos-valor">
                  {solicitud.estado.replace("_", " ")}
                </span>
              </div>

              <div className="datos-linea">
                <span className="datos-clave">Presentada</span>
                <span className="datos-valor">
                  {formatoFecha(solicitud.createdAt)}
                </span>
              </div>

              <div className="datos-linea">
                <span className="datos-clave">Ultima actualizacion</span>
                <span className="datos-valor">
                  {formatoFecha(solicitud.updatedAt)}
                </span>
              </div>

              {esAdministrativo && (
                <div className="datos-linea">
                  <span className="datos-clave">Estudiante</span>
                  <span className="datos-valor">
                    {solicitud.estudiante.nombre}
                    <br />
                    <span style={{ fontWeight: 400, color: "var(--texto-tenue)" }}>
                      {solicitud.estudiante.email}
                    </span>
                  </span>
                </div>
              )}
            </div>

            <div className="bloque">
              <h2 className="bloque-titulo">Verificacion</h2>
              <p
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  fontSize: "0.88rem",
                  color: "var(--texto-tenue)",
                }}
              >
                <ShieldCheck size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>
                  Este expediente se guardo cifrado en la base de datos remota y
                  solo es visible para su titular y para el personal
                  administrativo.
                </span>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default DetalleSolicitud;
