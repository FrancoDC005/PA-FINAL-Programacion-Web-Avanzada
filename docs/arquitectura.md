# Arquitectura de la solución

## 1. Diagrama general

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        NAVEGADOR (usuario final)                          │
│                                                                          │
│   Frontend: React 19 + Vite 8 (JavaScript, ES Modules)                  │
│   ┌────────────────────────────────────────────────────────────────┐     │
│   │  Routes (react-router-dom)                                    │     │
│   │   /acceso · /registro · /panel · /solicitudes · /solicitudes/  │     │
│   │   nueva · /solicitudes/:codigo · /administracion               │     │
│   ├────────────────────────────────────────────────────────────────┤     │
│   │  Contextos                                                    │     │
│   │   AuthContext      → usuario, sesión, login, logout            │     │
│   │   SolicitudContext → lista, filtros, resumen por estado       │     │
│   ├────────────────────────────────────────────────────────────────┤     │
│   │  Capa de datos                                                │     │
│   │   api/axios.js      → interceptores: JWT + X-CSRF-Token       │     │
│   │   api/authService   → registro, login, perfil, csrf           │     │
│   │   api/solicitudesService → CRUD de solicitudes                │     │
│   │   utils/sanitizar.js → DOMPurify (defensa XSS en cliente)      │     │
│   └────────────────────────────────────────────────────────────────┘     │
│                                                                          │
│   Almacenamiento local: sessionStorage (token JWT)                        │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │  HTTPS
                               │  cabecera Authorization: Bearer <JWT>
                               │  cabecera X-CSRF-Token: <secreto firmado>
                               ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                    BACKEND · Express 5 (Node.js, ESM)                    │
│                          desplegado en Render                           │
│                                                                          │
│   Middlewares (en orden de ejecución)                                    │
│   ┌────────────────────────────────────────────────────────────────┐     │
│   │ helmet()          → CSP, X-Frame-Options, nosniff, HSTS       │     │
│   │ cors()            → orígenes permitidos + credentials: true   │     │
│   │ compression()     → gzip de las respuestas                     │     │
│   │ express.json()    → cuerpo limitado a 100 kB                  │     │
│   │ cookieParser()    → lectura de cookies                        │     │
│   │ rateLimit()       → 300 peticiones / IP / 15 min              │     │
│   │ registrarPeticion → log JSON con método, ruta, estado, ms     │     │
│   │ emitirTokenCsrf   → token anónimo para registro y login       │     │
│   │ verificarTokenCsrf→ validación del token en cada escritura   │     │
│   └────────────────────────────────────────────────────────────────┘     │
│                                                                          │
│   Rutas                                                                  │
│   ┌────────────────────────────────────────────────────────────────┐     │
│   │ GET    /api/health          → estado del servicio y la BD      │     │
│   │ GET    /api/csrf            → token CSRF anónimo (HMAC/hora)   │     │
│   │ POST   /api/auth/registro   → crea cuenta de estudiante       │     │
│   │ POST   /api/auth/login      → devuelve JWT + csrfToken        │     │
│   │ GET    /api/auth/perfil     → datos del usuario autenticado   │     │
│   │ POST   /api/auth/logout     → cierra la sesión                │     │
│   │ GET    /api/solicitudes     → lista (propia / todas)          │     │
│   │ POST   /api/solicitudes     → crea solicitud                  │     │
│   │ GET    /api/solicitudes/:codigo → detalle con historial       │     │
│   │ PUT    /api/solicitudes/:codigo → edita (solo pendiente)       │     │
│   │ PATCH  /api/solicitudes/:codigo/estado → resuelve (admin)     │     │
│   │ DELETE /api/solicitudes/:codigo → elimina (solo pendiente)     │     │
│   └────────────────────────────────────────────────────────────────┘     │
│                                                                          │
│   Modelos (Mongoose)                                                     │
│   ┌──────────────────────────────┐  ┌────────────────────────────────┐   │
│   │ Usuario                      │  │ Solicitud                      │   │
│   │  nombre, email (único)       │  │  codigo (SOL-2026-001)         │   │
│   │  password (bcrypt, oculto)   │  │  tipo, asunto, descripcion     │   │
│   │  rol, activo, timestamps     │  │  estado, respuesta             │   │
│   └──────────────────────────────┘  │  estudiante {id, nombre, email} │   │
│                                     │  historial[]                    │   │
│                                     └────────────────────────────────┘   │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │  MONGODB_URI (TLS)
                               ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                      MongoDB Atlas · clúster M0 (AWS)                    │
