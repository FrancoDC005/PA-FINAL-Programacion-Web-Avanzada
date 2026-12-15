# Seguridad de la aplicación

Este documento explica **qué riesgo ataca cada medida**, con el fragmento de
código correspondiente y la forma de verificarla. Es el soporte técnico de la
Actividad 3 de la Evaluación Integral (sesión 15).

---

## 1. HTTPS y certificados SSL

### Qué riesgo atiende

Sin HTTPS, el tráfico viaja en texto plano: cualquier intermediario —una red
Wi‑Fi pública, un operador, un atacante con acceso al router— puede leer las
credenciales y modificar las respuestas. Con HTTP también quedan expuestos los
tokens de sesión.

### Cómo se aplica

**En Vercel y Render**, el TLS se termina en el borde de la plataforma: ambas
emiten un certificado SSL válido automáticamente, sin configuración, y el
tráfico entre el navegador y el servicio viaja cifrado. El proyecto no
necesita certificados propios en la nube.

**En un servidor propio**, el backend admite HTTPS nativo. Si se definen las
variables `SSL_KEY_PATH` y `SSL_CERT_PATH`, arranca con el módulo `https` de
Node en lugar de `http`:

```js
// Backend/src/server.js
const opcionesSsl = {
  key: fs.readFileSync(config.ssl.clave),
  cert: fs.readFileSync(config.ssl.certificado),
};

const servidor = https.createServer(opcionesSsl, app);
```

Para obtener un certificado gratuito, se usa **Let's Encrypt** con Certbot:

```bash
sudo certbot certonly --standalone -d tu-dominio.com
# Los archivos resultantes se referencian en SSL_KEY_PATH y SSL_CERT_PATH
```

La renovación automática cada 90 días la gestiona el propio Certbot.

### Redirección de HTTP a HTTPS

Cuando el servidor gestiona el TLS, se redirige todo el tráfico insecure:

```js
// Backend/src/app.js
if (config.ssl.forzarHttps) {
  app.use((req, res, next) => {
    if (req.secure || req.get("x-forwarded-proto") === "https") return next();

    return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
  });
}
```

El backend confía en `x-forwarded-proto` (`app.set("trust proxy", 1)`), que es
la cabecera que las plataformas de nube añaden cuando terminan TLS en su borde.

### Cómo se verifica

```bash
curl -I https://TU-BACKEND.onrender.com/api/health
# HTTP/2 200
# strict-transport-security: max-age=15552000; includeSubDomains; preload
```

En Lighthouse, la auditoría `is-on-https` aparece en verde.

---

## 2. Helmet.js

### Qué riesgo ataca

Helmet configura las cabeceras HTTP que los navegadores modernos usan para
aplicar sus propias defensas. Sin ellas, la aplicación queda expuesta a
clickjacking, a la interpretación incorrecta de tipos MIME y a la falta de
cifrado forzado.

### Cómo se aplica

Una sola línea activa el conjunto completo de protecciones:

```js
// Backend/src/app.js
import helmet from "helmet";

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        fontSrc: ["'self'", "https:", "data:"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", "data:", "https:"],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
      },
    },
    hsts: config.esProduccion
      ? { maxAge: 15552000, includeSubDomains: true, preload: true }
      : false,
  })
);
```

### Qué activa cada cabecera

| Cabecera | Riesgo que previene |
|---|---|
| `Content-Security-Policy` | Que el navegador cargue scripts o recursos desde orígenes no autorizados. `script-src 'self'` impide la ejecución de JavaScript inyectado, que es el núcleo de XSS. |
| `X-Frame-Options: SAMEORIGIN` | **Clickjacking**: que la aplicación se incruste en un iframe de un sitio malicioso para que el usuario haga clic sin advertirlo. |
| `X-Content-Type-Options: nosniff` | Que el navegador "adivine" el tipo MIME de un archivo y lo interprete como ejecutable. |
| `Strict-Transport-Security` | Que el navegador acepte HTTP en visitas posteriores y downgrade la conexión. |
| `Referrer-Policy` | Que la URL de la aplicación (que puede contener identificadores) viaje a terceros en la cabecera `Referer`. |
| `X-DNS-Prefetch-Control: off` | Que se resuelvan DNS de dominios speculativamente en提前 de forma que filtren información. |
| Ocultar `X-Powered-By` | Que se revele que el backend usa Express, ayudando al atacante a elegir su exploit. |

### Cómo se verifica

```bash
curl -I https://TU-BACKEND.onrender.com/api/health
```

Y con la prueba automatizada correspondiente:

```js
test("Helmet activa las cabeceras de seguridad", async () => {
  const res = await request(app).get("/api/health");

  assert.ok(res.headers["content-security-policy"]);
  assert.equal(res.headers["x-content-type-options"], "nosniff");
  assert.equal(res.headers["x-frame-options"], "SAMEORIGIN");
});
```

