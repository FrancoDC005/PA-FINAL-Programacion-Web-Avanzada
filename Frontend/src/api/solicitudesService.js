
import api from "./axios";

export const listarSolicitudes = async (filtros = {}) => {
  const { data } = await api.get("/solicitudes", {
    params: filtros,
  });
  return data;
};

export const obtenerSolicitud = async (id) => {
  const { data } = await api.get(`/solicitudes/${id}`);
  return data;
};

export const crearSolicitud = async (datos) => {
  const { data } = await api.post("/solicitudes", datos);
  return data;
};

export const actualizarSolicitud = async (id, datos) => {
  const { data } = await api.put(`/solicitudes/${id}`, datos);
  return data;
};

export const cambiarEstado = async (id, datos) => {
  const { data } = await api.patch(
    `/solicitudes/${id}/estado`,
    datos
  );
  return data;
};

export const eliminarSolicitud = async (id) => {
  const { data } = await api.delete(`/solicitudes/${id}`);
  return data;
};
