
import "./App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { SolicitudProvider } from "./context/SolicitudContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Registro from "./pages/Registro";

// Panel provisional del estudiante
function Dashboard() {
  return (
    <div>
      <h1>Panel principal del estudiante</h1>
      <p>Bienvenido al sistema de Gestión Académica.</p>
    </div>
  );
}

// Panel provisional del administrador
function AdminDashboard() {
  return (
    <div>
      <h1>Panel administrativo</h1>
      <p>Bienvenido al panel de administración.</p>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SolicitudProvider>
          <Routes>

            {/* RUTAS PÚBLICAS */}
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />

            {/* RUTAS PARA USUARIOS AUTENTICADOS */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<Dashboard />} />
            </Route>

            {/* RUTA EXCLUSIVA PARA ADMINISTRADORES */}
            <Route
              element={
                <ProtectedRoute roles={["administrativo"]} />
              }
            >
              <Route path="/admin" element={<AdminDashboard />} />
            </Route>

            {/* RUTA NO ENCONTRADA */}
            <Route path="*" element={<Navigate to="/login" replace />} />

          </Routes>
        </SolicitudProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
