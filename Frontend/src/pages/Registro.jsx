
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Registro() {
  const navigate = useNavigate();
  const { registro } = useAuth();

  const [formulario, setFormulario] = useState({
    nombre: "",
    email: "",
    password: ""
  });

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleChange = (e) => {
    setFormulario({
      ...formulario,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setCargando(true);

    try {
      await registro(formulario);
      navigate("/");
    } catch (error) {
      setError(
        error.response?.data?.mensaje ||
        error.response?.data?.error ||
        "No se pudo registrar el usuario."
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-container">
      <form className="login-form" onSubmit={handleSubmit}>
        <h1>Crear cuenta</h1>
        <p>Regístrate como estudiante</p>

        <label>Nombre completo</label>
        <input
          name="nombre"
          value={formulario.nombre}
          onChange={handleChange}
          placeholder="Tu nombre"
          minLength={3}
          required
        />

        <label>Correo electrónico</label>
        <input
          type="email"
          name="email"
          value={formulario.email}
          onChange={handleChange}
          placeholder="correo@ejemplo.com"
          required
        />

        <label>Contraseña</label>
        <input
          type="password"
          name="password"
          value={formulario.password}
          onChange={handleChange}
          placeholder="Mínimo 6 caracteres"
          minLength={6}
          required
        />

        {error && <p className="login-error">{error}</p>}

        <button type="submit" disabled={cargando}>
          {cargando ? "Registrando..." : "Crear cuenta"}
        </button>

        <p>
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </form>
    </div>
  );
}

export default Registro;
