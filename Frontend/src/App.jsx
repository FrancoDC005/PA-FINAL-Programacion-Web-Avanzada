
import "./App.css";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { SolicitudProvider } from "./context/SolicitudContext";

import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";

import Login from "./pages/Login";
import Registro from "./pages/Registro";
import Dashboard from "./pages/Dashboard";
import Solicitudes from "./pages/Solicitudes";
import NuevaSolicitud from "./pages/NuevaSolicitud";
import DetalleSolicitud from "./pages/DetalleSolicitud";
import EditarSolicitud from "./pages/EditarSolicitud";
import AdminDashboard from "./pages/AdminDashboard";

function LayoutPrivado() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SolicitudProvider>
          <Routes>
            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/registro"
              element={<Registro />}
            />

            <Route element={<ProtectedRoute />}>
              <Route element={<LayoutPrivado />}>
                <Route element={<ProtectedRoute roles={["estudiante"]} />}>
                  <Route
                    path="/"
                    element={<Dashboard />}
                  />

                  <Route
                    path="/solicitudes/nueva"
                    element={<NuevaSolicitud />}
                  />

                  <Route
                    path="/solicitudes/:id/editar"
                    element={<EditarSolicitud />}
                  />
                </Route>

                <Route
                  path="/solicitudes"
                  element={<Solicitudes />}
                />

                <Route
                  path="/solicitudes/:id"
                  element={<DetalleSolicitud />}
                />

                <Route element={<ProtectedRoute roles={["administrativo"]} />}>
                  <Route
                    path="/admin"
                    element={<AdminDashboard />}
                  />
                </Route>
              </Route>
            </Route>

            <Route
              path="*"
              element={<Navigate to="/login" replace />}
            />
          </Routes>
        </SolicitudProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
