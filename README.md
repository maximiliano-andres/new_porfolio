* [ ] 

<div align="center">

---

## 🧭 El proyecto en 30 segundos

|                        |                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **El problema**  | Un CV en PDF no muestra cómo trabaja un desarrollador. A un reclutador le cuesta entender los términos técnicos, y a un líder técnico le faltan detalles.                                                                                                                                                                                                                    |
| **La solución** | Un sitio web interactivo que presenta el mismo perfil de dos formas: **Perfil TI** (tecnologías, arquitectura y métricas) y **Perfil RRHH** (lenguaje de negocio, sin tecnicismos). Se cambia con un clic.                                                                                                                                                          |
| **Para quién**  | Reclutadores, equipos de RRHH y líderes técnicos que evalúan al candidato. También sirve como referencia para desarrolladores que buscan un ejemplo de arquitectura limpia.                                                                                                                                                                                                   |
| **Seguridad**    | No pide cuentas ni contraseñas, y el sitio no recibe datos del visitante: el contacto se hace por correo, desde la aplicación de correo de cada persona.                                                                                                                                                                                                                        |
| **Alcance**      | 14 ventanas de contenido (incluye Hobbies, Notas técnicas y «Cómo está hecho»), casos de estudio por proyecto, terminal con comandos, simulador, 15 insignias, tour guiado, guía interactiva de botones (`Guía (?)`), visor del CV, contacto por correo y todo el sitio en español e inglés. La API tiene 3 endpoints: estado, métricas (Prometheus/JSON) y contacto. |

> [!IMPORTANT]
> **Es un sitio público de solo lectura, sin cuentas de usuario.** Cualquier persona puede visitarlo sin registrarse. Las preferencias del visitante (perfil elegido, insignias, sonido) se guardan en su propio navegador y no viajan al servidor. El contacto se hace por correo electrónico, así que el sitio no guarda mensajes.

---

## 📸 Capturas

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/01-inicio.png" alt="Pantalla de inicio con selección de perfil" /><br/><b>Inicio</b>: el visitante elige cómo leer el portafolio.</td>
    <td width="50%"><img src="docs/screenshots/02-escritorio.png" alt="Escritorio en perfil TI" /><br/><b>Escritorio</b>: portada, accesos rápidos y dock inferior.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/03-ficha-rrhh.png" alt="Ficha para RRHH" /><br/><b>Ficha para RRHH</b>: resultados medibles en lenguaje de negocio.</td>
    <td><img src="docs/screenshots/04-simulador.png" alt="Simulador de optimización" /><br/><b>Simulador</b>: muestra cómo influyen los hilos, la caché y los índices.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/05-paleta-comandos.png" alt="Paleta de comandos" /><br/><b>Paleta de comandos</b>: búsqueda rápida con <kbd>Ctrl</kbd> + <kbd>K</kbd>.</td>
    <td><img src="docs/screenshots/06-contacto.png" alt="Contacto por correo" /><br/><b>Contacto</b>: un clic abre la aplicación de correo con destinatario y asunto listos.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/07-skills.png" alt="Gráfico de Skills" /><br/><b>Skills</b>: en cuántos proyectos del histórico se usó cada tecnología.</td>
    <td></td>
  </tr>
</table>

<sub>Capturas generadas con Playwright sobre el build de producción (1440×900).</sub>

---

## ✨ Funcionalidades

### Para el usuario de negocio

|      | Funcionalidad                          | Qué permite hacer                                                                                                                                                                                                                                                                                                                     |
| ---- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 👥   | **Dos perfiles de lectura**      | Ver el mismo contenido explicado para TI o para RRHH. Por ejemplo, en RRHH «Skills» pasa a llamarse «Competencias» y «Proyectos» pasa a «Logros».                                                                                                                                                                              |
| 🌎   | **Español e inglés**           | Todo el sitio, en ambos perfiles, con un selector **ES / EN** en la barra superior y en la pantalla de inicio. Se elige solo según el idioma del navegador, y `?lang=en` fuerza el inglés.                                                                                                                                   |
| 🔗   | **Enlaces directos**             | `?vista=rrhh` abre el perfil RRHH, `?ventana=hobbies` abre una ventana y `?proyecto=buk-migration` abre un caso de estudio. Un enlace directo salta la pantalla de inicio y el tour. Cada proyecto tiene un botón **Copiar enlace**.                                                                                      |
| 🧰   | **Kit para el reclutador**       | En la ficha RRHH: **Copiar resumen** (texto listo para pegar en un ATS o en un correo), **Descargar contacto (vCard)** sin teléfono, y **Copiar enlace a esta ficha**.                                                                                                                                              |
| 📊   | **Ficha para RRHH**              | Ver en una pantalla la experiencia, la ubicación, la modalidad, el nivel de inglés, la disponibilidad, los resultados medibles (por ejemplo, «un proceso de más de 1 hora reducido a 5–10 minutos»), qué busca, el dominio de negocio de RRHH y nómina, cómo trabaja (cada punto con su evidencia) y los cargos donde encaja. |
| ▶️ | **Recorrido de 60 segundos**     | Ver un resumen narrado que abre las ventanas clave por sí solo, sin tener que explorar.                                                                                                                                                                                                                                               |
| 🧭   | **Tour por la interfaz**         | Recibir una guía de 5 pasos la primera vez que se entra al sitio.                                                                                                                                                                                                                                                                     |
| ❓   | **Guía interactiva de botones** | Botón **Guía (?)** siempre visible en la barra superior: abre un manual por pestañas (*Barra superior*, *Portada*, *Dock y Menú*, *Ventanas*) que explica cada control y permite probar cada acción al instante.                                                                                                    |
| ⚡   | **Simulador**                    | Probar cómo un proceso de unos 62 minutos baja de tiempo al ajustar hilos, caché e índices. Es un modelo ilustrativo inspirado en un caso real.                                                                                                                                                                                     |
| 🏊   | **Hobbies**                      | Natación, mountain bike y estudio constante, cada uno con un mini-juego (nadar largos, pedalear cerro arriba, recorrer los temas que estudia) y una galería de fotos con visor.                                                                                                                                                      |
| 🎓   | **Formación**                   | Estudios, certificaciones y **Aprendiendo ahora** en una sola ventana.                                                                                                                                                                                                                                                           |
| 📅   | **Línea de tiempo**             | Trabajos y estudios sobre un mismo eje de años, en la ventana Experiencia.                                                                                                                                                                                                                                                            |
| 🏆   | **Insignias y progreso**         | Ver qué secciones faltan por revisar. Hay 15 insignias, como «Reclutador», «Explorador» o «Más allá del código».                                                                                                                                                                                                             |
| 📄   | **Mi CV**                        | Ver el CV completo (2 páginas) en cualquier navegador o celular, descargarlo en PDF o abrirlo en otra pestaña. Se abre desde **Ver CV** en la portada, la ficha RRHH, `Ctrl/⌘ + K` o el comando `cv` de la terminal.                                                                                                      |
| ✉️ | **Contacto**                     | Pulsar **Enviar un correo** (o la dirección) abre la aplicación de correo del visitante con el destinatario y el asunto ya completos. La dirección queda visible para copiarla si el equipo no tiene correo configurado.                                                                                                      |

