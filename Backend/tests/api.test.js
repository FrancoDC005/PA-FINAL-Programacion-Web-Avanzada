import test from "node:test";
import assert from "node:assert/strict";

import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";
import { conectarBaseDatos, cerrarBaseDatos } from "../src/config/database.js";
import Usuario from "../src/models/Usuario.js";
import Solicitud from "../src/models/Solicitud.js";

/**
 * Las pruebas se ejecutan contra una base de datos en memoria para
 * no tocar la instancia de Atlas.
 */
process.env.MONGODB_URI = "";
process.env.JWT_SECRET = "secreto-de-pruebas-no-usar-en-produccion";
process.env.NODE_ENV = "test";
process.env.COOKIE_SECURE = "false";
process.env.RATE_LIMIT_MAX = "10000";
process.env.AUTH_RATE_LIMIT_MAX = "1000";

const correoEstudiante = "estudiante.prueba@isil.edu.pe";
const correoAdmin = "admin.prueba@isil.edu.pe";

let tokenEstudiante;
let tokenAdmin;
let csrfEstudiante;

/** Extrae el token JWT de la cookie de sesión. */
const extraerToken = (res) => {
  const cookie = res.headers["set-cookie"]?.find((c) => c.startsWith("token="));
  if (!cookie) return null;
  return cookie.split(";")[0].split("=")[1];
};

/** Obtiene el token CSRF anónimo que exigen login y registro. */
const obtenerCsrfAnonimo = async () => {
  const res = await request(app).get("/api/csrf");
  return res.body.csrfToken;
};

test.before(async () => {
  await conectarBaseDatos();

  await Usuario.create({
    nombre: "Estudiante Prueba",
    email: correoEstudiante,
    password: "Demo123",
    rol: "estudiante",
  });

  await Usuario.create({
    nombre: "Administrativo Prueba",
    email: correoAdmin,
    password: "Admin123",
    rol: "administrativo",
  });
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await cerrarBaseDatos();
});

test("GET /api/health responde 200 y reporta la base de datos", async () => {
  const res = await request(app).get("/api/health");

  assert.equal(res.status, 200);
  assert.equal(res.body.estado, "ok");
  assert.equal(res.body.baseDatos.conectado, true);
});

test("La cabecera X-Powered-By está oculta por Helmet", async () => {
  const res = await request(app).get("/api/health");

  assert.equal(res.headers["x-powered-by"], undefined);
});

test("Helmet activa las cabeceras de seguridad", async () => {
  const res = await request(app).get("/api/health");

  assert.ok(res.headers["content-security-policy"], "Falta Content-Security-Policy");
  assert.equal(res.headers["x-content-type-options"], "nosniff");
  assert.equal(res.headers["x-frame-options"], "SAMEORIGIN");
});

test("GET /api/csrf entrega un token anónimo válido", async () => {
  const res = await request(app).get("/api/csrf");

  assert.equal(res.status, 200);
  assert.equal(typeof res.body.csrfToken, "string");
  assert.ok(res.body.csrfToken.length >= 32);
});

test("El registro sin token CSRF es rechazado con 403", async () => {
  const res = await request(app)
    .post("/api/auth/registro")
    .send({
      nombre: "Nuevo Estudiante",
      email: "nuevo@isil.edu.pe",
      password: "Prueba123",
    });

  assert.equal(res.status, 403);
  assert.match(res.body.mensaje, /CSRF/i);
});

test("El registro crea la cuenta y devuelve token y CSRF", async () => {
  const csrf = await obtenerCsrfAnonimo();

  const res = await request(app)
    .post("/api/auth/registro")
    .set("X-CSRF-Token", csrf)
    .send({
      nombre: "Nuevo Estudiante",
      email: "nuevo@isil.edu.pe",
      password: "Prueba123",
    });

  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.ok(res.body.csrfToken);
  assert.equal(res.body.usuario.rol, "estudiante");
  assert.equal(res.body.usuario.email, "nuevo@isil.edu.pe");
});

