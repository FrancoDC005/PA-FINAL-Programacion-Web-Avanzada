import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Send, AlertCircle } from "lucide-react";

import { useSolicitudes } from "../context/useSolicitudes";

const TIPOS = [
  { valor: "certificado", texto: "Certificado de matrícula" },
  { valor: "matricula", texto: "Matrícula o ampliación" },
  { valor: "constancia", texto: "Constancia de notas" },
  { valor: "recurso", texto: "Recurso de evaluacion" },
  { valor: "otro", texto: "Otro trámite" },
];

/**
 * Formulario de presentación de una solicitud.
 */
const NuevaSolicitud = () => {
  const navigate = useNavigate();
  const { agregarSolicitud } = useSolicitudes();

  const [formulario, setFormulario] = useState({
    tipo: "certificado",
    asunto: "",
    descripcion: "",
  });

  const [error, setError] = useState("");
  const [erroresCampo, setErroresCampo] = useState({});
  const [cargando, setCargando] = useState(false);

  const handleChange = (e) => {
    setFormulario({ ...formulario, [e.target.name]: e.target.value });
    setErroresCampo({ ...erroresCampo, [e.target.name]: undefined });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setErroresCampo({});
    setCargando(true);

    try {
      const respuesta = await agregarSolicitud(formulario);
      navigate(`/solicitudes/${respuesta.solicitud.codigo}`);
    } catch (err) {
      const detalles = err.response?.data?.errores;

      if (Array.isArray(detalles)) {
        const mapa = {};
        for (const detalle of detalles) mapa[detalle.campo] = detalle.mensaje;
        setErroresCampo(mapa);
      }

      setError(
        err.response?.data?.mensaje ||
          "No se pudo registrar la solicitud. Inténtalo de nuevo."
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <section className="creacion">
      <div className="contenedor">
        <Link to="/panel" className="detalle-volver">
          <ArrowLeft size={15} aria-hidden="true" /> Volver al panel
        </Link>

        <div className="creacion-encabezado">
          <h1>Nueva solicitud</h1>
          <p>
            Completa los tres campos y el expediente se abrira con un código
            unico que puedes seguir desde tu panel.
          </p>
        </div>

        {error && (
          <div className="alerta alerta-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form className="bloque" onSubmit={handleSubmit} noValidate>
          <div className="campo">
            <label htmlFor="tipo">Tipo de trámite</label>
            <select
              id="tipo"
              name="tipo"
              value={formulario.tipo}
              onChange={handleChange}
            >
              {TIPOS.map((tipo) => (
                <option key={tipo.valor} value={tipo.valor}>
                  {tipo.texto}
                </option>
              ))}
            </select>
            {erroresCampo.tipo && (
              <span className="campo-error">{erroresCampo.tipo}</span>
            )}
          </div>

          <div className="campo">
            <label htmlFor="asunto">Asunto</label>
            <input
              id="asunto"
              name="asunto"
              type="text"
              value={formulario.asunto}
              onChange={handleChange}
              placeholder="Resume el trámite en una linea"
              minLength={4}
              maxLength={140}
              required
            />
            <span className="campo-ayuda">
              Entre 4 y 140 caracteres. Ejemplo:{" "}
              <span className="sugerencia">Constancia de notas del ciclo 2025-2</span>
            </span>
            {erroresCampo.asunto && (
              <span className="campo-error">{erroresCampo.asunto}</span>
            )}
          </div>

          <div className="campo">
            <label htmlFor="descripcion">Descripción</label>
            <textarea
              id="descripcion"
              name="descripcion"
              value={formulario.descripcion}
              onChange={handleChange}
              placeholder="Explica que necesitas, para que trámite y en que ciclo."
              minLength={10}
              maxLength={2000}
              required
            />
            <span className="campo-ayuda">
              Entre 10 y 2000 caracteres. Un detalle claro evita consultas
              adicionales.
            </span>
            {erroresCampo.descripcion && (
              <span className="campo-error">{erroresCampo.descripcion}</span>
            )}
          </div>

          <div className="acciones-formulario">
            <button type="submit" className="boton boton-primario" disabled={cargando}>
              <Send size={15} aria-hidden="true" />
              {cargando ? "Registrando..." : "Registrar solicitud"}
            </button>

            <Link to="/panel" className="boton boton-secundario">
              Cancelar
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
};

export default NuevaSolicitud;