### Para el perfil técnico

|      | Funcionalidad                           | Detalle técnico                                                                                                                                                                                                                                                                                                                                             |
| ---- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 🧪   | **Casos de estudio**              | Cada proyecto muestra contexto, enfoque técnico, resultado y, cuando aplica, cómo se midió, más un fragmento de código (marcado como ilustrativo cuando no es el código del cliente).                                                                                                                                                                  |
| 📚   | **Notas técnicas**               | Vitrina de la guía propia de concurrencia y acceso a datos (43 problemas, ejemplos en Java, Python y Node.js), con enlace al texto completo.                                                                                                                                                                                                                |
| 🔬   | **Cómo está hecho**             | Las cifras del propio sitio (pruebas, peso con Brotli, viewports verificados, CI) y sus capas: frontend, backend, seguridad y entrega.                                                                                                                                                                                                                       |
| 🔎   | **SEO y vista previa**            | Imagen para compartir en LinkedIn o WhatsApp (`public/img/og-cover.png`, 1200×630), datos estructurados `schema.org/Person` y enlaces `hreflang` ES/EN. Con `SITE_URL` definido, las URLs son absolutas.                                                                                                                                            |
| 📈   | **Skills basado en evidencia**    | En lugar de porcentajes autoevaluados, un gráfico cuenta en cuántos proyectos del histórico (2023–2026) se usó cada tecnología, con encabezado de columna **Proyectos / Projects** sobre los conteos `n/10`. Los conteos se calculan desde `PROJECT_HISTORY`, y se navega con flechas (radiogroup accesible).                                |
| 🪟   | **Gestor de ventanas**            | Ventanas arrastrables, minimizables y maximizables, con orden z, motor de layout responsivo, menú **CORE** adaptable (radial en escritorio y *bottom sheet* ergonómico en móvil) y atajos `1`–`9` y `Esc`.                                                                                                                                 |
| ⌨️ | **Paleta de comandos y terminal** | Búsqueda sin distinguir acentos (`Ctrl/⌘ + K`) y una terminal con `help`, `ls`, `open <sección>`, `neofetch` y otros comandos.                                                                                                                                                                                                                  |
| 🧩   | **Code-splitting por ventana**    | Cada grupo de ventanas es un chunk `lazy()` que se precarga al pasar el cursor por el dock o cuando el navegador queda inactivo.                                                                                                                                                                                                                           |
| 🚀   | **Portada pre-renderizada**       | El build hace SSR de la portada dentro de `index.html` y verifica el layout en 18 viewports, así que el primer pintado no espera a JavaScript.                                                                                                                                                                                                            |
| 📦   | **Assets precomprimidos**         | Archivos Brotli (calidad 11) y gzip (nivel 9) generados en el build (≈830 KB → ≈191 KB en Brotli); no se escribe la variante si no es más chica que el original. FastAPI y Caddy los sirven según `Accept-Encoding`.                                                                                                                                  |
| 📴   | **Service Worker**                | Usa cache-first para assets con hash, fuentes e imágenes, y network-first (con timeout de 3 s y navigation preload) para las páginas. Solo guarda la portada HTML: abrir el PDF del CV nunca reemplaza la copia offline. El build estampa un hash en `sw.js`, así que cada deploy renueva las cachés. No intercepta `/api/*`.                        |
| 🏛️ | **API hexagonal**                 | Dominio y casos de uso en Python puro. Los adaptadores HTTP, de archivo JSONL, de rate limiter y de métricas en memoria implementan puertos `Protocol`.                                                                                                                                                                                                   |
| 📊   | **Métricas Prometheus y JSON**   | `GET /api/metrics` expone consumo real HTTP, histogramas de latencia (`p95`, promedio y máximo) y eventos de contacto en formato Prometheus (`text/plain; version=0.0.4`) o JSON (`?format=json` / `Accept: application/json`). Middleware ASGI puro, cardinalidad acotada, cero PII y protección opcional con Bearer token (`METRICS_TOKEN`). |
| 🩺   | **Readiness probe**               | `GET /api/status` devuelve `503` si no se puede escribir el archivo de mensajes, si queda poco disco (`MIN_FREE_DISK_MB`) o si falta el build en producción. Lo usan los healthchecks de Docker.                                                                                                                                                      |

