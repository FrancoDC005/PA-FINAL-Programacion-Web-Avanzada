const configuracion = {
  api: {
    urlBase: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
    timeout: 20000,
  },
  entorno: import.meta.env.VITE_ENTORNO || import.meta.env.MODE,
  proyecto: {
    nombre:
      import.meta.env.VITE_NOMBRE_PROYECTO || "Gestion de Solicitudes Academicas",
    version: "1.0.0",
    curso: "Programacion Web II · ISIL 30690",
  },
  caracteristicas: {
    habilitarLogs: import.meta.env.VITE_HABILITAR_LOGS !== "false",
    modoDebug: import.meta.env.DEV,
  },
};

export default configuracion;
