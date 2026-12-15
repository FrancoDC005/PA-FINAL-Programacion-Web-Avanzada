# Backend · Plataforma de Gestión de Solicitudes Académicas

API REST del proyecto de la evaluación integral del curso Programación Web II
(ISIL 30690). La documentación completa —arquitectura, despliegue, seguridad y
auditoría Lighthouse— está en el [`README.md`](../README.md) de la raíz.

## Puesta en marcha

```bash
npm install
cp .env.example .env     # ajustar MONGODB_URI y JWT_SECRET
npm start                # http://localhost:4000
```

Si `MONGODB_URI` no está definida, el servidor arranca con una base de datos
temporal en memoria (`mongodb-memory-server`) y carga sola los datos de
demostración, de modo que el proyecto se puede revisar sin credenciales.

## Comandos

| Comando | Descripción |
|---|---|
| `npm start` | Inicia el servidor |
| `npm run dev` | Reinicio automático al guardar (`node --watch`) |
| `npm test` | 23 pruebas automatizadas con `node:test` |
| `npm run seed` | Recarga los datos de demostración |

## Estructura

```
src/
├── app.js         Configuración de Express: Helmet, CORS, cookies, CSRF, rutas
├── server.js      Arranque del servidor (HTTP o HTTPS)
├── config/        Variables de entorno, conexión a la BD y datos de demo
├── models/        Esquemas de Mongoose (Usuario, Solicitud)
├── middleware/    Autenticación, CSRF, validación y manejo de errores
├── routes/        Rutas de auth y de solicitudes
└── utils/         JWT, logger estructurado y helpers
```

## Endpoints

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/api/health` | Público | Estado del servicio y de la base de datos |
| `GET` | `/api/csrf` | Público | Token CSRF anónimo (HMAC por hora) |
| `POST` | `/api/auth/registro` | Público | Crea una cuenta de estudiante |
| `POST` | `/api/auth/login` | Público | Devuelve token JWT y token CSRF |
| `GET` | `/api/auth/perfil` | Autenticado | Datos del usuario autenticado |
| `POST` | `/api/auth/logout` | Público | Cierra la sesión |
| `GET` | `/api/solicitudes` | Autenticado | Lista (las propias o todas, según el rol) |
| `POST` | `/api/solicitudes` | Autenticado | Crea una solicitud |
| `GET` | `/api/solicitudes/:codigo` | Propietario o administrativo | Detalle con historial |
| `PUT` | `/api/solicitudes/:codigo` | Propietario | Edita una solicitud pendiente |
| `PATCH` | `/api/solicitudes/:codigo/estado` | Administrativo | Resuelve la solicitud |
| `DELETE` | `/api/solicitudes/:codigo` | Propietario o administrativo | Elimina una solicitud pendiente |

Las peticiones que modifican datos exigen la cabecera `X-CSRF-Token`, y las
peticiones autenticadas la cabecera `Authorization: Bearer <JWT>`.

## Cuentas de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Estudiante | `estudiante@isil.edu.pe` | `Demo123` |
| Administrativo | `admin@isil.edu.pe` | `Admin123` |

Se pueden deshabilitar con `SEMBRAR_DATOS=false`.