---

## 🧰 Tecnología

| Capa               | Tecnología                                                                       | Uso en el proyecto                                                                      |
| ------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Interfaz           | React 18.3.1 · Framer Motion 11.18 (`LazyMotion`) · Lucide 0.424              | Escritorio, ventanas, animaciones e íconos                                             |
| Estilos            | Tailwind CSS 4.3.3 · fuentes autoalojadas (Inter, Space Grotesk, JetBrains Mono) | Tema en CSS, sin peticiones a terceros                                                  |
| Build              | Vite 8.3.5 (Rolldown 1.2) · scripts Node propios                                 | Bundle, SSR de la portada, compresión y CSP para Caddy                                 |
| API                | Python 3.14 · FastAPI 0.141.1 · Pydantic 2.14 · Starlette 1.10                 | Endpoints `/api/status`, `/api/metrics` y `/api/contact`                          |
| Servidor ASGI      | Granian 2.8.7 (Rust) con uvloop                                                   | 1 worker en producción y recarga automática en desarrollo                             |
| Proxy y estáticos | Caddy 2.11                                                                        | TLS automático, HTTP/2 y HTTP/3 con dominio, archivos estáticos y proxy de `/api/*` |
| Contenedores       | Docker multi-stage · Docker Compose · Node 24 (build)                           | Imágenes `api` y `web` a partir de un único build del frontend                    |
| Calidad            | pytest 8.4 · httpx 0.28 · ruff 0.17 · oxlint 1.91 · pip-audit · npm audit    | Pruebas, lint y auditoría de dependencias                                              |
| Dependencias       | uv 0.13.7 con lockfiles universales (`--require-hashes`)                        | Instalaciones reproducibles y verificadas                                               |
| CI                 | GitHub Actions                                                                    | Matriz Linux, macOS y Windows, más build y smoke test de Docker                        |

### Competencias técnicas que demuestra

- **Arquitectura y patrones**: puertos y adaptadores (`backend/app/domain/ports.py`) con una raíz de composición única (`create_app(settings)`). Para pasar de JSONL a PostgreSQL, de memoria a Redis o exportar métricas a otro backend basta un adaptador nuevo.
- **Seguridad aplicada**: CSP sin `'unsafe-inline'` en scripts, con el hash SHA-256 del script de la portada. El rate limit por IP resiste cabeceras `X-Forwarded-For` falsificadas, `/api/metrics` admite Bearer token en tiempo constante (`hmac.compare_digest`) sin PII, y el cuerpo de las peticiones se limita antes de leerlo.
- **Rendimiento**: middlewares ASGI puros (seguridad y métricas) en lugar de `BaseHTTPMiddleware`, assets precomprimidos con ETag y `304`, portada pre-renderizada y chunks por ventana.
- **UX y accesibilidad**: navegación completa por teclado, guía interactiva de controles (`Guía (?)`), focus trap en los diálogos, `aria-*` en los controles, respeto de `prefers-reduced-motion` y textos de error que indican qué hacer.
- **Ingeniería de software**: 144 pruebas, lint con cero advertencias, lockfiles verificados en CI, comprobación de que la CSP generada coincide con la versión en el repositorio y smoke test del stack Docker completo.

---

## 🗺️ Mapas del sistema

### 1. Arquitectura general

```mermaid
flowchart LR
    U(["👤 Visitante"])

    subgraph FE["🖥️ Navegador · React"]
        UI["Escritorio virtual<br/>ventanas · terminal · tour"]
        SW["Service Worker<br/>caché offline"]
        LS[("localStorage<br/>perfil e insignias")]
    end

    subgraph EDGE["🌐 Caddy 2.11"]
        ST["Archivos estáticos<br/>.br / .gz"]
        RP["Proxy /api/*"]
    end

    subgraph BE["⚙️ API · FastAPI + Granian"]
        HTTP["Adaptador HTTP<br/>seguridad, métricas y validación"]
        UC["Casos de uso<br/>SubmitContact · SystemStatus"]
        DOM["Dominio y puertos"]
    end

    subgraph DATA["💾 Datos"]
        J[("contact_messages.jsonl<br/>permisos 0600")]
        RL[("Rate limiter<br/>en memoria")]
        MET[("Métricas en memoria<br/>Prometheus / JSON")]
    end

    U --> UI
    UI --- LS
    UI --- SW
    UI -->|"GET /, /assets/*"| ST
    UI -->|"GET /api/status · /api/metrics<br/>POST /api/contact"| RP
    RP --> HTTP --> UC --> DOM
    UC -->|"ContactRepository"| J
    UC -->|"RateLimiter"| RL
    HTTP -->|"MetricsRecorder"| MET
```

### 2. Recorrido del usuario

