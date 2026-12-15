import { Link } from "react-router-dom";
import { ArrowRight, Plus, ClipboardList } from "lucide-react";

import { useSolicitudes } from "../context/useSolicitudes";
import { useAuth } from "../context/useAuth";

/**
 * Panel de inicio del estudiante.
 */
const Panel = () => {
  const { solicitudes, resumen, cargando } = useSolicitudes();
  const { usuario } = useAuth();

  const ultimas = [...solicitudes]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4);

  const formatoFecha = (fecha) =>
    new Date(fecha).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  return (
    <section className="panel">
      <div className="contenedor">
        <div className="panel-encabezado">
          <div className="panel-titulo">
            <h1>Hola, {usuario?.nombre?.split(" ")[0]}</h1>
            <p className="panel-sub">
              Estos son tus expedientes académicos y el estado de cada trámite.
            </p>
          </div>

          <Link to="/solicitudes/nueva" className="boton boton-primario">
            <Plus size={16} aria-hidden="true" /> Presentar solicitud
          </Link>
        </div>

        <div className="estadisticas">
          <div className="estadistica">
            <div className="estadistica-valor">{resumen.total}</div>
            <div className="estadistica-etiqueta">Expedientes</div>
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
        </div>

        <div className="bloque">
          <h2 className="bloque-titulo">Ultimos expedientes</h2>

          {cargando && (
            <div className="cargador" role="status" aria-live="polite">
              <span className="cargador-punto" />
              <span className="cargador-punto" />
              <span className="cargador-punto" />
              <span>Cargando...</span>
            </div>
          )}

          {!cargando && ultimas.length === 0 && (
            <div className="vacio" style={{ border: "none", padding: "24px 0" }}>
              <ClipboardList className="vacio-icono" size={34} aria-hidden="true" />
              <h3>Aun no tienes expedientes</h3>
              <p>
                Presenta tu primera solicitud para que la oficina de registros
                pueda revisarla.
              </p>
            </div>
          )}

          {!cargando && ultimas.length > 0 && (
            <div className="lista">
              {ultimas.map((solicitud) => (
                <Link
                  key={solicitud.codigo}
                  to={`/solicitudes/${solicitud.codigo}`}
                  className={`fila-solicitud ${solicitud.estado}`}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="fila-codigo">{solicitud.codigo}</div>
                  <div>
                    <h3 className="fila-asunto">{solicitud.asunto}</h3>
                    <p className="fila-meta">{formatoFecha(solicitud.createdAt)}</p>
                  </div>
                  <div className="fila-acciones">
                    <span className={`distintivo distintivo-${solicitud.estado}`}>
                      {solicitud.estado.replace("_", " ")}
                    </span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bloque">
          <h2 className="bloque-titulo">Como presentar una solicitud</h2>
          <div className="detalle-rejilla" style={{ gridTemplateColumns: "1fr 1fr" }}>
            <p>
              Describe el trámite que necesitas con suficiente detalle para que
              la oficina de registros pueda resolverlo sin pedirte información
              adicional. Cada solicitud recibe un código y un historial de
              estados que puedes consultar en cualquier momento.
            </p>
            <p>
              Los expedientes se almacenan en una base de datos remota y se
              consultan desde cualquier dispositivo. Tu sesión viaja cifrada y
              las peticiones que modifican datos estan protegidas contra
              falsificacion de origen.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Panel;
