# Contribuir a KOIN

## Ramas y revisiones

1. Crea una rama `feature/<nombre>` desde `develop`. Ejemplos: `feature/tema`, `feature/modelo-relacional` y `feature/filtros-transacciones`.
2. Abre un PR hacia `develop` con el hito, el alcance y las pruebas. Si el cambio afecta el contrato HTTP o una migración, indica qué consumidores o datos necesitan revisión.
3. Resuelve las conversaciones y comprueba las verificaciones automáticas disponibles. Para integrar en `develop` se exige una aprobación humana. Para integrar en `main` se exigen dos. Cuando la integración de Codex esté habilitada, `@codex review` aporta una revisión adicional.
4. Usa **Squash and merge**. Conserva en el PR la trazabilidad de los cambios y de sus autores. El paso final a producción se hace con un PR de `develop` a `main`.

## Hitos de diciembre de 2026

| Fecha | Mensaje propuesto | Evidencia del hito |
| --- | --- | --- |
| 1 de diciembre | `feat(setup): inicializar arquitectura de KOIN` | Repositorio público, `main` y `develop`, carpetas por módulo en React, tema claro y oscuro en Material UI, CSS personalizado y arranque de Express con conexión a PostgreSQL. |
| 3 de diciembre | `feat(api): integrar modelo relacional y API` | Migraciones y relaciones verificables, CRUD de usuarios, categorías y transacciones, autenticación JWT y Swagger. |
| 4 de diciembre | `feat(frontend): integrar módulos y dashboard` | Custom hooks conectados a la API, formularios y tablas filtrables, dashboard responsivo y ramas de trabajo integradas en `develop`. |
| 7 de diciembre | `feat(release): publicar KOIN como PWA` | Manifiesto y service worker, PWA instalable, frontend en Vercel, backend con Swagger en Render, URL de ambos servicios en el README y PR final de `develop` a `main`. |

Los cuatro hitos se identifican por sus commits y sus PR. El historial de integración de `develop` documenta el trabajo por módulos. Para la entrega, el README reúne integrantes, descripción, DER, instalación local, variables de entorno y URL de producción. La exposición presencial del 7 de diciembre tiene un máximo de 20 minutos.
