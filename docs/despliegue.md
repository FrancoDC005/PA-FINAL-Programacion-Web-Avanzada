# Guía de despliegue en la nube

Procedimiento completo para publicar la **Plataforma de Gestión de Solicitudes
Académicas** en las tres plataformas de la sesión 14: Vercel (frontend),
Render (backend) y MongoDB Atlas (base de datos).

---

## 0. Antes de empezar

```bash
git clone https://github.com/FrancoDC005/PA-FINAL-Programacion-Web-Avanzada.git
cd PA-FINAL-Programacion-Web-Avanzada
```

El repositorio tiene dos carpetas independientes, `Backend/` y `Frontend/`.
Cada una se despliega por separado.

---

## 1. MongoDB Atlas — base de datos remota

1. Entrar a <https://www.mongodb.com/atlas> y crear una cuenta o iniciar
   sesión.
2. **Build a Database** → plan **M0 FREE**.
   - Cloud Provider: **AWS**
   - Region: **N. Virginia (us-east-1)** o la más cercana
   - Cluster Name: `Cluster0`
3. **Database Access** → *Add New Database User*:
   - Username: `admin_app`
   - Password: usar **Autogenerate Secure Password** y copiarla
   - Privileges: **Read and write to any database**
4. **Network Access** → *Add IP Address*:
   - Opción rápida: `0.0.0.0/0` con descripción `Temporal - configuracion`.
     **Debe reemplazarse por la IP de salida de Render** antes de la entrega.
   - Para obtenerla: en Render, *Settings* → *IP Address* del Web Service.
5. **Connect** → *Connect your application* → Driver **Node.js**, versión
   **5.5 or later**. Copiar la cadena de conexión:

```text
mongodb+srv://admin_app:<CONTRASEÑA>@cluster0.abc123.mongodb.net/?retryWrites=true&w=majority
```

6. **Recomendación:** usar la cadena con **SRV**, que incluye el dominio
   completo y la búsqueda de DNS. Sustituir `<CONTRASEÑA>` por la real y
   añadir el nombre de la base de datos:

```text
mongodb+srv://admin_app:TuPassword123@cluster0.abc123.mongodb.net/solicitudes_academicas?retryWrites=true&w=majority
```

> Esta cadena es una credencial. **Nunca** se sube al repositorio: se pega en
> el panel de Render como variable de entorno.

---

## 2. Render — backend (Express)

1. Entrar a <https://render.com> y registrarse con la **misma cuenta de
   GitHub** donde está el repositorio (lo recomienda la sesión 14).
2. **New +** → **Web Service** → conectar el repositorio.
3. Configuración del servicio:

| Campo | Valor |
|---|---|
| Name | `solicitudes-academicas-api` |
| Region | Ohio (US East) o el más cercano |
| Branch | `main` |
| Root Directory | `Backend` ← **importante** |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | Free |

4. **Environment Variables** (sección *Environment*):

| Clave | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | *(valor aleatorio, ver abajo)* |
| `MONGODB_URI` | `mongodb+srv://admin_app:...@cluster0.../solicitudes_academicas?retryWrites=true&w=majority` |
| `FRONTEND_URL` | `https://tu-frontend.vercel.app` |
| `CORS_ORIGINS` | `https://tu-frontend.vercel.app` |
| `COOKIE_SECURE` | `true` |
| `COOKIE_SAME_SITE` | `lax` |
| `PORT` | *(lo asigna Render; se puede dejar vacío)* |
| `LOG_LEVEL` | `info` |

Generar el secreto JWT con:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

5. **Create Web Service**. El proceso tarda entre 2 y 5 minutos:

```
Cloning repository → Installing dependencies → Starting server → Health check ✓
```

6. Render asigna una URL del tipo `https://solicitudes-academicas-api.onrender.com`.
   Comprobarla:

```bash
curl https://solicitudes-academicas-api.onrender.com/api/health
# {"mensaje":"API funcionando","estado":"ok","entorno":"production",...}
```

> **El plan gratuito se duerme tras 15 minutos de inactividad.** La primera
> carga puede tardar hasta un minuto mientras el servicio despierta. Para
> evitarlo en la exposición, se puede hacer un `curl` al *health check* unos
> minutos antes de la presentación.

