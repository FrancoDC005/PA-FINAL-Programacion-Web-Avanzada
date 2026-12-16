# Plataforma de Gestión de Solicitudes Académicas

**Evaluación Integral · Programación Web II · ISIL 30690**

Plataforma web full-stack para registrar y dar seguimiento a los trámites
académicos de una comunidad educativa: el estudiante presenta su solicitud,
la oficina de registros la revisa y cambia su estado, y el historial completo
queda disponible en la base de datos remota.

---

## 1. Integrantes

| Integrante | Rol en el proyecto | Participación |
|---|---|---|
| Franco Andrés Díaz Carreal | Frontend React + JWT | Interceptor de Axios con renovación de token CSRF, contexts de sesión y de solicitudes, componentes de interfaz, sistema de diseño y maquetación responsive |
| Rodrigo Adrian Salas Sandoval | Backend Express + despliegue en la nube | Modelos de Mongoose, rutas de la API, autenticación y autorización, despliegue en Render con MongoDB Atlas y configuración de CORS |
| Ángel Fernando Reyes Moreno | Seguridad, pruebas y documentación | Helmet.js, protección CSRF, validación y sanitización XSS, suite de pruebas automatizadas, auditoría Lighthouse y documentación del proyecto |

*(Los nombres y roles se completan con los integrantes definitivos del equipo
antes de la entrega.)*

---

## 2. Objetivo

Demostrar el despliegue de una aplicación web completa en la nube integrando
los contenidos de las sesiones 13, 14 y 15 del curso:

- **Sesión 13 — Preparación para producción:** variables de entorno, logs
  estructurados, monitoreo global de errores y empaquetado optimizado con Vite.
- **Sesión 14 — Despliegue en la nube:** frontend en Vercel, backend en Render
  y persistencia en MongoDB Atlas.
- **Sesión 15 — Seguridad y buenas prácticas:** HTTPS, protección contra XSS y
  CSRF, Helmet.js y auditoría con Lighthouse.

La solución debe quedar operativa en un entorno remoto, con la comunicación
entre frontend, backend y base de datos verificada, y con un reporte de
auditoría que sustente el estado final del proyecto.

---

## 3. Arquitectura de la solución

```
┌─────────────────────┐        HTTPS / CORS         ┌──────────────────────┐
│   Frontend          │  ─────────────────────────▶  │   Backend            │
│   React 19 + Vite   │  ◀─────────────────────────  │   Express 5 (ESM)    │
│   Vercel            │      JSON + cabecera         │   Render              │
│                     │      X-CSRF-Token            │                       │
│  - sessionStorage   │                              │  - Helmet.js         │
│    (token JWT)      │                              │  - express-validator │
│  - CSRF en memoria  │                              │  - JWT (HS256)       │
└─────────────────────┘                              │  - express-rate-limit│
                                                     └──────────┬───────────┘
                                                                │
                                                                │ MONGODB_URI
                                                                │ (TLS)
                                                     ┌──────────▼───────────┐
                                                     │   MongoDB Atlas      │
                                                     │   M0 Free            │
                                                     │   usuarios           │
                                                     │   solicitudes        │
                                                     └──────────────────────┘
```

**Decisiones técnicas y su justificación**

| Decisión | Justificación |
|---|---|
| Frontend en Vercel | Detección automática de Vite, CDN global y certificado SSL sin configuración, según la sesión 14. |
| Backend en Render | Plan gratuito con Web Service, despliegue automático desde GitHub, logs en tiempo real y HTTPS incluido, según la sesión 14. |
| MongoDB Atlas | Base de datos NoSQL remota; el clúster M0 gratuito es suficiente para el volumen del proyecto. `MONGODB_URI` se inyecta por variable de entorno y nunca se versiona. |
| Token CSRF firmado dentro del JWT | El frontend (Vercel) y el backend (Render) están en dominios distintos, donde los navegadores bloquean las cookies de terceros. Un esquema basado solo en cookie + cabecera fallaría en producción; el token firmado dentro del JWT es verificable sin estado compartido en el servidor. |
| Contraseñas con `bcryptjs` | Derivación con sal aleatoria por usuario; el hash nunca se devuelve en ninguna respuesta de la API. |
| Sesión en `sessionStorage` | El token desaparece al cerrar la pestaña, reduciendo la ventana de exposición ante XSS frente a `localStorage`. |
| Vite en lugar de Webpack | Vite es el estándar actual del ecosistema React y ya resuelve minificación, *tree shaking* y *code splitting* en el build de producción. |
| Sin macros ni herramientas propietarias | Todo el proyecto se ejecuta con `npm` en dos carpetas, sin configuración adicional. |

