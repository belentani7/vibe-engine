# Vibe Engine API (Java 21)

Servicio Spring Boot 3.5 que expone el mismo contrato determinista que el renderer TypeScript: dado un `seed`, genera la misma estructura de galaxia y resuelve el mismo presupuesto de calidad.

## Arranque

```bash
# tests + jar
mvn -B -ntp -f server/pom.xml verify

# ejecutar
java -jar server/target/vibe-engine-api-1.0.0.jar
# http://localhost:8080
```

Docker:

```bash
docker build -t vibe-engine-api server
docker run --rm -p 8080:8080 vibe-engine-api
```

CI publishes the image to GHCR on every change under `server/`:

```bash
docker pull ghcr.io/belentani7/vibe-engine-api:latest
docker run --rm -p 8080:8080 ghcr.io/belentani7/vibe-engine-api:latest
```

The package is pushed by `GITHUB_TOKEN`; set its visibility to **public** in the package
settings if anonymous pulls are desired.

## Endpoints

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Estado, versión y runtime Java |
| `GET` | `/api/v1/galaxy/config` | Parámetros por defecto para un `seed` |
| `POST` | `/api/v1/galaxy/points` | Puntos espirales deterministas (máx. 20 000) |
| `POST` | `/api/v1/quality/evaluate` | Perfil de calidad a partir de señales del dispositivo |
| `GET` | `/v3/api-docs` | OpenAPI 3 |
| `GET` | `/swagger-ui.html` | Swagger UI |
| `GET` | `/actuator/health` | Health probe |

### Ejemplos

```bash
curl -s localhost:8080/api/v1/health

curl -s "localhost:8080/api/v1/galaxy/config?seed=432&arms=4&radius=10&particleBudget=50000"

curl -s -X POST localhost:8080/api/v1/galaxy/points \
  -H 'Content-Type: application/json' \
  -d '{"seed":432,"particleCount":1000,"arms":4}'

curl -s -X POST localhost:8080/api/v1/quality/evaluate \
  -H 'Content-Type: application/json' \
  -d '{"devicePixelRatio":1.0,"hardwareConcurrency":16,"reducedMotion":false,"viewportWidth":1600,"webgl2":true,"gpuTier":"discrete"}'
```

## Contrato de calidad

La lógica replica `src/app/quality.ts`:

| Señal | Peso |
| --- | --- |
| `hardwareConcurrency >= 8` / `>= 4` | +2 / +1 |
| `devicePixelRatio <= 1.5` | +1 |
| WebGL2 disponible | +1 |
| `viewportWidth >= 1200` | +1 |
| `reducedMotion` | techo 1 |
| GPU integrada | techo 2 |
| GPU software | techo 0 |

`score >= 4` → `ultra` (240k partículas, bloom), `3` → `high` (150k), `2` → `medium` (90k), resto → `low` (45k).

## Límites

- El endpoint de puntos limita a 20 000 por petición para evitar respuestas gigantes; el renderer usa hasta 240 000 generados en el cliente.
- No hay persistencia ni autenticación: es una API de configuración sin estado.
- Errores devuelven `{code, message, details, timestamp}` sin stack traces ni rutas del servidor.