---

## 3. Vercel — frontend (React + Vite)

1. Entrar a <https://vercel.com> → **Sign Up** → **Continue with GitHub** →
   autorizar el acceso a los repositorios.
2. **Add New…** → **Project** → seleccionar el repositorio.
3. Vercel detecta el framework. Verificar la configuración:

| Campo | Valor |
|---|---|
| Framework Preset | **Vite** |
| Root Directory | `Frontend` ← **importante** |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

4. **Environment Variables**:

| Clave | Valor |
|---|---|
| `VITE_API_URL` | `https://solicitudes-academicas-api.onrender.com/api` |
| `VITE_ENTORNO` | `production` |
| `VITE_HABILITAR_LOGS` | `false` |
| `VITE_NOMBRE_PROYECTO` | `Gestion de Solicitudes Academicas` |

5. **Deploy**. Tarda entre 30 segundos y 2 minutos. Vercel asigna una URL
   como `https://pa-final-programacion-web-avanzada.vercel.app`.
6. **Actualizar el backend**: volver a Render → *Environment* →
   `FRONTEND_URL` y `CORS_ORIGINS` con la URL definitiva de Vercel →
   *Save* → *Deploys* → **Redeploy**.

> El orden importa: primero se despliega el backend para obtener su URL, y
> con esa URL se configura la variable del frontend. Después se vuelve a
> Render para permitir el origen definitivo del frontend.

---

## 4. Verificación del flujo completo

Con los tres servicios en línea:

```bash
# 1. El backend responde
curl https://TU-BACKEND.onrender.com/api/health

# 2. El frontend carga
curl -I https://TU-FRONTEND.vercel.app

# 3. Login completo (token + CSRF)
curl -X POST https://TU-BACKEND.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -H "X-CSRF-Token: $(curl -s https://TU-BACKEND.onrender.com/api/csrf | sed 's/.*"csrfToken":"\([^"]*\)".*/\1/')" \
  -d '{"email":"admin@isil.edu.pe","password":"Admin123"}'

# 4. Crear una solicitud
curl -X POST https://TU-BACKEND.onrender.com/api/solicitudes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JWT>" \
  -H "X-CSRF-Token: <csrfToken>" \
  -d '{"tipo":"certificado","asunto":"Certificado de matricula","descripcion":"Solicito el certificado de matricula del ciclo 2026-1."}'
```

---

## 5. Estructura de archivos por plataforma

| Plataforma | Carpeta raíz | Comando de build | Puerto |
|---|---|---|---|
| Vercel | `Frontend` | `npm run build` | — |
| Render | `Backend` | `npm install` | el que asigne Render |
| Atlas | — | — | 27017 |

---

## 6. Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| El frontend muestra "No se pudo conectar con el servidor" | `VITE_API_URL` incorrecta o sin redespliegue | Verificar que termine en `/api` y volver a desplegar |
| El navegador bloquea la petición | CORS no incluye el origen del frontend | Añadir la URL de Vercel a `CORS_ORIGINS` en Render y redesplegar |
| `MongooseServerSelectionError` | IP de Render no está en la lista de Atlas | Añadir la IP de salida de Render en *Network Access* |
| `Error: Falta la variable de entorno JWT_SECRET` | Secreto no definido en producción | Generar y añadirlo en Render |
| El backend se duerme y la primera carga es lenta | Plan gratuito de Render | Es normal; activar el plan con tarjeta o hacer un *ping* previo |
| Error 403 en las peticiones que modifican datos | Token CSRF ausente o desactualizado | El frontend debe haber obtenido `csrfToken` en el login y enviarlo en `X-CSRF-Token` |

---

## 7. Nota sobre GitHub Actions

La introducción a CI/CD con GitHub Actions figura como **opcional** en el
sílabo y no otorga puntaje adicional. Si se desea incluir como evidencia
complementaria, un workflow mínimo es:

```yaml
# .github/workflows/tests.yml
name: Ejecutar pruebas
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: Backend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - name: Instalar dependencias
        run: npm install
      - name: Ejecutar pruebas
        run: npm test
```
