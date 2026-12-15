
const configuracion = {
  api: {
    urlBase: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
    timeout: 15000
  },
  entorno: import.meta.env.VITE_ENTORNO || import.meta.env.MODE,
  caracteristicas: {
    habilitarLogs: import.meta.env.VITE_HABILITAR_LOGS !== "false",
    modoDebug: import.meta.env.DEV
  },
  app: {
    nombre: "Gestión Académica",
    version: "1.0.0"
  }
};

export default configuracion;