│                                                                          │
│   Colección "usuarios"      │  Colección "solicitudes"                 │
│    _id, nombre, email,       │   _id, codigo (índice único),          │
│    password (hash bcrypt),    │   tipo, asunto, descripcion,            │
│    rol, activo,              │   estado (índice), respuesta,           │
│    createdAt, updatedAt      │   estudiante{id,nombre,email},          │
│                              │   historial[], createdAt, updatedAt     │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Flujo de una solicitud completa

```
1. El usuario abre /solicitudes/nueva
        │
2. Frontend obtiene el token CSRF anónimo
   GET /api/csrf ────────────────────────────────►  Backend
        │◄────────────────────────────────────────  { csrfToken }
        │
3. El usuario completa y envía el formulario
   POST /api/solicitudes
   Headers: Authorization: Bearer <JWT>
            X-CSRF-Token: <csrfToken>
        │
4. Middlewares: helmet → cors → rate limit → logger → CSRF → autenticación
        │
5. express-validator: trim + escape + longitud
        │
6. Controlador: genera el código SOL-2026-00X y guarda el documento
        │
7. MongoDB Atlas persiste la solicitud con su historial inicial
        │
8. Respuesta 201 { solicitud }
        │
9. El frontend navega a /solicitudes/:codigo y muestra el expediente
```

## 3. Flujo de resolución administrativa

```
1. El administrativo entra a /administracion
        │
2. Se listan todas las solicitudes (el backend omite el filtro por titular)
        │
3. El administrativo elige un estado y escribe la respuesta
        │
4. PATCH /api/solicitudes/:codigo/estado
   Headers: Authorization: Bearer <JWT>  (rol: administrativo)
            X-CSRF-Token: <csrfToken>
        │
5. requiresRole("administrativo") → 403 si el rol no corresponde
        │
6. Se actualizan estado, respuesta e historial (con fecha y responsable)
        │
7. Respuesta 200 { solicitud }  →  el frontend recarga la lista
```

## 4. Modelo de datos

### Usuario

| Campo | Tipo | Notas |
|---|---|---|
| `nombre` | String | 3 a 80 caracteres, obligatorio |
| `email` | String | Único, en minúsculas, con validación de formato |
| `password` | String | Hash bcrypt, excluido de las consultas (`select: false`) |
| `rol` | String | `estudiante` o `administrativo` |
| `activo` | Boolean | Permite desactivar cuentas sin borrarlas |
| `createdAt` / `updatedAt` | Date | Automáticos de Mongoose |

### Solicitud

| Campo | Tipo | Notas |
|---|---|---|
| `codigo` | String | Único e indexado. Formato `SOL-<año>-<número>` |
| `tipo` | String | `certificado`, `matricula`, `constancia`, `recurso`, `otro` |
| `asunto` | String | 4 a 140 caracteres |
| `descripcion` | String | 10 a 2000 caracteres |
| `estado` | String | `pendiente`, `en_proceso`, `aprobada`, `rechazada` (indexado) |
| `respuesta` | String | Texto del área administrativa, hasta 1000 caracteres |
| `estudiante` | Object | `{ id, nombre, email }` — desnormalizado para evitar un JOIN |
| `historial` | Array | `{ estado, respuesta, fecha, por }` — auditoría de cambios |
| `createdAt` / `updatedAt` | Date | Automáticos |

> El campo `estudiante` guarda una copia del nombre y del correo además del
> `id` referenciado. Es una desnormalización deliberada: el listado y el
> detalle se resuelven con una sola consulta y no requierenpopulate, a
> costa de perder consistencia si el usuario cambia su nombre. El `id` es la
> referencia real y la que se usa para autorizar.

### Índices

| Colección | Índice | Motivo |
|---|---|---|
| `usuarios` | `email` (único) | Evitar cuentas duplicadas y acelerar el login |
| `solicitudes` | `codigo` (único) | Búsqueda directa por código |
| `solicitudes` | `estado` | Filtro por estado en el panel administrativo |
| `solicitudes` | `estudiante.id` | Listar las solicitudes del estudiante |
| `solicitudes` | `{ estado: 1, createdAt: -1 }` | Índice compuesto del filtro por estado y fecha |