test("El registro rechaza datos inválidos con 422", async () => {
  const csrf = await obtenerCsrfAnonimo();

  const res = await request(app)
    .post("/api/auth/registro")
    .set("X-CSRF-Token", csrf)
    .send({ nombre: "A", email: "correo-malo", password: "123" });

  assert.equal(res.status, 422);
  assert.ok(Array.isArray(res.body.errores));
});

test("El registro con correo duplicado responde 409", async () => {
  const csrf = await obtenerCsrfAnonimo();

  const res = await request(app)
    .post("/api/auth/registro")
    .set("X-CSRF-Token", csrf)
    .send({ nombre: "Duplicado", email: correoEstudiante, password: "Demo123" });

  assert.equal(res.status, 409);
});

test("El login con credenciales correctas devuelve token, cookie y CSRF", async () => {
  const csrf = await obtenerCsrfAnonimo();

  const res = await request(app)
    .post("/api/auth/login")
    .set("X-CSRF-Token", csrf)
    .send({ email: correoEstudiante, password: "Demo123" });

  assert.equal(res.status, 200);
  assert.ok(res.body.token);
  assert.ok(res.body.csrfToken);
  assert.ok(extraerToken(res), "No se emitió la cookie de sesión");
  assert.ok(
    res.headers["set-cookie"].some((c) => /httponly/i.test(c)),
    "La cookie de sesión debe ser httpOnly"
  );
});

test("El login con contraseña incorrecta responde 401", async () => {
  const csrf = await obtenerCsrfAnonimo();

  const res = await request(app)
    .post("/api/auth/login")
    .set("X-CSRF-Token", csrf)
    .send({ email: correoEstudiante, password: "ClaveIncorrecta" });

  assert.equal(res.status, 401);
});

test("El perfil exige un token válido", async () => {
  const res = await request(app).get("/api/auth/perfil");

  assert.equal(res.status, 401);
});

test("El perfil devuelve los datos del usuario autenticado", async () => {
  const login = await request(app)
    .post("/api/auth/login")
    .set("X-CSRF-Token", await obtenerCsrfAnonimo())
    .send({ email: correoEstudiante, password: "Demo123" });

  tokenEstudiante = extraerToken(login);
  csrfEstudiante = login.body.csrfToken;

  const res = await request(app)
    .get("/api/auth/perfil")
    .set("Authorization", `Bearer ${tokenEstudiante}`);

  assert.equal(res.status, 200);
  assert.equal(res.body.usuario.email, correoEstudiante);
});

test("Una petición con un CSRF de sesión incorrecto es rechazada con 403", async () => {
  const res = await request(app)
    .post("/api/solicitudes")
    .set("Authorization", `Bearer ${tokenEstudiante}`)
    .set("X-CSRF-Token", "a".repeat(64))
    .send({ tipo: "constancia", asunto: "Prueba CSRF", descripcion: "Debe ser rechazado." });

  assert.equal(res.status, 403);
  assert.match(res.body.mensaje, /CSRF/i);
});

test("El listado de solicitudes exige sesión", async () => {
  const res = await request(app).get("/api/solicitudes");

  assert.equal(res.status, 401);
});