```mermaid
flowchart TD
    A(["🚀 Abre el sitio"]) --> B{"¿Primera visita?"}
    B -->|Sí| C["Pantalla de inicio<br/>elige Perfil TI o RRHH"]
    C --> T["Tour por la interfaz<br/>5 pasos"]
    T --> D
    B -->|No| D["Escritorio"]
    D --> E{"¿Cómo explora?"}
    E -->|"Dock o teclas 1-9"| F["Abre ventanas"]
    E -->|"Ctrl + K"| G["Paleta de comandos"]
    E -->|"Recorrido de 60 s"| H["Resumen automático"]
    E -->|"Terminal.exe"| I["Comandos: help, open…"]
    F & G & H & I --> K{"¿Le interesa el perfil?"}
    K -->|Sí| L(["✉️ Envía un mensaje"])
    K -->|Sigue explorando| M["Simulador e insignias"]
    M --> K
```

### 3. Contacto por correo (`mailto:`)

El sitio no envía correos ni recibe mensajes: la ventana **Contacto** usa enlaces `mailto:` estándar (RFC 6068), así que el envío lo hace el cliente de correo del visitante.

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitante
    participant W as Ventana Contacto
    participant N as Navegador / sistema operativo
    participant M as Cliente de correo del visitante

    V->>W: Clic en la dirección o en «Enviar un correo»
    W->>N: mailto:max.andres1995@outlook.com?subject=Contacto%20profesional%20desde%20tu%20portafolio
    alt Hay una aplicación de correo configurada
        N->>M: Abre un borrador con destinatario y asunto
        M-->>V: El visitante escribe y envía desde su propia cuenta
    else No hay aplicación de correo
        N-->>V: No se abre nada
        V->>W: Copia la dirección visible (se selecciona con un clic o toque)
    end
