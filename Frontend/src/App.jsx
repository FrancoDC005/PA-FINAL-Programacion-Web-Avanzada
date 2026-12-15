import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { SolicitudProvider } from "./context/SolicitudContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Cabecera from "./components/Cabecera";
import Pie from "./components/Pie";

import Acceso from "./pages/Acceso";
import Panel from "./pages/Panel";
import ListadoSolicitudes from "./pages/ListadoSolicitudes";
import NuevaSolicitud from "./pages/NuevaSolicitud";
import DetalleSolicitud from "./pages/DetalleSolicitud";
import PanelAdministracion from "./pages/PanelAdministracion";

/**
 * Estructura comun de las paginas con sesion iniciada:
 * cabecera, contenido y pie de pagina.
 */
const Estructura = () => (
  <div className="app">
    <Cabecera />
    <main>
      <Outlet />
    </main>
    <Pie />
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SolicitudProvider>
          <Routes>
            {/* RUTAS PÚBLICAS */}
            <Route element={<Acceso />} path="/acceso" />
            <Route element={<Acceso />} path="/registro" />

            {/* RUTAS PARA USUARIOS AUTENTICADOS */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Estructura />}>
                <Route path="/panel" element={<Panel />} />
                <Route path="/solicitudes" element={<ListadoSolicitudes />} />
                <Route path="/solicitudes/nueva" element={<NuevaSolicitud />} />
                <Route path="/solicitudes/:codigo" element={<DetalleSolicitud />} />
                <Route path="/" element={<Navigate to="/panel" replace />} />
              </Route>
            </Route>

            {/* RUTA EXCLUSIVA PARA ADMINISTRADORES */}
            <Route element={<ProtectedRoute roles={["administrativo"]} />}>
              <Route element={<Estructura />}>
                <Route path="/administracion" element={<PanelAdministracion />} />
                <Route path="/solicitudes" element={<ListadoSolicitudes />} />
                <Route path="/solicitudes/:codigo" element={<DetalleSolicitud />} />
                <Route path="/" element={<Navigate to="/administracion" replace />} />
              </Route>
            </Route>

            {/* RUTA NO ENCONTRADA */}
            <Route path="*" element={<Navigate to="/acceso" replace />} />
          </Routes>
        </SolicitudProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