---

## 3. XSS (Cross-Site Scripting)

### Qué riesgo ataca

Un atacante inyecta código JavaScript en un campo que la aplicación guarda y
muestra a otros usuarios. El script se ejecuta en el navegador de la víctima
con su sesión activa: puede robar cookies, leer datos de la sesión o enviar
peticiones en su nombre.

Hay tres variantes: **reflejado** (el código viene de la URL o de un
formulario y se refleja de inmediato), **almacenado** (se guarda en la base de
datos y afecta a todos los que ven ese contenido) y **basado en el DOM** (se
manipula el árbol de la página en el cliente).

### Cómo se aplica — defensa en tres capas

**Capa 1 · En el servidor, con `express-validator`.**

Todas las rutas aplican `.trim()` y `.escape()` a los campos de texto.
`escape()` convierte `<`, `>`, `&`, `"` y `'` en sus entidades HTML, de modo
que el contenido queda inerte al guardarse:

```js
// Backend/src/routes/solicitudes.js
body("asunto")
  .trim()
  .escape()
  .isLength({ min: 4, max: 140 })
  .withMessage("El asunto debe tener entre 4 y 140 caracteres."),

body("descripcion")
  .trim()
  .escape()
  .isLength({ min: 10, max: 2000 })
  .withMessage("La descripción debe tener entre 10 y 2000 caracteres."),
```

**Capa 2 · En el cliente, con el escapado de React y DOMPurify.**

React escapa por defecto todo lo que se renderiza como texto: `{solicitud.asunto}`
muestra `<script>` como caracteres, no como código. Cuando el contenido puede
traer HTML legítimo (por ejemplo, una respuesta con énfasis), se sanitiza
explícitamente:

```js
// Frontend/src/utils/sanitizar.js
import DOMPurify from "dompurify";

export const sanitizar = (contenido, etiquetasPermitidas) => {
  const opciones = etiquetasPermitidas
    ? { ALLOWED_TAGS: etiquetasPermitidas, ALLOWED_ATTR: [] }
    : { ALLOWED_TAGS: ["b", "i", "em", "strong", "p", "br", "ul", "li"], ALLOWED_ATTR: [] };

  return DOMPurify.sanitize(String(contenido ?? ""), opciones);
};
```

**Capa 3 · En el uso de la API.**

No se utiliza `dangerouslySetInnerHTML` en ningún punto del proyecto, que es
la vía por la que un contenido no confiable podría ejecutarse.

### Cómo se verifica

La prueba automatizada envía un payload real y comprueba que queda inerte:

```js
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
```

---

## 4. CSRF (Cross-Site Request Forgery)

### Qué riesgo ataca

El atacante engaña al navegador de la víctima para que envíe una petición a
un sitio donde ya hay sesión iniciada. Como el navegador incluye
automáticamente las cookies de sesión, la petición maliciosa se ejecuta con
los privilegios de la víctima: cambiar su correo, hacer una transferencia o,
en este proyecto, registrar una solicitud en su nombre.

### Por qué no se usó el esquema clásico de cookie + cabecera

El esquema habitual —un token en una cookie y el mismo token en una
cabecera— **no funciona** en esta arquitectura: el frontend vive en
`tu-frontend.vercel.app` y el backend en `tu-backend.onrender.com`, dos
dominios distintos. Los navegadores modernos bloquean las cookies de terceros,
de modo que la cookie del backend ni siquiera llega a enviarse, y el esquema
se rompe por completo en producción.

### Cómo se aplica — token firmado dentro del JWT

1. **El servidor genera un secreto aleatorio de 32 bytes** al iniciar sesión
   y lo firma dentro del propio token JWT:

```js
// Backend/src/utils/jwt.js
export const firmarToken = (usuario, csrf) =>
  jwt.sign(
    {
      sub: usuario._id.toString(),
      email: usuario.email,
      rol: usuario.rol,
      nombre: usuario.nombre,
      csrf,                       // ← el secreto CSRF viaja firmado
    },
    config.jwt.secreto,
    { expiresIn: config.jwt.expiraEn, algorithm: "HS256" }
  );
```

2. **El frontend lo replica** en la cabecera `X-CSRF-Token` de las peticiones
   que modifican datos, mediante un interceptor de Axios:

```js
// Frontend/src/api/axios.js
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;

  const metodoSeguro = ["get", "head", "options"].includes(
    (config.method || "get").toLowerCase()
  );

  if (!metodoSeguro && tokenCsrf) {
    config.headers["X-CSRF-Token"] = tokenCsrf;
  }

  return config;
});
```

3. **El backend verifica** extrayendo el secreto del JWT validado y
   comparándolo en tiempo constante:

```js
// Backend/src/middleware/csrf.js
const payload = tokenJwt ? verificarToken(tokenJwt) : null;
const tokenSesion = payload?.csrf || req.usuario?.csrf || null;

if (tokenSesion) {
  if (comparacionSegura(tokenSesion, tokenCabecera)) return next();
  return res.status(403).json({ error: "Token CSRF inválido", ... });
}
```

La comparación usa `crypto.timingSafeEqual`, que no filtra información por
tiempo de ejecución.

### Por qué detiene el ataque

Un sitio malicioso puede provocar que el navegador envíe la petición, pero
**no puede leer la respuesta** ni conocer el contenido firmado del JWT de la
víctima. Sin ese contenido no puede construir una cabecera `X-CSRF-Token`
válida, de modo que la petición se rechaza con `403`. El token no es
adivinable (32 bytes aleatorios) y solo existe dentro de la sesión legítima.

Para los endpoints anónimos (registro e inicio de sesión), que no tienen JWT,
se usa un **token HMAC firmado por hora**, disponible en `GET /api/csrf`, que
el frontend solicita antes de enviar el formulario.

### Cómo se verifica

```js
test("Una petición con un CSRF de sesión incorrecto es rechazada con 403", async () => {
  const res = await request(app)
    .post("/api/solicitudes")
    .set("Authorization", `Bearer ${tokenEstudiante}`)
    .set("X-CSRF-Token", "a".repeat(64))
    .send({ tipo: "constancia", asunto: "Prueba CSRF", descripcion: "Debe ser rechazado." });

  assert.equal(res.status, 403);
  assert.match(res.body.mensaje, /CSRF/i);
});
```

---

## 5. Autenticación y autorización con JWT

### Cómo se aplica

- El token se firma con **HS256** y una clave secreta de 48 bytes generada
  aleatoriamente (`JWT_SECRET`), que vive en las variables de entorno de
  Render y nunca en el repositorio.
- El payload lleva `sub` (id), `email`, `rol`, `nombre` y el secreto CSRF.
- La verificación acepta el token de la cabecera `Authorization: Bearer` o de
  la cookie `httpOnly`.
- El middleware de autorización comprueba el rol: un estudiante solo accede a
  sus propias solicitudes y **no puede cambiar estados**; el administrativo ve
  todas y resuelve.

```js
// Backend/src/middleware/autenticacion.js
export const requiereRol = (...rolesPermitidos) => (req, res, next) => {
  if (!rolesPermitidos.includes(req.usuario.rol)) {
    return res.status(403).json({ error: "Acceso denegado", ... });
  }
  next();
};
```

### Contraseñas

`bcryptjs` con sal aleatoria por usuario y 10 rondas. El hash se excluye de
las consultas con `select: false` y nunca aparece en ninguna respuesta de la
API.

```js
// Backend/src/models/Usuario.js
esquemaUsuario.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});
```

El mensaje de error del login es **idéntico** tanto si el correo no existe
como si la contraseña es incorrecta, para no revelar qué cuentas están
registradas.

---

## 6. Otras medidas

| Medida | Riesgo que mitiga | Implementación |
|---|---|---|
| `express-rate-limit` global | Abuso de la API y denegación de servicio | 300 peticiones por IP cada 15 minutos |
| Límite específico de autenticación | Fuerza bruta y *credential stuffing* | 20 intentos de login cada 15 minutos |
| Cookies `httpOnly` + `SameSite` | Robo de sesión mediante XSS | La cookie de sesión no es accesible desde JavaScript |
| `Secure` en producción | Envío de la cookie sobre HTTP | `COOKIE_SECURE=true` en Render |
| CORS restringido | Que otro sitio use la API con la sesión de la víctima | Solo los orígenes de `CORS_ORIGINS` |
| Límite de tamaño del cuerpo | Payload excesivo que degrade el servicio | `express.json({ limit: "100kb" })` |
| Registro estructurado de eventos | Auditar qué ocurrió tras un incidente | Logs JSON por niveles con método, ruta, estado y duración |
| Token en `sessionStorage`, no `localStorage` | Ventana de exposición ante XSS | El token desaparece al cerrar la pestaña |
| Sin secretos en el repositorio | Filtración de credenciales | `.env` ignorado por Git; solo se versiona `.env.example` |

---

## 7. Verificación completa

```bash
cd Backend
npm test
```

Las 23 pruebas cubren los controles de seguridad: cabeceras de Helmet,
ausencia de `X-Powered-By`, validación de entrada, escapado de XSS, rechazo
sin token CSRF y con token incorrecto, autorización por rol y aislamiento de
solicitudes entre usuarios.

Para comprobar los encabezados del backend en producción:

```bash
curl -I https://TU-BACKEND.onrender.com/api/health
```