---

## 5. Variables de entorno

### Backend (`Backend/.env`)

| Variable | ¿Obligatoria? | Para qué sirve |
|---|:---:|---|
| `PORT` | No | Puerto del servidor; Render lo asigna |
| `NODE_ENV` | Sí en producción | `production` activa HSTS y endurece las cookies |
| `MONGODB_URI` | No en local | Cadena de conexión de Atlas. Si falta, se usa una base en memoria |
| `MONGODB_DB_NAME` | No | Nombre de la base: `solicitudes_academicas` |
| `JWT_SECRET` | **Sí en producción** | Clave de firma del JWT. 48 bytes aleatorios |
| `JWT_EXPIRES_IN` | No | Vigencia del token: `2h` |
| `BCRYPT_SALT_ROUNDS` | No | Rondas de derivación: 10 |
| `FRONTEND_URL` | **Sí en producción** | Origen principal permitido por CORS |
| `CORS_ORIGINS` | No | Lista de orígenes permitidos, separados por coma |
| `COOKIE_SECURE` | Sí en producción | Marca las cookies como `Secure` (requiere HTTPS) |
| `COOKIE_SAME_SITE` | No | `lax` (valor por defecto) |
| `SSL_KEY_PATH` / `SSL_CERT_PATH` | No | Certificados propios si el servidor termina el TLS |
| `FORCE_HTTPS` | No | Redirigir HTTP a HTTPS |
| `LOG_LEVEL` | No | `error`, `warn`, `info`, `debug` |
| `RATE_LIMIT_MAX` | No | Peticiones por IP cada 15 minutos: 300 |
| `AUTH_RATE_LIMIT_MAX` | No | Intentos de login cada 15 minutos: 20 |
| `SEMBRAR_DATOS` | No | `false` desactiva la carga automática de datos demo |

### Frontend (`Frontend/.env`)

| Variable | ¿Obligatoria? | Para qué sirve |
|---|:---:|---|
| `VITE_API_URL` | **Sí** | URL base de la API. Debe terminar en `/api` |
| `VITE_ENTORNO` | No | `production` en producción |
| `VITE_HABILITAR_LOGS` | No | `false` desactiva los logs en la consola |
| `VITE_NOMBRE_PROYECTO` | No | Nombre visible en la interfaz |

> Vite solo expone al navegador las variables que empiezan por `VITE_`. Las
> credenciales nunca deben llevar ese prefijo: irían incrustadas en el
> bundle. Esa es la razón por la que `JWT_SECRET` y `MONGODB_URI` viven
> únicamente en el backend.

---

## 6. Decisiones de diseño de la interfaz

La interfaz se organiza con la metáfora del **expediente académico**: una
plataforma institucional donde cada trámite es un documento con código, folio
y sello de estado.

| Decisión | Aplicación |
|---|---|
| Paleta | Rojo institucional `#b3282d` para las acciones del usuario y los estados que requieren atención; azul tinta `#0e1726` para la estructura; papel cálido `#f4f1ea` de fondo |
| Tipografía | Bricolage Grotesque Variable para los titulares (carácter editorial) e IBM Plex Sans Variable para el texto; IBM Plex Mono para códigos y etiquetas |
| Distintivos de estado | Distintivos con forma de etiqueta y filete de color a la izquierda de cada fila: ámbar (pendiente), tinta (en proceso), verde (aprobada), rojo (rechazada) |
| Formato de fecha | Fecha larga en español, que es la convención administrativa local |
| Accesibilidad | Contraste verificado por Lighthouse (100/100), foco visible, etiquetas asociadas a cada campo, `aria-live` en los estados de carga y respeta `prefers-reduced-motion` |
| Responsive | La columna del arte se oculta por debajo de 900 px; la tabla administrativa pasa a una columna; la navegación se desplaza horizontalmente en móvil |
| Imágenes | Fondo de código en la pantalla de acceso y fotografía del equipo en el material del proyecto |

El criterio de diseño fue evitar el aspecto de plantilla: en lugar de tarjetas
idénticas con sombras suaves, se usa una retícula de líneas, distintivos con
filete de color y una jerarquía tipográfica marcada.
