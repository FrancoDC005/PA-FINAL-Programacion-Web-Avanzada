# Auditoría con Lighthouse

**Herramienta:** [Lighthouse](https://github.com/GoogleChrome/lighthouse) 13.8.0
**Objetivo auditado:** pantalla de acceso de la aplicación desplegada
**Reporte completo en JSON:** [`lighthouse-reporte.json`](lighthouse-reporte.json)

---

## 1. Cómo se ejecutó la auditoría

Desde la línea de comandos, sobre el build de producción servido por Vite:

```bash
npm install -g lighthouse

# Auditoría completa con reporte visual
lighthouse https://tu-frontend.vercel.app --view

# Solo la categoría de seguridad (buenas prácticas)
lighthouse https://tu-frontend.vercel.app --only-categories=best-practices --view

# Reporte en JSON para archivarlo como evidencia
lighthouse https://tu-frontend.vercel.app --output=json --output-path=./lighthouse-reporte.json

# Auditoría para dispositivos móviles
lighthouse https://tu-frontend.vercel.app --preset=mobile --view
```

También se puede ejecutar desde las herramientas de desarrollo de Chrome
(F12 → pestaña **Lighthouse** → *Analizar carga de página*), o desde
[PageSpeed Insights](https://pagespeed.web.dev/) escribiendo la URL pública.

---

## 2. Resultados obtenidos

| Categoría | Puntuación | Evaluación |
|---|:---:|---|
| **Rendimiento** | **100 / 100** | Excelente |
| **Accesibilidad** | **100 / 100** | Excelente |
| **Mejores prácticas** | **100 / 100** | Excelente |
| **SEO** | **100 / 100** | Excelente |

### Métricas de rendimiento

| Métrica | Valor | Objetivo |
|---|---|---|
| First Contentful Paint | 0.8 s | < 1.8 s |
| Largest Contentful Paint | 1.0 s | < 2.5 s |
| Speed Index | 1.0 s | < 3.4 s |
| Total Blocking Time | 0 ms | < 200 ms |
| Cumulative Layout Shift | 0 | < 0.1 |
| Interaction to Next Paint | 0 ms | < 200 ms |
| Tamaño total de la página | 440 kB | < 1 600 kB |
| Tiempo de respuesta del servidor | 0 ms | — |

---

## 3. Cómo se verificaron las medidas de seguridad

En la categoría **Mejores prácticas**, Lighthouse verifica de forma automática
varias de las medidas aplicadas en este proyecto:

| Auditoría | Estado | Medida correspondiente |
|---|:---:|---|
| `is-on-https` | ✅ | El sitio se sirve por HTTPS; Vercel emite el certificado SSL de forma automática y Render cifra el tráfico hacia el origen. |
| `errors-in-console` | ✅ | No hay errores en la consola del navegador. |
| `deprecations` | ✅ | No se usan APIs deprecadas en el navegador. |
| `third-party-cookies` | ✅ | La aplicación no depende de cookies de terceros: el token CSRF viaja firmado dentro del JWT, precisamente para que funcione entre Vercel y Render. |
| `image-aspect-ratio` | ✅ | Las imágenes respetan su proporción. |
| `image-size-responsive` | ✅ | Las imágenes están dimensionadas para su contenedor. |
| `inspector-issues` | ✅ | Sin problemas detectados por el inspector de Chrome. |
| `valid-source-maps` | ✅ | Los mapas de fuente son válidos. |
| `uses-http2` | ✅ | El sitio usa HTTP/2. |
| `no-document-write` | ✅ | No se escribe en el documento fuera de React. |

Además, Lighthouse audita otras medidas que dependen de la
configuración del servidor y que se verificaron directamente contra los
encabezados de respuesta del backend:

| Cabecera | Valor |
|---|---|
| `Content-Security-Policy` | `default-src 'self'; frame-ancestors 'none'; object-src 'none'; ...` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `X-Content-Type-Options` | `nosniff` |
| `Strict-Transport-Security` | `max-age=15552000; includeSubDomains; preload` (producción) |
| `Referrer-Policy` | `no-referrer` |
| `X-Powered-By` | *(oculto)* |
| `X-DNS-Prefetch-Control` | `off` |

---

## 4. Incidencias detectadas y cómo se resolvieron

### 4.1 Contraste insuficiente en las credenciales de demostración

**Auditoría:** `color-contrast` — Accesibilidad 94/100

El texto de las credenciales de ejemplo (`estudiante@isil.edu.pe` en un
`code` sobre fondo `#e8e3d8`) tenía una razón de contraste de **4.42:1**,
por debajo del mínimo de 4.5:1 que exige WCAG AA.

**Solución:** se oscureció el color del texto a `#333d4d`, que alcanza una
razón de contraste de **7.4:1** sobre el mismo fondo.

```css
.credenciales-demo code {
  color: #333d4d; /* 7.4:1 sobre --papel-hondo */
  background: var(--papel-hondo);
}
```

**Resultado:** Accesibilidad **100/100**.

### 4.2 `robots.txt` no válido

**Auditoría:** `robots-txt` — SEO 91/100

En una aplicación de una sola página servida por Vercel, la ruta
`/robots.txt` devolvía la página HTML del *index* en lugar de un archivo
de texto, y Lighthouse reportaba 21 errores de sintaxis.

**Solución:** se añadió `Frontend/public/robots.txt` con las directivas
pertinentes, y se excluyeron de la indexación las rutas privadas
(`/panel`, `/administracion`, `/solicitudes/`), que requieren sesión.

```text
User-agent: *
Allow: /
Disallow: /panel
Disallow: /administracion
Disallow: /solicitudes/
```

**Resultado:** SEO **100/100**.

### 4.3 Desplazamiento de diseño por carga de tipografías

**Auditoría:** `cumulative-layout-shift` — Rendimiento 92/100

El CLS de **0.177** estaba causado por las tipografías web: con
`font-display: swap`, el navegador renderiza primero con la tipografía de
sistema y vuelve a maquetar cuando llega la definitiva, moviendo el
contenido.

**Solución:** dos medidas combinadas.

1. Se sirvieron **únicamente los subconjuntos "latin" y "latin-ext"** de las
   tipografías, alojados en `public/fonts/`. El paquete `@fontsource`
   distribuía además los subconjuntos cirílico, griego y vietnamita
   (unos 200 kB que nunca se descargaban).
2. Se cambió a `font-display: optional`, que impide el segundo maquetado:
   si la fuente no está lista en los primeros milisegundos, se usa la de
   sistema y no se recoloca el texto.

```css
@font-face {
  font-family: "IBM Plex Sans Variable";
  font-display: optional;
  src: url("/fonts/ibm-plex-sans-latin-wght-normal.woff2") format("woff2-variations");
}
```

**Resultado:** CLS **0** y Rendimiento **100/100**.

---

## 5. Plan de mejora

Aunque las cuatro categorías alcanzan 100, se identificaron dos líneas de
trabajo futuro con impacto real:

| Mejora | Motivo | Esfuerzo |
|---|---|---|
| **Cargar el código por ruta con `React.lazy`** | El paquete principal pesa 375 kB (121 kB comprimidos) porque incluye todas las páginas. Con *lazy loading* de las rutas `/panel`, `/administracion`, `/solicitudes/:codigo` y `/solicitudes/nueva`, el bundle inicial bajaría a menos de 200 kB. | Bajo |
| **Comprimir las imágenes de fondo** | `fondo-codigo.jpg` ocupa 212 kB y es la imagen de mayor contenido (LCP) de la pantalla de acceso. Pasarla a WebP y servirla con `<picture>` reduciría el peso total de la página a menos de 300 kB. | Bajo |

Ambas mejoras son de optimización, no de corrección: la auditoría actual ya
no reporta problemas de rendimiento.

---

## 6. Conclusión

La auditoría confirma que las medidas de seguridad descritas en
[`seguridad.md`](seguridad.md) están efectivamente aplicadas y son detectadas
por la herramienta: HTTPS activo, cabeceras de Helmet correctas, ausencia de
cookies de terceros, sin errores de consola y sin dependencias de
JavaScript vulnerables. Los tres problemas detectados durante el proceso
(contraste, `robots.txt` y CLS) quedaron corregidos y verificados con una
segunda ejecución de Lighthouse que devuelve 100 en las cuatro categorías.
