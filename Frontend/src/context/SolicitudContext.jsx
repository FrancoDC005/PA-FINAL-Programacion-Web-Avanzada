
import {
  useState,
  useEffect,
  useCallback,
  useContext,
} from "react";

import { SolicitudContext } from "./solicitudContextDef";

import {
  listarSolicitudes,
  obtenerSolicitud,
  crearSolicitud,
  actualizarSolicitud,
  cambiarEstado,
  eliminarSolicitud,
} from "../api/solicitudesService";

export function SolicitudProvider({ children }) {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [terminoBusqueda, setTerminoBusqueda] = useState("");

  // Cargar solicitudes desde el backend
  const cargarSolicitudes = useCallback(async () => {
    try {
      setCargando(true);
      setError(null);

      const respuesta = await listarSolicitudes();

      setSolicitudes(respuesta.solicitudes || []);
    } catch (err) {
      setError(
        err.response?.data?.mensaje ||
        "No se pudieron cargar las solicitudes."
      );
    } finally {
      setCargando(false);
    }
  }, []);

  // Cargar solicitudes solamente si existe una sesión
  useEffect(() => {
    const token = sessionStorage.getItem("token");

    if (token) {
      cargarSolicitudes();
    } else {
      setCargando(false);
    }
  }, [cargarSolicitudes]);

  // Crear solicitud
  const agregarSolicitud = async (datos) => {
    const respuesta = await crearSolicitud(datos);
    await cargarSolicitudes();
    return respuesta;
  };

  // Actualizar solicitud
  const actualizarSolicitudLocal = async (id, datos) => {
    const respuesta = await actualizarSolicitud(id, datos);
    await cargarSolicitudes();
    return respuesta;
  };

  // Cambiar estado de solicitud
  const actualizarEstado = async (id, estado, respuesta = "") => {
    const resultado = await cambiarEstado(id, {
      estado,
      respuesta,
    });

    await cargarSolicitudes();
    return resultado;
  };

  // Eliminar solicitud
  const eliminarSolicitudLocal = async (id) => {
    const resultado = await eliminarSolicitud(id);
    await cargarSolicitudes();
    return resultado;
  };

  // Obtener solicitud por ID
  const obtenerPorId = async (id) => {
    return await obtenerSolicitud(id);
  };

  // Aplicar filtros
  const solicitudesFiltradas = solicitudes.filter((solicitud) => {
    const coincideTipo =
      !filtroTipo || solicitud.tipo === filtroTipo;

    const coincideEstado =
      !filtroEstado || solicitud.estado === filtroEstado;

    const busqueda = terminoBusqueda.toLowerCase();

    const coincideBusqueda =
      !busqueda ||
      solicitud.asunto?.toLowerCase().includes(busqueda) ||
      solicitud.descripcion?.toLowerCase().includes(busqueda) ||
      solicitud.estudiante?.nombre?.toLowerCase().includes(busqueda);

    return coincideTipo && coincideEstado && coincideBusqueda;
  });

  // Datos disponibles para los componentes
  const valor = {
    solicitudes,
    solicitudesFiltradas,
    cargando,
    error,
    cargarSolicitudes,
    agregarSolicitud,
    actualizarSolicitud: actualizarSolicitudLocal,
    actualizarEstado,
    eliminarSolicitud: eliminarSolicitudLocal,
    obtenerPorId,
    filtroTipo,
    setFiltroTipo,
    filtroEstado,
    setFiltroEstado,
    terminoBusqueda,
    setTerminoBusqueda,
  };

  return (
    <SolicitudContext.Provider value={valor}>
      {children}
    </SolicitudContext.Provider>
  );
}

// Hook personalizado
export function useSolicitudes() {
  const context = useContext(SolicitudContext);

  if (!context) {
    throw new Error(
      "useSolicitudes debe utilizarse dentro de SolicitudProvider"
    );
  }

  return context;
}
