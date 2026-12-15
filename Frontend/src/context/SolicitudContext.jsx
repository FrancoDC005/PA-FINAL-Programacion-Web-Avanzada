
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

  const cargarSolicitudes = useCallback(async () => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      setSolicitudes([]);
      setCargando(false);
      return;
    }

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

  useEffect(() => {
    const manejarInicioSesion = () => {
      cargarSolicitudes();
    };

    const manejarCierreSesion = () => {
      setSolicitudes([]);
      setError(null);
      setCargando(false);
    };

    window.addEventListener(
      "sesion-iniciada",
      manejarInicioSesion
    );

    window.addEventListener(
      "sesion-expirada",
      manejarCierreSesion
    );

    if (sessionStorage.getItem("token")) {
      cargarSolicitudes();
    } else {
      setCargando(false);
    }

    return () => {
      window.removeEventListener(
        "sesion-iniciada",
        manejarInicioSesion
      );

      window.removeEventListener(
        "sesion-expirada",
        manejarCierreSesion
      );
    };
  }, [cargarSolicitudes]);

  const agregarSolicitud = async (datos) => {
    const respuesta = await crearSolicitud(datos);
    await cargarSolicitudes();
    return respuesta;
  };

  const actualizarSolicitudLocal = async (id, datos) => {
    const respuesta = await actualizarSolicitud(id, datos);
    await cargarSolicitudes();
    return respuesta;
  };

  const actualizarEstado = async (id, estado, respuesta = "") => {
    const resultado = await cambiarEstado(id, {
      estado,
      respuesta,
    });

    await cargarSolicitudes();

    return resultado;
  };

  const eliminarSolicitudLocal = async (id) => {
    const resultado = await eliminarSolicitud(id);
    await cargarSolicitudes();
    return resultado;
  };

  const obtenerPorId = async (id) => {
    return await obtenerSolicitud(id);
  };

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

export function useSolicitudes() {
  const context = useContext(SolicitudContext);

  if (!context) {
    throw new Error(
      "useSolicitudes debe utilizarse dentro de SolicitudProvider"
    );
  }

  return context;
}
