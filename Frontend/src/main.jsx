import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "./assets/fuentes.css";
import "./index.css";
import App from "./App.jsx";
import logger from "./utils/logger";

/**
 * Monitoreo global de errores no capturados por React.
 * En produccion estos registros permiten diagnosticar fallos que
 * solo se manifiestan en el navegador del usuario.
 */
window.addEventListener("error", (evento) => {
  logger.error("Error global no controlado", {
    mensaje: evento.message,
    origen: evento.filename,
    linea: evento.lineno,
  });
});

window.addEventListener("unhandledrejection", (evento) => {
  logger.error("Promesa rechazada sin manejar", { motivo: evento.reason });
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