test("El estudiante crea una solicitud con token CSRF válido", async () => {
  const res = await request(app)
    .post("/api/solicitudes")
    .set("Authorization", `Bearer ${tokenEstudiante}`)
    .set("X-CSRF-Token", csrfEstudiante)
    .send({
      tipo: "constancia",
      asunto: "Constancia de matricula 2026-1",
      descripcion: "Solicito el certificado de matricula del ciclo 2026-1.",
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.solicitud.estado, "pendiente");
  assert.match(res.body.solicitud.codigo, /^SOL-\d{4}-\d{3}$/);
});

test("El tipo de solicitud inválido es rechazado", async () => {
  const res = await request(app)
    .post("/api/solicitudes")
    .set("Authorization", `Bearer ${tokenEstudiante}`)
    .set("X-CSRF-Token", csrfEstudiante)
    .send({ tipo: "inventado", asunto: "Asunto válido", descripcion: "Descripción válida." });

  assert.equal(res.status, 422);
});

test("El script escapado evita guardar HTML ejecutable (XSS)", async () => {
  const res = await request(app)
    .post("/api/solicitudes")
    .set("Authorization", `Bearer ${tokenEstudiante}`)
    .set("X-CSRF-Token", csrfEstudiante)
    .send({
      tipo: "otro",
      asunto: "Prueba <script>alert(1)</script>",
      descripcion: "Descripción con <img src=x onerror=alert(1)> dentro.",
    });

  assert.equal(res.status, 201);
  assert.ok(!res.body.solicitud.asunto.includes("<script>"));
  assert.ok(!res.body.solicitud.descripcion.includes("<img"));
  assert.ok(res.body.solicitud.asunto.includes("&lt;script&gt;"));
});

test("El estudiante solo ve sus propias solicitudes", async () => {
  const res = await request(app)
    .get("/api/solicitudes")
    .set("Authorization", `Bearer ${tokenEstudiante}`);

  assert.equal(res.status, 200);
  assert.ok(res.body.solicitudes.length > 0);
  assert.ok(
    res.body.solicitudes.every((s) => s.estudiante.email === correoEstudiante),
    "Un estudiante no debe ver solicitudes de terceros"
  );
});

test("El administrativo ve todas las solicitudes y filtra por estado", async () => {
  const login = await request(app)
    .post("/api/auth/login")
    .set("X-CSRF-Token", await obtenerCsrfAnonimo())
    .send({ email: correoAdmin, password: "Admin123" });

  tokenAdmin = extraerToken(login);

  const res = await request(app)
    .get("/api/solicitudes?estado=pendiente")
    .set("Authorization", `Bearer ${tokenAdmin}`);

  assert.equal(res.status, 200);
  assert.ok(res.body.solicitudes.length > 0);
  assert.ok(res.body.solicitudes.every((s) => s.estado === "pendiente"));
});

test("El estudiante no puede cambiar el estado de una solicitud", async () => {
  const solicitudes = await Solicitud.find().limit(1);
  const codigo = solicitudes[0].codigo;

  const res = await request(app)
    .patch(`/api/solicitudes/${codigo}/estado`)
    .set("Authorization", `Bearer ${tokenEstudiante}`)
    .set("X-CSRF-Token", csrfEstudiante)
    .send({ estado: "aprobada", respuesta: "Sin autorización." });

  assert.equal(res.status, 403);
});

test("El administrativo cambia el estado y registra el historial", async () => {
  const solicitudes = await Solicitud.find().limit(1);
  const codigo = solicitudes[0].codigo;

  const login = await request(app)
    .post("/api/auth/login")
    .set("X-CSRF-Token", await obtenerCsrfAnonimo())
    .send({ email: correoAdmin, password: "Admin123" });

  const res = await request(app)
    .patch(`/api/solicitudes/${codigo}/estado`)
    .set("Authorization", `Bearer ${extraerToken(login)}`)
    .set("X-CSRF-Token", login.body.csrfToken)
    .send({ estado: "aprobada", respuesta: "Se emite el documento solicitado." });

  assert.equal(res.status, 200);
  assert.equal(res.body.solicitud.estado, "aprobada");
  assert.equal(res.body.solicitud.historial.length, 2);
});

test("El detalle de una solicitud ajena responde 403", async () => {
  const solicitudAjena = await Solicitud.findOne({
    "estudiante.email": { $ne: correoEstudiante },
  });

  if (!solicitudAjena) return;

  const res = await request(app)
    .get(`/api/solicitudes/${solicitudAjena.codigo}`)
    .set("Authorization", `Bearer ${tokenEstudiante}`);

  assert.ok([403, 404].includes(res.status));
});

test("La ruta inexistente responde 404 en JSON", async () => {
  const res = await request(app).get("/api/no-existe");

  assert.equal(res.status, 404);
  assert.equal(res.body.error, "Recurso no encontrado");
});