```

> La API conserva `POST /api/contact`, pero el sitio ya no la llama.

### 4. Una sola política de seguridad para tres servidores

La CSP y las cabeceras se definen una vez y se aplican igual en FastAPI, en Caddy y en **Vercel**. El hash de los scripts en línea se recalcula en cada build, y el CI falla si la versión del repositorio quedó desactualizada.

> [!IMPORTANT]
> **Vercel** lee `frontend/vercel.json` del repositorio *antes* de compilar, así que el archivo que vale es el que está en el repositorio. `npm run build` lo regenera (cabeceras de seguridad y las mismas reglas de caché que Caddy: `/assets/*` inmutable por un año, fuentes 30 días, imágenes 1 hora, CV y `sw.js` sin caché). Si cambia, haz commit. Si en Vercel o en el CI quedó desactualizado, el build se detiene en vez de publicar un sitio con la CSP equivocada. HSTS no va en ese archivo: Vercel ya envía uno más fuerte.

```mermaid
flowchart LR
    P["📜 config/security-headers.json<br/>política única"]

    subgraph BUILD["npm run build"]
        B1["vite build<br/>chunks por ventana"] --> B2["prerender.mjs<br/>portada en el HTML<br/>18 viewports"]
        B2 --> B3["compress.mjs<br/>Brotli + gzip"]
        B3 --> B4["deploy-headers.mjs<br/>hash SHA-256 del script"]
    end

    P --> B4
    B4 --> CAD["deploy/security-headers.caddy<br/>Caddy"]
    B4 --> VEC["frontend/vercel.json<br/>Vercel"]
    P --> API["SecurityPolicy<br/>FastAPI"]
    B2 -->|"dist/index.html"| API
    CI{{"CI: git diff<br/>CSP sincronizada"}} -.-> CAD
    CI -.-> VEC
```

### 5. Modelo de datos

No hay base de datos. El servidor guarda un registro por línea en un archivo JSONL, el rate limiter vive en memoria y las preferencias quedan en el navegador del visitante.

```mermaid
erDiagram
    LIMITE_POR_IP ||--o{ MENSAJE_CONTACTO : "controla"
    LIMITE_POR_IP {
        string ip_cliente "clave, máx. 10.000 en LRU"
        list marcas_tiempo "ventana de 10 min"
    }
    MENSAJE_CONTACTO {
        string name "1 a 100 caracteres"
        string email "3 a 254 caracteres"
        string message "1 a 5000 caracteres"
        datetime received_at "UTC, ISO 8601"
    }
    PREFERENCIAS_NAVEGADOR {
        string audience "ti o rrhh"
        json achievements "insignias obtenidas"
        json visited "secciones vistas"
        string sound "on u off"
        flag boot_seen "inicio ya visto"
        flag tour_seen "tour ya visto"
    }
```

---

## 📋 Requisitos previos

### Para usar la aplicación (usuario final)

| Requisito           | Detalle                                                                      |
| ------------------- | ---------------------------------------------------------------------------- |
| 🌐 Navegador actual | Chrome, Edge, Firefox o Safari. Se adapta a celulares desde 320 px de ancho. |
| 🔑 Credenciales     | No se necesitan: el sitio es público.                                       |
| 📝 Datos            | Solo si quieres escribir al autor: nombre, email y mensaje.                  |

### Para instalarla (perfil técnico)

| Requisito                             | Versión                                | Para qué se necesita                                                              |
| ------------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------- |
| Docker + Docker Compose               | Compose v2 con BuildKit                 | **Obligatorio con la opción Docker.** En Windows, Docker Desktop con WSL 2. |
| Node.js                               | 20.19+ o 22.12+ (el CI usa 24)          | **Obligatorio sin Docker.** Compila el frontend.                             |
| Python                                | 3.13 o superior (Docker y CI usan 3.14) | **Obligatorio sin Docker.** Ejecuta la API.                                  |
| uv                                    | 0.13.7                                  | Opcional. Solo para regenerar los lockfiles de Python.                             |
| Caddy                                 | 2.11 o superior                         | Opcional. Solo para un despliegue en servidor propio sin Docker.                   |
| Dominio con DNS apuntando al servidor | —                                      | Opcional. Solo para HTTPS automático en producción (puertos 80 y 443 abiertos).  |

> [!TIP]
> Activa `ENABLE_HSTS=1` solo cuando el sitio ya responda por HTTPS con tu dominio. HSTS obliga a los navegadores a usar HTTPS durante un año, así que activarlo antes de tiempo puede dejar el sitio inaccesible.

---

## 🚀 Instalación

### Paso 1 · Configurar variables de entorno

```bash
cp .env.example .env
```

Ninguna variable es obligatoria: sin `.env`, el stack arranca en `http://localhost`. Estas son las que lee Docker Compose:

| Variable                                           | Obligatoria | Descripción                                                                                                                                                                                                                                                                        | Por defecto     |
| -------------------------------------------------- | :---------: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `SITE_ADDRESS`                                   |     —     | Dirección que atiende Caddy. Con un dominio (`tudominio.cl`), Caddy obtiene HTTPS automáticamente.                                                                                                                                                                              | `:80`         |
| `SITE_URL`                                       |     —     | URL pública con `https://` y sin barra final (`https://tudominio.cl`). Se usa al compilar: imagen de vista previa absoluta (LinkedIn y WhatsApp la exigen), URL canónica y enlaces `hreflang` ES/EN. Vacía: la imagen queda relativa y se omiten canónica y `hreflang`. | vacía          |
| `HTTP_PORT`                                      |     —     | Puerto HTTP del host. Cámbialo si el 80 está ocupado.                                                                                                                                                                                                                             | `80`          |
| `HTTPS_PORT`                                     |     —     | Puerto HTTPS del host (TCP y UDP para HTTP/3).                                                                                                                                                                                                                                      | `443`         |
| `ENABLE_HSTS`                                    |     —     | `1` si el sitio se sirve solo por HTTPS. Caddy ya envía HSTS con `max-age=300` (ver `config/security-headers.json`); súbelo cuando HTTPS sea estable.                                                                                                                       | `0`           |
| `CONTACT_RATE_LIMIT` / `CONTACT_RATE_WINDOW_S` |     —     | Mensajes por cliente y ventana en segundos.                                                                                                                                                                                                                                         | `5` / `600` |
| `CONTACT_IPV6_PREFIX`                            |     —     | Las IPv6 comparten cupo por prefijo, para que rotar direcciones no evada el límite.                                                                                                                                                                                                | `64`          |
| `CONTACT_GLOBAL_LIMIT`                           |     —     | Tope de mensajes por hora entre todos los visitantes (`429` al superarlo).                                                                                                                                                                                                        | `100`         |
| `CONTACT_LOG_MAX_MB`                             |     —     | Tamaño máximo del archivo de mensajes (`503` al superarlo).                                                                                                                                                                                                                     | `50`          |
| `CONTACT_RETENTION_DAYS`                         |     —     | Los mensajes más antiguos se borran solos (al arrancar y una vez al día). `0` lo desactiva.                                                                                                                                                                                     | `365`         |
| `CONTACT_NOTIFY_WEBHOOK`                         |     —     | URL `https` que recibe un aviso (sin datos personales) por cada mensaje nuevo. Vacío = desactivado.                                                                                                                                                                              | vacío          |
| `METRICS_TOKEN`                                  |     —     | Token Bearer opcional para proteger `GET /api/metrics` en producción. Vacío = abierto.                                                                                                                                                                                          | vacío          |
| `MIN_FREE_DISK_MB`                               |     —     | Espacio libre mínimo para que `/api/status` responda `ok`.                                                                                                                                                                                                                     | `100`         |

<details>
<summary><b>Variables del backend</b> (ejecución sin Docker; la imagen ya trae valores para contenedores)</summary>

| Variable                  | Obligatoria | Descripción                                                                                       | Por defecto                        |
| ------------------------- | :---------: | -------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `APP_ENV`               |     —     | `development` activa recarga automática, `/docs` y CORS para Vite.                            | `production`                     |
| `HOST` / `PORT`       |     —     | Dirección de escucha. Usa `0.0.0.0` solo detrás de un proxy o firewall.                        | `127.0.0.1` / `8000`           |
| `CORS_ORIGINS`          |     —     | Orígenes extra permitidos, separados por coma.                                                    | vacío                             |
| `TRUST_PROXY`           |     —     | `1` para tomar la IP del cliente desde `X-Forwarded-For` (solo detrás de un proxy confiable). | desactivado                        |
| `FORWARDED_ALLOW_IPS`   |     —     | Proxies confiables (IPs o CIDR). Usa `*` solo si el proxy sobrescribe la cabecera, como Caddy.   | `127.0.0.1`                      |
| `CLIENT_IP_HEADER`      |     —     | Cabecera de un CDN con la IP real, por ejemplo `cf-connecting-ip`. Requiere `TRUST_PROXY=1`.   | vacío                             |
| `ENABLE_HSTS`           |     —     | `1` envía `Strict-Transport-Security`.                                                        | desactivado                        |
| `CONTACT_LOG`           |     —     | Archivo donde se guardan los mensajes.                                                             | `backend/contact_messages.jsonl` |
| `FRONTEND_DIST`         |     —     | Carpeta del build del frontend.                                                                    | `frontend/dist`                  |
| `SECURITY_HEADERS_FILE` |     —     | Política de cabeceras HTTP.                                                                       | `config/security-headers.json`   |

</details>

### Paso 2 · Ejecutar

<details open>
<summary><b>Opción A · Docker (recomendada)</b></summary>

```bash
docker compose up -d --build
```

Abre **http://localhost** (o `https://tudominio.cl` si configuraste `SITE_ADDRESS`).

```bash
docker compose ps                                          # estado y healthchecks
docker compose logs -f web                                 # registro de accesos (Caddy)
docker compose exec api cat /data/contact_messages.jsonl   # mensajes recibidos
```

</details>

<details>
<summary><b>Opción B · Desarrollo local</b> (recarga automática)</summary>

**Terminal 1: backend**

```bash
cd backend
python -m venv .venv
source .venv/bin/activate              # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install --require-hashes -r requirements-dev.lock
APP_ENV=development python -m app      # Windows PowerShell: $env:APP_ENV="development"; python -m app
```

**Terminal 2: frontend**

```bash
cd frontend
npm install
npm run dev
```

Abre **http://localhost:5173**. Vite redirige `/api` a `http://localhost:8000`, y la documentación de la API queda en `http://localhost:8000/docs`.

</details>

<details>
<summary><b>Opción C · Artefacto de producción sin Docker</b></summary>

```bash
cd frontend && npm ci && npm run build      # genera frontend/dist
cd ../backend && pip install --require-hashes -r requirements.lock
python -m app                               # producción por defecto
```

Abre **http://localhost:8000**: FastAPI sirve la API y el build compilado. Si quieres Caddy delante, sigue las instrucciones del encabezado de [`deploy/Caddyfile`](deploy/Caddyfile).

</details>

### Cómo funciona el acceso

- **No hay usuarios ni contraseñas.** El sitio es público y no tiene login, roles, recuperación de contraseña ni MFA. Por lo mismo, no hay credenciales que configurar ni que cambiar.
- **Quién ve los mensajes:** solo quien tiene acceso al servidor. El archivo se crea con permisos `0600` (solo lo lee el usuario del proceso), y en Docker vive en el volumen `contact-data`, que sobrevive a reconstrucciones.
- **Si falta configuración:** la API arranca con valores seguros (escucha solo en `127.0.0.1`, sin `/docs` y sin CORS externo). Si en producción falta el build del frontend, la portada responde `503` con un mensaje que indica ejecutar `npm run build`, y `/api/status` informa `degraded`.
- **Límites de seguridad:** 5 mensajes cada 10 minutos por IP (las IPv6 agrupadas por /64), 100 mensajes por hora en total, archivo de mensajes de 50 MB como máximo y cuerpo de 16 KB. El contador vive en memoria, por eso la API corre con **1 worker**.
- **Retención:** los mensajes se borran a los 12 meses (`CONTACT_RETENTION_DAYS`).

---

## 📖 Manual de uso

**Paso 1 · Ingresar.** Abre el sitio. La primera vez aparece una pantalla de arranque que pregunta *«¿Cómo quieres explorar este portafolio?»*. Elige **Perfil TI** si buscas detalle técnico o **Perfil RRHH** si prefieres lenguaje de negocio. El selector **ES / EN** de la esquina cambia el idioma. Ambos se pueden cambiar después desde la barra superior.

**Paso 2 · Seguir el tour.** Un tour de 6 pasos muestra las partes del escritorio. Avanza con **Siguiente**, vuelve con **Atrás**, cierra con **Saltar tour** o termina con **¡Listo!**. Para repetirlo, pulsa la tecla `?`.

**Paso 3 · Explorar las secciones.** Cada ícono del dock inferior abre una ventana: **Sobre mí**, **Para RRHH**, **Skills**, **Proyectos**, **Experiencia**, **Formación**, **Hobbies**, **Contacto** y **Terminal.exe**. También puedes usar las teclas `1` a `9` (se pueden desactivar desde `Ctrl` + `K` → «Desactivar atajos de una tecla»). El CV, el simulador, las notas técnicas, «Cómo está hecho» y las insignias se abren desde el núcleo **CORE** (menú radial en escritorio y panel inferior en celulares, con acceso rápido a búsqueda, progreso, sonido y guía), la paleta o la terminal. En cualquier momento puedes pulsar **Guía (?)** en la barra superior para ver qué hace cada botón y probarlo desde el mismo modal. Las ventanas se arrastran, se minimizan, se maximizan y se cierran con los botones de su barra o con `Esc`.

**Paso 4 · Ver el resumen rápido.** En la portada, pulsa **Recorrido de 60 s** para un resumen automático. Con **Ficha para RRHH** (perfil RRHH) o **Ver proyectos** (perfil TI) vas directo a lo principal, y con **Ver CV** abres el currículum para leerlo o descargarlo.

**Paso 5 · Buscar.** Pulsa el ícono de lupa o `Ctrl` + `K` y escribe, por ejemplo, «contacto», «logros» o «simulador». Usa las flechas para elegir y `Enter` para abrir.

**Paso 6 · Probar el simulador.** Abre **Simulador** desde la paleta o el núcleo **CORE**. Mueve **Hilos en paralelo (threads)**, activa **Caché de consultas** e **Índices en base de datos**, y pulsa **Ejecutar batch**. El reto es bajar el proceso a 10 minutos o menos.

**Paso 7 · Escribir al autor.** En **Contacto**, pulsa **Enviar un correo** o la dirección: se abre tu aplicación de correo con el destinatario y el asunto listos. Si no se abre (equipo sin correo configurado), haz clic o toca la dirección para seleccionarla y cópiala.

| Si ves este mensaje…                       | Qué hacer                                                                          |
| ------------------------------------------- | ----------------------------------------------------------------------------------- |
| «Esta sección no se pudo mostrar.»       | Pulsa **Reintentar**. Si dice «Revisa tu conexión», es un problema de red. |
| «Algo salió mal cargando el portafolio.» | Pulsa **Recargar página**.                                                   |

> [!TIP]
> En la **Terminal.exe**, escribe `help` para ver todos los comandos. Prueba `open proyectos`, `hobbies`, `lang en`, `rrhh` o `recorrido`. Tu avance aparece en el trofeo de la barra superior; desde **Insignias** puedes empezar de cero con **Reiniciar progreso**.

---

## 🔒 Seguridad

| Riesgo                                  | Cómo se mitiga                                                                                                                                                                                                                                                                           |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inyección de scripts (XSS)             | CSP con `script-src 'self'` más el hash SHA-256 del único script en línea, nunca `'unsafe-inline'` para scripts. `object-src 'none'` y `base-uri 'self'`. Los estilos sí permiten `'unsafe-inline'` porque Framer Motion anima atributos `style`.                         |
| Clickjacking                            | `X-Frame-Options: DENY` y `frame-ancestors 'none'`.                                                                                                                                                                                                                                   |
| Spam y bots                             | Campo honeypot invisible (`website`): si se completa, se responde `200` pero no se guarda nada. Además, límite de 5 envíos cada 10 minutos por IP (IPv6 agrupada por /64), cupo global de 100 por hora con `429` y `Retry-After`, y tope de 50 MB para el archivo de mensajes. |
| Evadir el límite falsificando la IP    | La IP se toma del último salto no confiable de `X-Forwarded-For`, y Caddy sobrescribe esa cabecera. Una cabecera de CDN solo se acepta si se configura explícitamente.                                                                                                                |
| Cuerpos enormes (agotar memoria)        | Sin `Content-Length` se responde `411`, y sobre 16 KB se responde `413`, antes de leer el cuerpo.                                                                                                                                                                                   |
| Texto engañoso o corrupto              | Se eliminan los caracteres de control y de dirección bidi. El emoji y los saltos de línea se conservan.                                                                                                                                                                                 |
| Exposición de datos personales         | El archivo se crea con permisos `0600`, el log nunca incluye el contenido del mensaje y la API responde con `Cache-Control: no-store`.                                                                                                                                                |
| Superficie expuesta                     | `/docs` y `/openapi.json` solo existen en desarrollo. CORS se limita al origen de Vite en desarrollo. Cualquier `/api/*` desconocido devuelve JSON `404`/`405`. Caddy quita la cabecera `Server`.                                                                             |
| Lectura de archivos fuera del build     | Las rutas se resuelven con `resolve()` + `is_relative_to`, y solo se sirven extensiones permitidas. Caddy responde `404` a `*.md`, `*.br` y `*.gz`.                                                                                                                           |
| Contenedor comprometido                 | La API (uid 10001) y Caddy (uid 10002) corren como usuarios sin privilegios; la API no publica puertos al host. Ambos contenedores usan sistema de archivos de solo lectura, `cap_drop: ALL`, `no-new-privileges` y límites de 1 CPU y 256 MB.                                       |
| Dependencias alteradas                  | Python se instala con `--require-hashes`. El CI ejecuta `pip-audit` y `npm audit`, y verifica que los lockfiles estén al día.                                                                                                                                                     |
| Navegación sin cifrar                  | Caddy envía HSTS con arranque gradual (`max-age=300`) y obtiene HTTPS automático al configurar un dominio.                                                                                                                                                                            |
| Datos personales en mensajes            | El sitio no recoge datos: el contacto es por `mailto:`. La API heredada `POST /api/contact` (sin uso desde el sitio) borra lo guardado a los 12 meses y avisa por webhook sin datos personales.                                                                                       |
| Exposición de métricas y cardinalidad | `GET /api/metrics` admite autenticación Bearer (`METRICS_TOKEN`, comparación en tiempo constante con `hmac.compare_digest`), responde `Cache-Control: no-store`, normaliza las rutas a un conjunto fijo (sin explosión de cardinalidad) y nunca expone PII.                    |

### Agregar tus fotos a Hobbies

1. Copia las imágenes a `frontend/public/img/hobbies/` (WebP o JPG, unos 1200 px de lado mayor y menos de 300 KB). Por ejemplo: `cwebp -q 82 -resize 1200 0 foto.jpg -o natacion-1.webp`.
2. Agrégalas a la lista `photos` del hobby en [`frontend/src/data/hobbies.js`](frontend/src/data/hobbies.js), con su texto alternativo en español e inglés y su tamaño real:
   ```js
   photos: [{ src: "/img/hobbies/natacion-1.webp", alt: "Nadando en la piscina", altEn: "Swimming laps", w: 1200, h: 900 }],
   ```
3. Ejecuta `npm run build`. Mientras un hobby no tenga fotos, muestra solo su ilustración animada; en desarrollo (`npm run dev`) aparece un aviso de dónde agregarlas.

---

## ✅ Calidad y pruebas

```bash
# backend/
python -m pytest     # 144 pruebas: 64 unitarias + 80 de integración HTTP
ruff check .         # lint de Python (incluye reglas de seguridad tipo bandit)

# frontend/
npm run lint         # oxlint con cero advertencias permitidas
npm run build        # bundle + pre-render (verifica 18 viewports) + Brotli/gzip + CSP
```

Las pruebas cubren las reglas del dominio (limpieza de texto y validación de email), los casos de uso con dobles de prueba, el rate limiter (incluida la rotación de IPv6 y el cupo global), el honeypot, los intentos de falsificar la IP, la retención y el webhook de avisos, las métricas en memoria (cardinalidad acotada, histogramas, formato Prometheus/JSON, Bearer token y cero PII), las cabeceras de seguridad, la CSP con hash, la entrega de archivos precomprimidos, ETag y `304`, el path traversal y los `404` honestos.

El CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) ejecuta todo esto en Linux, macOS y Windows en cada push a `main` y en cada pull request, con las Actions y las imágenes base fijadas por SHA y digest. Audita ambos lockfiles de Python. Después construye el stack Docker y hace un smoke test a través de Caddy (incluye el PDF del CV, HSTS, logs de acceso y que Caddy no corra como root). Dependabot propone actualizaciones semanales.

---

## 📁 Estructura del proyecto

```text
.
├── backend/                 API en Python (FastAPI + Granian)
│   ├── app/
│   │   ├── domain/          Entidades, reglas de validación y puertos (sin dependencias)
│   │   ├── application/     Casos de uso: SubmitContact y SystemStatus
│   │   ├── adapters/        Entrada HTTP (rutas, seguridad, métricas, proxy, SPA) y salida (JSONL, rate limiter, métricas en memoria)
│   │   ├── config.py        Configuración desde variables de entorno
│   │   └── main.py          Raíz de composición: create_app()
│   └── tests/               Pruebas unitarias e integración
├── frontend/                SPA en React + Vite + Tailwind
│   ├── src/
│   │   ├── app/             Gestor de ventanas, contextos, layout y ErrorBoundary
│   │   ├── components/      Barra superior, dock, ventana flotante, portada y fondo
│   │   ├── windows/         Contenido de cada ventana (carga bajo demanda)
│   │   ├── overlays/        Paleta de comandos, tours, guía de botones, menú CORE e insignias
│   │   ├── data/            Textos del portafolio (perfil TI y RRHH)
│   │   ├── lib/             Utilidades: almacenamiento, sonido, focus trap
│   │   └── styles/          Tema, fuentes y colores
│   ├── public/              Fuentes, imágenes, service worker y robots.txt
│   └── scripts/             Post-build: pre-render, compresión y CSP para Caddy
├── config/                  Política única de cabeceras de seguridad
├── deploy/                  Caddyfile y cabeceras generadas para Caddy
├── docs/
│   ├── auditoria/           Auditorías técnicas y propuestas (histórico)
│   └── screenshots/         Capturas de este README
├── .github/workflows/       Pipeline de CI
├── Dockerfile               Multi-stage: frontend → dependencias → api / web
└── docker-compose.yml       Stack de producción: Caddy + API
```

---

## ❓ Preguntas frecuentes

<details>
<summary><b>¿El sitio guarda o modifica mis datos?</b></summary>

No. El sitio no tiene formularios: el contacto se hace por correo desde tu propia aplicación. Tus preferencias e insignias quedan en tu propio navegador (`localStorage`) y no se envían. El sitio no usa cookies ni servicios de analítica de terceros.

</details>

<details>
<summary><b>¿Pueden usarlo varias personas a la vez?</b></summary>

Sí. Es un sitio público y cada visitante tiene su propio progreso en su navegador. La única restricción compartida es el límite de mensajes por IP, y personas que salen a internet con la misma IP (por ejemplo, una oficina) comparten ese límite.

</details>

<details>
<summary><b>No arranca o veo «El frontend no está compilado»</b></summary>

Sin Docker, ejecuta `npm run build` en `frontend/` antes de `python -m app`. Con Docker, revisa `docker compose ps`: el contenedor `web` espera a que `api` esté *healthy*. Si el puerto 80 está ocupado, define `HTTP_PORT=8080` en `.env` y abre `http://localhost:8080`.

</details>

<details>
<summary><b>Olvidé la contraseña, ¿cómo entro?</b></summary>

No hace falta: el sitio no tiene cuentas ni contraseñas. Para leer los mensajes recibidos necesitas acceso al servidor, por ejemplo `docker compose exec api cat /data/contact_messages.jsonl`.

</details>

<details>
<summary><b>Me aparece «Enviaste varios mensajes seguidos»</b></summary>

Alcanzaste el límite de 5 mensajes en 10 minutos. El propio mensaje indica cuántos minutos esperar. El contador se reinicia si se reinicia la API, porque vive en memoria.

</details>

---

## 🔭 Limitaciones conocidas y próximos pasos

| Hoy                                                                                                                                                                                                                            | Evolución propuesta                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| El rate limiter vive en memoria: obliga a 1 worker y se reinicia con la API.                                                                                                                                                   | Un adaptador `RateLimiter` sobre Redis para escalar horizontalmente sin tocar el dominio.                        |
| Los mensajes se guardan en un archivo JSONL y se leen por consola. No hay aviso al recibirlos.                                                                                                                                 | Un adaptador que además notifique por email, o un repositorio sobre PostgreSQL con un panel de lectura protegido. |
| El frontend se valida con lint y build (incluida la verificación de layout), pero no hay pruebas E2E automáticas en el CI.                                                                                                   | Incorporar al CI el script de Playwright que ya existe en `docs/auditoria/e2e.mjs`.                              |
| Los textos del portafolio están en el código (`frontend/src/data/`), en dos archivos por idioma (`content.js` / `content.en.js`, `hr.js` / `hr.en.js`): un cambio debe hacerse en ambos y requiere un nuevo build. | Moverlos a archivos de contenido (JSON o Markdown) editables sin tocar componentes.                                |
| El repositorio no declara una licencia.                                                                                                                                                                                        | Agregar un archivo `LICENSE` que indique cómo puede reutilizarse el código.                                    |

---

<div align="center">
