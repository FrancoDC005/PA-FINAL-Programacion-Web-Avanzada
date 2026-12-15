import api from "./axios";

export const listarSolicitudes = async (filtros = {}) => {
  const { data } = await api.get("/solicitudes", { params: filtros });
  return data;
};

export const obtenerSolicitud = async (codigo) => {
  const { data } = await api.get(`/solicitudes/${codigo}`);
  return data;
};

export const crearSolicitud = async (datos) => {
  const { data } = await api.post("/solicitudes", datos);
  return data;
};

export const actualizarSolicitud = async (codigo, datos) => {
  const { data } = await api.put(`/solicitudes/${codigo}`, datos);
  return data;
};

export const cambiarEstado = async (codigo, datos) => {
  const { data } = await api.patch(`/solicitudes/${codigo}/estado`, datos);
  return data;
};

export const eliminarSolicitud = async (codigo) => {
  const { data } = await api.delete(`/solicitudes/${codigo}`);
  return data;
};
