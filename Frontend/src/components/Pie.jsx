import configuracion from "../config/configuracion";

/**
 * Pie de pagina con la identificacion del proyecto y del curso.
 */
const Pie = () => (
  <footer className="pie">
    <div className="contenedor pie-contenido">
      <span>
        {configuracion.proyecto.nombre} · {configuracion.proyecto.curso}
      </span>
      <span>Evaluacion Integral · v{configuracion.proyecto.version}</span>
    </div>
  </footer>
);

export default Pie;