---

## 4. Estructura del repositorio

```
.
├── Backend/                    API REST (Express 5, ESM)
│   ├── src/
│   │   ├── app.js              Configuración de Express: Helmet, CORS,
│   │   │                        rate limit, cookies, CSRF y rutas
│   │   ├── server.js           Arranque del servidor (HTTP o HTTPS)
│   │   ├── config/
│   │   │   ├── config.js       Lectura y validación de variables de entorno
│   │   │   ├── database.js     Conexión a MongoDB Atlas o base en memoria
│   │   │   └── datosDemo.js    Datos de demostración
│   │   ├── models/             Esquemas de Mongoose (Usuario, Solicitud)
│   │   ├── middleware/         Autenticación, CSRF, validación y errores
│   │   ├── routes/             Rutas de auth y de solicitudes
│   │   └── utils/              JWT, logger y helpers
│   ├── scripts/semilla.js      Carga de datos de demostración
│   ├── tests/api.test.js       23 pruebas automatizadas
│   └── .env.example            Plantilla de variables de entorno
├── Frontend/                   Interfaz (React 19 + Vite)
│   ├── src/
│   │   ├── api/                Cliente Axios y servicios
│   │   ├── components/         Cabecera, pie, rutas protegidas
│   │   ├── config/             Configuración leída del entorno
│   │   ├── context/            AuthContext y SolicitudContext
│   │   ├── pages/              Acceso, panel, listado, detalle, administración
│   │   ├── utils/              Logger y sanitización con DOMPurify
│   │   ├── App.jsx             Rutas de la aplicación
│   │   └── index.css           Sistema de diseño
│   ├── public/img/             Imágenes de fondo del proyecto
│   └── .env.example            Plantilla de variables de entorno
├── docs/                       Documentación de despliegue, seguridad y auditoría
└── README.md                   Este documento
```

---

## 5. Cómo ejecutar el proyecto

### Requisitos

- Node.js 20 o superior
- npm 10 o superior
- MongoDB Atlas (opcional en local: si no se define `MONGODB_URI`, el backend
  arranca con una base de datos temporal en memoria)

### 5.1 Backend

```bash
cd Backend
npm install
cp .env.example .env        # ajustar MONGODB_URI y JWT_SECRET
npm start                   # http://localhost:4000
```

Comprobación de que el servicio está en pie:

```bash
curl http://localhost:4000/api/health
# {"mensaje":"API funcionando","estado":"ok",...}
```

Otros comandos:

```bash
npm run dev     # reinicio automático al guardar
npm test        # 23 pruebas automatizadas
npm run seed    # recarga los datos de demostración
```

### 5.2 Frontend

```bash
cd Frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:4000/api
npm run dev                 # http://localhost:5173
```

### 5.3 Cuentas de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Estudiante | `estudiante@isil.edu.pe` | `Demo123` |
| Administrativo | `admin@isil.edu.pe` | `Admin123` |

Son cuentas de demostración, no credenciales de producción. El backend las carga
automáticamente cuando la base de datos está vacía (se desactiva con
`SEMBRAR_DATOS=false`).

### 5.4 Endpoint principal

`GET /api/health` responde sin autenticación y sirve como *health check* para
Render.

---

## 6. Despliegue en la nube

La guía paso a paso, con las variables de entorno de cada plataforma, está en
[`docs/despliegue.md`](docs/despliegue.md). Resumen:

| Componente | Plataforma | Variable de entorno indispensable |
|---|---|---|
| Frontend | Vercel | `VITE_API_URL` = URL pública del backend |
| Backend | Render | `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, `NODE_ENV=production`, `COOKIE_SECURE=true` |
| Base de datos | MongoDB Atlas | Cadena de conexión del clúster y lista de IPs permitidas |

En Atlas hay que agregar la IP de salida de Render a la lista de acceso de red
del clúster, o activar `0.0.0.0/0` únicamente mientras se configura.

---

## 7. Seguridad de la aplicación

### HTTPS y certificados SSL

Vercel y Render terminan TLS en su borde y cifran el tráfico hacia el origen,
por lo que el sitio se sirve con HTTPS y el candado de seguridad sin
configuración adicional. El backend admite además HTTPS nativo: basta con
definir `SSL_KEY_PATH` y `SSL_CERT_PATH` para que arranque con el módulo
`https` de Node, y `FORCE_HTTPS=true` para redirigir todo el tráfico HTTP.

### Helmet.js

Una sola línea activa el conjunto completo de cabeceras de seguridad:

- `Content-Security-Policy` — controla qué recursos puede cargar el navegador.
- `X-Frame-Options` — previene el clickjacking.
- `X-Content-Type-Options: nosniff` — evita que el navegador adivine el tipo MIME.
- `Strict-Transport-Security` — fuerza HTTPS (activo en producción).
- `Referrer-Policy`, `X-DNS-Prefetch-Control` y ocultamiento de `X-Powered-By`.

### XSS

Defensa en tres capas:

1. **En el servidor:** `express-validator` aplica `.trim()` y `.escape()` a
   todos los campos de texto, de modo que `<script>` se guarda como
   `&lt;script&gt;` y nunca se ejecuta al recuperarlo de la base de datos.
2. **En el cliente:** React escapa por defecto el contenido renderizado como
   texto. Cuando un contenido puede traer HTML, pasa por **DOMPurify**
   (`src/utils/sanitizar.js`), que elimina el JavaScript ejecutable y conserva
   solo las etiquetas permitidas.
3. **En el uso de la API:** no se usa `dangerouslySetInnerHTML` en ningún punto
   del proyecto.

### CSRF

El token CSRF viaja **dentro del propio JWT**:

1. Al iniciar sesión, el servidor genera un secreto aleatorio de 32 bytes y lo
   firma dentro del token.
2. El frontend lo replica en la cabecera `X-CSRF-Token` de cada petición que
   modifica datos (`POST`, `PUT`, `PATCH`, `DELETE`).
3. El backend extrae el secreto del JWT verificado y lo compara con la cabecera
   en tiempo constante (`crypto.timingSafeEqual`).

Un sitio malicioso puede provocar que el navegador envíe la petición, pero no
puede leer la respuesta ni conocer el contenido firmado del JWT de la víctima,
por lo que nunca consigue construir una cabecera válida: la petición se
rechaza con `403`. Para el registro y el inicio de sesión, que son anónimos, se
usa un token HMAC firmado por hora y disponible en `GET /api/csrf`.

### Otras medidas

- `express-rate-limit` limita las peticiones globales y, de forma más estricta,
  los intentos de autenticación, lo que frena ataques de fuerza bruta.
- Cookies de sesión `httpOnly` y `SameSite`, con `Secure` activo en producción.
- CORS restringido a los orígenes declarados en `FRONTEND_URL`.
- Contraseñas con `bcryptjs` y sal por usuario; el hash se excluye con
  `select: false` y jamás sale de la base de datos.
- Mensaje de error idéntico para correo inexistente y contraseña incorrecta, para
  no revelar qué cuentas existen.
- Autorización por rol en cada ruta: un estudiante solo accede a sus propias
  solicitudes y no puede cambiar estados.

---

## 8. Auditoría con Lighthouse

El reporte completo, con las puntuaciones obtenidas y el plan de mejora, está
en [`docs/lighthouse.md`](docs/lighthouse.md).

Para reproducir la auditoría:

```bash
npm install -g lighthouse
lighthouse https://tu-frontend.vercel.app --view
lighthouse https://tu-frontend.vercel.app --only-categories=best-practices --view
```

---

## 9. Pruebas

Las 23 pruebas automatizadas del backend cubren los casos críticos:

- La API responde y reporta el estado de la base de datos.
- Helmet oculta `X-Powered-By` y activa las cabeceras de seguridad.
- El registro crea la cuenta y devuelve token; los datos inválidos se rechazan
  con `422` y los correos duplicados con `409`.
- El login válido devuelve token, cookie `httpOnly` y token CSRF; la contraseña
  incorrecta devuelve `401`.
- Una petición sin token CSRF o con un CSRF incorrecto se rechaza con `403`.
- El script escapado se guarda como texto inerte, no como HTML ejecutable.
- Un estudiante solo ve sus propias solicitudes y no puede cambiar estados.
- El administrativo ve todas, filtra por estado y registra el historial.

```bash
cd Backend
npm test
```

Comprobación manual del flujo completo:

```bash
# 1. Login
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: <token de GET /api/csrf>" \
  -d '{"email":"admin@isil.edu.pe","password":"Admin123"}'

