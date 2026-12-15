# Frontend · Plataforma de Gestión de Solicitudes Académicas

Interfaz de la evaluación integral del curso Programación Web II (ISIL 30690).
La documentación completa del proyecto —arquitectura, despliegue, seguridad y
auditoría Lighthouse— está en el [`README.md`](../README.md) de la raíz.

## Puesta en marcha

```bash
npm install
cp .env.example .env     # ajustar VITE_API_URL
npm run dev              # http://localhost:5173
```

El backend debe estar en ejecución (por defecto en `http://localhost:4000`).
Si no se define `VITE_API_URL`, la interfaz usa ese valor.

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Compila el bundle de producción en `dist/` |
| `npm run preview` | Sirve el build de producción en el puerto 4173 |
| `npm run lint` | Revisa el código con ESLint |

## Estructura

```
src/
├── api/         Cliente Axios (JWT + X-CSRF-Token) y servicios
├── assets/      Declaraciones de las tipografías
├── components/  Cabecera, pie de página y rutas protegidas
├── config/      Configuración leída de las variables de entorno
├── context/     AuthContext (sesión) y SolicitudContext (datos)
├── pages/       Acceso, panel, listado, detalle y administración
├── utils/       Logger y sanitización con DOMPurify
├── App.jsx      Rutas de la aplicación
└── index.css    Sistema de diseño
```

## Rutas

| Ruta | Acceso | Descripción |
|---|---|---|
| `/acceso` | Público | Inicio de sesión |
| `/registro` | Público | Creación de cuenta de estudiante |
| `/panel` | Estudiante | Resumen y últimos expedientes |
| `/solicitudes` | Autenticado | Listado con filtros por tipo, estado y texto |
| `/solicitudes/nueva` | Autenticado | Formulario de presentación |
| `/solicitudes/:codigo` | Propietario o administrativo | Detalle con historial |
| `/administracion` | Administrativo | Mesa de trabajo para resolver expedientes |

## Cuentas de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Estudiante | `estudiante@isil.edu.pe` | `Demo123` |
| Administrativo | `admin@isil.edu.pe` | `Admin123` |

Las carga el backend automáticamente cuando la base de datos está vacía.
