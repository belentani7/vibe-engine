# BELENTANI · Vibe Engine

**Demo:** [GitHub Pages](https://belentani7.github.io/vibe-engine/) · [Vercel](https://vibe-engine-chi.vercel.app) · [www.belentani.es/vibe-engine](https://www.belentani.es/vibe-engine/)

![Vibe Engine — galaxia procedural en WebGL2](docs/preview.png)

<sub>Captura real del build de producción en Chrome headless con rasterizador software; por eso la calidad adaptativa se resuelve como <code>baja</code>.</sub>

Un núcleo galáctico procedural en tiempo real: **WebGL2 + Three.js + GLSL**, audio reactivo a **432 Hz** y calidad adaptativa por dispositivo. Construido para durar en hardware modesto (incluida una Intel UHD 620) sin sacrificar presencia visual.

![stack](https://img.shields.io/badge/WebGL2-Three.js-7cf7ff?style=flat-square)
![lang](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square)
![java](https://img.shields.io/badge/Java-21-orange?style=flat-square)
![build](https://img.shields.io/badge/Vite-8-646cff?style=flat-square)
![tests](https://img.shields.io/badge/Vitest-17%20tests-6e9f18?style=flat-square)
![tests](https://img.shields.io/badge/JUnit-16%20tests-25a162?style=flat-square)
![deploy](https://img.shields.io/badge/GitHub%20Pages-live-2ea44f?style=flat-square)
![vercel](https://img.shields.io/badge/Vercel-live-000000?style=flat-square)
[![CI](https://github.com/belentani7/vibe-engine/actions/workflows/ci.yml/badge.svg)](https://github.com/belentani7/vibe-engine/actions/workflows/ci.yml)

---

## Qué es

Una sola escena, sin dependencias de red en runtime:

- **Galaxia espiral procedural** de hasta 240 000 partículas generadas de forma determinista (`seed = 432`).
- **Shaders GLSL propios**: tamaño de punto por perspectiva, parpadeo por fase y núcleo luminoso aditivo.
- **Audio reactivo opcional**: drone a 216 / 432 / 648 Hz con analizador en tiempo real que modula brillo, bloom y velocidad de rotación. Solo se activa con un gesto del usuario.
- **Calidad adaptativa**: elige entre `ultra`, `alta`, `media` y `baja` según núcleos, DPR, ancho de viewport, soporte de WebGL2 y `prefers-reduced-motion`.
- **Accesibilidad**: controles con etiqueta, `aria-pressed`, foco visible, `prefers-reduced-motion`, fallback sin WebGL y aviso ante pérdida de contexto.
- **Gestión de ciclo de vida**: pausa al ocultar la pestaña, `dispose()` completo de geometrías, materiales, composer y audio.

## Controles

| Acción | Ratón / teclado |
| --- | --- |
| Orbitar | arrastrar |
| Zoom | rueda |
| Sonido | botón `01` o tecla `S` |
| Pausa | botón `02` o `Espacio` |
| Pantalla completa | botón `03` o tecla `F` |

## Arranque

```bash
npm install
npm run dev        # http://localhost:5173
```

Producción:

```bash
npm run build
npm run preview
```

## API Java 21 (opcional)

El directorio [`server/`](server/README.md) contiene un servicio **Spring Boot 3.5** que replica el contrato determinista del renderer:

```bash
mvn -B -ntp -f server/pom.xml verify
java -jar server/target/vibe-engine-api-1.0.0.jar
# GET  /api/v1/health
# GET  /api/v1/galaxy/config
# POST /api/v1/galaxy/points
# POST /api/v1/quality/evaluate
# GET  /swagger-ui.html
```

Incluye validación Jakarta, manejo de errores sin fugas, OpenAPI, CORS y `Dockerfile` multi-stage. **16 tests** JUnit/MockMvc cubren determinismo, límites, validación y las cuatro resoluciones de calidad.

## Auditoría de repositorios (200)

`tools/clone-audit-dedupe.ps1` clona en shallow los repositorios de una cuenta, calcula SHA-256 y detecta duplicación cruzada **sin borrar nada**. Informe completo: [`audit/REPORT.md`](audit/REPORT.md) · [`audit/report.json`](audit/report.json).

Resultado del 2026-12-06: **197 repos auditados**, 0 fallos, 3 omitidos por tamaño (>120 MB), **429 hashes duplicados** entre repos, **40 pares** con contenido compartido, 1 candidato claro a archivar (`belentani-Omega`) y **139 repos sin código de texto** (posibles placeholders). Hallazgo de seguridad: `belentani-school-unificado/firebase-applet-config.json` contiene una API key de Google/Firebase; conviene restringirla por referrer y API.

## Verificación

```bash
npm run typecheck                      # tsc --noEmit (strict)
npm run test:run                       # Vitest: 17 tests
npm run build                          # bundle de producción
npm run check                          # typecheck + tests + build
mvn -B -ntp -f server/pom.xml verify   # Java: 16 tests + jar
```

La integración continua (`.github/workflows/ci.yml`) ejecuta ambos mundos en cada push y pull request. El despliegue (`.github/workflows/deploy.yml`) publica `dist/` en GitHub Pages. En Vercel el proyecto está desplegado en [vibe-engine-chi.vercel.app](https://vibe-engine-chi.vercel.app); los metadatos exportados viven en [`docs/vercel-projects.json`](docs/vercel-projects.json) y [`docs/vercel-deployment.json`](docs/vercel-deployment.json).

## Arquitectura

```
src/
├── main.ts                 # arranque + fallback fatal
├── styles.css              # HUD editorial, responsive, reduced-motion
├── app/
│   ├── App.ts              # orquestación: escena, loop, resize, ciclo de vida
│   └── quality.ts          # perfil de calidad determinista (testeable)
├── scene/
│   ├── galaxy.ts           # BufferGeometry + ShaderMaterial (GLSL)
│   ├── starfield.ts        # estrellas de fondo
│   └── postfx.ts           # EffectComposer + UnrealBloom + OutputPass
├── audio/
│   └── ambient.ts          # drone 432 Hz + AnalyserNode (opt-in)
├── ui/
│   └── hud.ts              # overlay accesible y estado
└── utils/
    └── math.ts             # clamp, lerp, damp, PRNG mulberry32, espiral

server/                     # API Java 21 + Spring Boot 3.5
├── pom.xml
├── Dockerfile
└── src/
    ├── main/java/com/belentani/vibeengine/
    │   ├── api/            # controller, DTOs, exception handler
    │   ├── domain/         # GalaxyService, QualityService, Mulberry32
    │   └── config/         # OpenAPI, CORS
    └── test/java/          # JUnit 5 + MockMvc
```

## Decisiones de rendimiento

- `devicePixelRatio` limitado por perfil (máx. 2) para no renderizar a 4K en un panel 1080p.
- Bloom **solo** en perfiles `ultra`/`alta`; en el resto se renderiza directo.
- El loop se detiene con la pestaña oculta y `delta` se limita a 50 ms para evitar saltos.
- Geometría generada una vez; el movimiento ocurre en shader y en una rotación de grupo.

## Alcance y límites

- La demo desplegada es **estática**: no recoge datos, no usa cookies y no llama a servicios externos. El API Java es un módulo opcional y no está hosteado públicamente.
- El audio es un drone sintético generado en el navegador; no reproduce archivos.
- Los números de partículas son presupuestos de render, no benchmarks universales: el rendimiento real depende de GPU, driver y resolución.

## Autor

**Pedro Belentani** — `belentani7` · [github.com/belentani7](https://github.com/belentani7) · Barcelona / São Paulo

Construido con agentes de IA y revisión humana. Licencia del repositorio: ver `package.json`.
