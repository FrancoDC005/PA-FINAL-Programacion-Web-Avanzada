import {
  useState,
  useEffect,
  useCallback,
  useMemo,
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

import logger from "../utils/logger";

export function SolicitudProvider({ children }) {
  const [solicitudes, setSolicitudes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [terminoBusqueda, setTerminoBusqueda] = useState("");

  // Cargar solicitudes desde el backend.
  const cargarSolicitudes = useCallback(async (filtros = {}) => {
    try {
      setCargando(true);
      setError(null);

      const respuesta = await listarSolicitudes(filtros);

      setSolicitudes(respuesta.solicitudes || []);

      return respuesta;
    } catch (err) {
      const mensaje =
        err.response?.data?.mensaje ||
        "No se pudieron cargar las solicitudes. Revisa tu conexión con el servidor.";

      setError(mensaje);
      logger.error("No se pudieron cargar las solicitudes", { mensaje });

      return { solicitudes: [], error: mensaje };
    } finally {
      setCargando(false);
    }
  }, []);

  // Cargar solicitudes cuando hay una sesión activa.
  // Se escucha el evento `sesion-iniciada` para recargar la lista
  // en el momento en que el usuario entra, en lugar de esperar a
  // que se monte de nuevo el componente.
  useEffect(() => {
    const cargarSiHaySesion = () => {
      if (sessionStorage.getItem("token")) {
        cargarSolicitudes();
      } else {
        setSolicitudes([]);
        setCargando(false);
      }
    };

    cargarSiHaySesion();

    window.addEventListener("sesion-iniciada", cargarSiHaySesion);
    window.addEventListener("sesion-expirada", cargarSiHaySesion);

    return () => {
      window.removeEventListener("sesion-iniciada", cargarSiHaySesion);
      window.removeEventListener("sesion-expirada", cargarSiHaySesion);
    };
  }, [cargarSolicitudes]);

  // Crear solicitud.
  const agregarSolicitud = async (datos) => {
    const respuesta = await crearSolicitud(datos);
    await cargarSolicitudes();
    return respuesta;
  };

  // Actualizar solicitud.
  const actualizarSolicitudLocal = async (codigo, datos) => {
    const respuesta = await actualizarSolicitud(codigo, datos);
    await cargarSolicitudes();
    return respuesta;
  };

  // Cambiar el estado de una solicitud.
  const actualizarEstado = async (codigo, estado, respuesta = "") => {
    const resultado = await cambiarEstado(codigo, { estado, respuesta });
    await cargarSolicitudes();
    return resultado;
  };

  // Eliminar una solicitud.
  const eliminarSolicitudLocal = async (codigo) => {
    const resultado = await eliminarSolicitud(codigo);
    await cargarSolicitudes();
    return resultado;
  };

  // Obtener una solicitud por su código.
  const obtenerPorId = async (codigo) => {
    const respuesta = await obtenerSolicitud(codigo);
    return respuesta.solicitud;
  };

  /**
   * Filtro aplicado en el cliente. El backend ya filtra por estado y
   * tipo cuando el usuario es administrativo; aquí se refine la
   * búsqueda por texto y se aplican los filtros elegidos en la
   * interfaz, para que la lista responda al instante.
   */
  const solicitudesFiltradas = useMemo(
    () =>
      solicitudes.filter((solicitud) => {
        const coincideTipo = !filtroTipo || solicitud.tipo === filtroTipo;
        const coincideEstado = !filtroEstado || solicitud.estado === filtroEstado;

        const busqueda = terminoBusqueda.trim().toLowerCase();

        const coincideBusqueda =
          !busqueda ||
          solicitud.asunto?.toLowerCase().includes(busqueda) ||
          solicitud.descripcion?.toLowerCase().includes(busqueda) ||
          solicitud.codigo?.toLowerCase().includes(busqueda) ||
          solicitud.estudiante?.nombre?.toLowerCase().includes(busqueda);

        return coincideTipo && coincideEstado && coincideBusqueda;
      }),
    [solicitudes, filtroTipo, filtroEstado, terminoBusqueda]
  );

  // Resumen por estado, usado en el panel de control.
  const resumen = useMemo(() => {
    const base = {
      total: solicitudes.length,
      pendiente: 0,
      en_proceso: 0,
      aprobada: 0,
      rechazada: 0,
    };

    for (const solicitud of solicitudes) {
      if (base[solicitud.estado] !== undefined) base[solicitud.estado] += 1;
    }

    return base;
  }, [solicitudes]);

  const valor = {
    solicitudes,
    solicitudesFiltradas,
    resumen,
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
    <SolicitudContext.Provider value={valor}>{children}</SolicitudContext.Provider>
  );
}

export default SolicitudProvider;