# 2. Crear una solicitud con el token devuelto
curl -X POST http://localhost:4000/api/solicitudes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JWT>" \
  -H "X-CSRF-Token: <csrfToken>" \
  -d '{"tipo":"certificado","asunto":"Certificado de matricula","descripcion":"Solicito el certificado de matricula del ciclo 2026-1."}'
```

---

## 10. Evidencias

| Evidencia | Ubicación |
|---|---|
| Capturas de la interfaz | `docs/evidencias/` |
| Reporte de Lighthouse | `docs/lighthouse.md` |
| Pruebas automatizadas | `Backend/tests/api.test.js` |
| Guía de despliegue | `docs/despliegue.md` |
| Guía de seguridad | `docs/seguridad.md` |
| Diagramas de arquitectura | `docs/arquitectura.md` |

---

## 11. Conclusiones

- **El despliegue en la nube es viable y comprobable.** Frontend, backend y base
  de datos se despliegan en tres servicios independientes y se comunican por
  HTTP/HTTPS con CORS configurado. La URL del backend se inyecta al frontend
  por variable de entorno, de modo que el mismo código sirve para desarrollo
  y para producción.
- **La seguridad se aplicó en profundidad, no en la superficie.** Helmet,
  CSRF firmado en el JWT, escapado de entrada, sanitización con DOMPurify,
  cookies `httpOnly`, límites de peticiones y autorización por rol. La prueba
  automatizada que comprueba que `<script>alert(1)</script>` se guarda
  inerte es la evidencia más directa de que la defensa funciona.
- **El esquema CSRF necesitó ajustarse a la arquitectura real.** La solución
  inicial con cookie + cabecera no hubiera funcionado entre Vercel y Render,
  donde los navegadores bloquean las cookies de terceros. Firmar el token
  dentro del JWT resolvió el problema sin estado compartido en el servidor.
- **La base de datos en memoria permite revisar el proyecto sin
  credenciales.** `mongodb-memory-server` levanta un MongoDB efímero cuando
  `MONGODB_URI` no está definida, y los datos de demostración se cargan
  solos. Con la variable definida, Atlas es el motor real y nada cambia en el
  código.
- **La auditoría de Lighthouse orienta las mejoras finales.** En la categoría
  "Mejores prácticas" los puntos dependen de la seguridad, lo que confirma que
  las medidas aplicadas son las que Lighthouse evalúa; los avisos pendientes y
  sus causas están documentados en `docs/lighthouse.md`.
- **El trabajo quedó verificado de extremo a extremo.** Las pruebas
  automatizadas cubren la lógica de negocio y de seguridad, y la revisión
  manual con navegador confirmó el flujo real: acceso, panel, listado con
  filtros, detalle con historial, creación de solicitudes y mesa de trabajo
  administrativa.

---

## 12. Video de exposición

**Video público de YouTube:** https://www.youtube.com/@rodrigosalas9854

> El video debe estar publicado en YouTube, ser público y permitir
> identificar la participación efectiva de cada integrante con la cámara
> prendida. La duración sugerida es de 8 a 12 minutos.

---

## 13. Licencia y créditos

Proyecto académico del curso Programación Web II (ISIL, código 30690),
período 202620. Las imágenes de fondo pertenecen al material visual del
equipo y se utilizan con fines educativos.
