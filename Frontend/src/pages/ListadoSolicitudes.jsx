import { useMemo } from "react";
import { Link } from "react-router-dom";
import { FileQuestion, Inbox, ArrowRight } from "lucide-react";

import { useSolicitudes } from "../context/useSolicitudes";
import { useAuth } from "../context/useAuth";

const TIPOS = [
  { valor: "", texto: "Todos los tipos" },
  { valor: "certificado", texto: "Certificado" },
  { valor: "matricula", texto: "Matrícula" },
  { valor: "constancia", texto: "Constancia" },
  { valor: "recurso", texto: "Recurso" },
  { valor: "otro", texto: "Otro" },
];

const ESTADOS = [
  { valor: "", texto: "Todos los estados" },
  { valor: "pendiente", texto: "Pendiente" },
  { valor: "en_proceso", texto: "En proceso" },
  { valor: "aprobada", texto: "Aprobada" },
  { valor: "rechazada", texto: "Rechazada" },
];

/**
 * Listado de solicitudes con filtros por tipo, estado y busqueda.
 */
const ListadoSolicitudes = () => {
  const { solicitudesFiltradas, cargando, error, resumen, filtroTipo, setFiltroTipo, filtroEstado, setFiltroEstado, terminoBusqueda, setTerminoBusqueda } =
    useSolicitudes();

  const { esAdministrativo } = useAuth();

  const formatoFecha = (fecha) =>
    new Date(fecha).toLocaleDateString("es-PE", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const listado = useMemo(
    () =>
      solicitudesFiltradas.map((solicitud) => (
        <article key={solicitud.codigo} className={`fila-solicitud ${solicitud.estado}`}>
          <div className="fila-codigo">{solicitud.codigo}</div>

          <div>
            <h3 className="fila-asunto">{solicitud.asunto}</h3>
            <p className="fila-meta">
              {formatoFecha(solicitud.createdAt)}
              {esAdministrativo && ` · ${solicitud.estudiante.nombre}`}
            </p>
          </div>

          <div className="fila-acciones">
            <span className={`distintivo distintivo-${solicitud.estado}`}>
              {solicitud.estado.replace("_", " ")}
            </span>
            <Link
              to={`/solicitudes/${solicitud.codigo}`}
              className="boton boton-secundario boton-pequeno"
              aria-label={`Ver el detalle de ${solicitud.asunto}`}
            >
              Ver <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </article>
      )),
    [solicitudesFiltradas, esAdministrativo]
  );

  return (
    <section className="panel">
      <div className="contenedor">
        <div className="panel-encabezado">
          <div className="panel-titulo">
            <h1>{esAdministrativo ? "Todas las solicitudes" : "Mis solicitudes"}</h1>
            <p className="panel-sub">
              {cargando
                ? "Consultando al servidor..."
                : `${solicitudesFiltradas.length} de ${resumen.total} solicitudes`}
            </p>
          </div>

          {!esAdministrativo && (
            <Link to="/solicitudes/nueva" className="boton boton-primario">
              Presentar solicitud
            </Link>
          )}
        </div>

        {esAdministrativo && (
          <div className="estadisticas" style={{ marginBottom: 22 }}>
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
        )}

        <div className="filtros">
          <div className="filtro">
            <label htmlFor="busqueda">Buscar</label>
            <input
              id="busqueda"
              type="search"
              value={terminoBusqueda}
              onChange={(e) => setTerminoBusqueda(e.target.value)}
              placeholder="Asunto, código o nombre"
            />
          </div>

          <div className="filtro">
            <label htmlFor="filtro-tipo">Tipo</label>
            <select
              id="filtro-tipo"
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
            >
              {TIPOS.map((tipo) => (
                <option key={tipo.valor} value={tipo.valor}>
                  {tipo.texto}
                </option>
              ))}
            </select>
          </div>

          <div className="filtro">
            <label htmlFor="filtro-estado">Estado</label>
            <select
              id="filtro-estado"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              {ESTADOS.map((estado) => (
                <option key={estado.valor} value={estado.valor}>
                  {estado.texto}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="alerta alerta-error" role="alert">
            <FileQuestion size={17} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {cargando && (
          <div className="cargador" role="status" aria-live="polite">
            <span className="cargador-punto" />
            <span className="cargador-punto" />
            <span className="cargador-punto" />
            <span>Cargando solicitudes...</span>
          </div>
        )}

        {!cargando && listado.length === 0 && (
          <div className="vacio">
            <Inbox className="vacio-icono" size={40} aria-hidden="true" />
            <h3>No hay solicitudes que coincidan</h3>
            <p>
              {esAdministrativo
                ? "Ningun expediente cumple los filtros seleccionados."
                : "Aun no presentas solicitudes con estos filtros. Presenta la primera para abrir un expediente."}
            </p>
            {!esAdministrativo && (
              <Link to="/solicitudes/nueva" className="boton boton-primario">
                Presentar solicitud
              </Link>
            )}
          </div>
        )}

        {!cargando && listado.length > 0 && (
          <div className="lista">{listado}</div>
        )}
      </div>
    </section>
  );
};

export default ListadoSolicitudes;
