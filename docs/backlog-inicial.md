# Backlog Inicial de Desarrollo — Sistema "El Buen Vecino"

> **Metodología:** Kanban / Scrum (Sprints de 2 semanas)  
> **Equipo (4 roles):** Frontend (`FE`), Backend + IA (`BE-AI`), Cloud / DevOps (`DEVOPS`), QA / Monitoreo (`QA`)

---

## Tablero Kanban — Estado Actual (Día 0)

| Backlog | To Do (Sprint 1) | In Progress | Review | Done (Sprint 0 - Contrato Día 0) |
|---|---|---|---|---|
| #13 Reportes financieros avanzados | #07 Frontend: Pantalla POS de caja rápida | | | #01 Diseño de esquema relacional PostgreSQL y migraciones (`BE-AI`) |
| #14 Soporte multi-tienda en UI | #08 Frontend: Dashboard de alertas de inventario e IA | | | #02 Contrato de API OpenAPI 3.0 (`docs/api-contract.yaml`) (`BE-AI`) |
| #15 Integración con impresora térmica de tickets | #09 DevOps: Configuración de VM Oracle Cloud + Docker Compose | | | #03 Esquemas Zod compartidos (`src/lib/schemas/`) (`BE-AI`) |
| #16 Notificaciones automáticas por WhatsApp a proveedores | #10 QA: Test suite de integración transaccional para ventas | | | #04 Set completo de datos Mock realistas (`mocks/*.json`) (`BE-AI`) |
| #17 Pronóstico de demanda por estacionalidad (clima/feriados) | #11 Backend: Integración con OpenRouter API (Llama 3) | | | #05 Triggers atómicos de descuento de stock con `SELECT FOR UPDATE` (`BE-AI`) |
| | #12 DevOps: Configuración de Prometheus + Grafana | | | #06 Setup base Next.js 15, RLS policies y ADRs (`BE-AI`) |

---

## Detalle de Issues por Sprint

### Sprint 0: Contrato y Fundamentos de Arquitectura (Completado 100%)

#### [DONE] Issue #01 — Diseño de Esquema Relacional e Idempotencia en Supabase
- **Rol:** `BE-AI`
- **Descripción:** Diseñar las 9 tablas base (`stores`, `user_profiles`, `categories`, `suppliers`, `products`, `sales`, `sale_items`, `inventory_movements`, `prediction_alerts`) con soporte multi-tienda y soft delete.
- **Criterios de Aceptación:**
  - 11 archivos de migración SQL numerados e idempotentes en `supabase/migrations/`.
  - Índices de performance para SKU, stock crítico y fechas.
  - Diagrama ER en Mermaid generado en `docs/er-diagram.md`.

#### [DONE] Issue #02 — Definición del Contrato OpenAPI 3.0
- **Rol:** `BE-AI`
- **Descripción:** Redactar la especificación completa OpenAPI 3.0 con todos los endpoints requeridos por el sistema.
- **Criterios de Aceptación:**
  - Documento `docs/api-contract.yaml` válido.
  - Definición de esquemas de request/response y códigos de error estándar (200, 201, 400, 401, 403, 404, 409, 422, 500).

#### [DONE] Issue #03 — Implementación de Esquemas Zod Compartidos
- **Rol:** `BE-AI` / `FE`
- **Descripción:** Crear los validadores de esquema Zod en `src/lib/schemas/` como única fuente de verdad tipada para el backend y formularios frontend.
- **Criterios de Aceptación:**
  - Cero duplicación de tipos manuales (`z.infer<typeof ...>`).
  - Validación de campos requeridos, emails, SKUs y límites numéricos.

#### [DONE] Issue #04 — Generación de Mocks Realistas
- **Rol:** `BE-AI`
- **Descripción:** Proveer archivos JSON (`mocks/*.json`) con datos realistas de minimarket para desbloquear el desarrollo de Frontend y pruebas de QA.
- **Criterios de Aceptación:**
  - Mocks de productos (con perecibles y bajo stock), ventas, auditoría y alertas de IA.
  - Estructura 100% idéntica a las respuestas de la API real.

#### [DONE] Issue #05 — Integridad Transaccional y Trigger de Stock
- **Rol:** `BE-AI`
- **Descripción:** Implementar trigger PostgreSQL con `SELECT ... FOR UPDATE` para descontar stock de forma atómica y evitar condiciones de carrera entre cajeros concurrentes.
- **Criterios de Aceptación:**
  - Rollback inmediato si el stock es insuficiente (código 409).
  - Inserción automática del movimiento en `inventory_movements`.

---

### Sprint 1: Integración, Frontend POS y Despliegue Base

#### [TO DO] Issue #07 — Frontend: Módulo de Punto de Venta (POS) para Cajeros
- **Rol:** `FE`
- **Descripción:** Construir la interfaz de caja rápida para búsqueda de productos por SKU/nombre, escaneo, adición a carrito y cobro (efectivo/Yape/tarjeta).
- **Dependencias:** Utilizar `src/lib/schemas/sales.ts` y `mocks/products.json` o endpoint `/api/sales`.
- **Criterios de Aceptación:**
  - Tiempo de registro de venta < 1 segundo en UI.
  - Manejo amigable de error `INSUFFICIENT_STOCK`.

#### [TO DO] Issue #08 — Frontend: Dashboard de Inventario y Alertas de IA para Dueño
- **Rol:** `FE`
- **Descripción:** Construir el panel de control del dueño con semáforos de stock bajo, listado de productos perecibles y visor de alertas de predicción.
- **Dependencias:** `src/lib/schemas/predictions.ts`, endpoints `/api/predictions/alerts`.
- **Criterios de Aceptación:**
  - Botón para disparar análisis manual de IA (`/api/predictions/analyze`).
  - Capacidad de marcar alertas como resueltas.

#### [TO DO] Issue #09 — DevOps: Despliegue en Oracle Cloud IaaS (VM Always Free)
- **Rol:** `DEVOPS`
- **Descripción:** Levantar la aplicación Next.js contenerizada con Docker Compose en la VM de Oracle Cloud.
- **Dependencias:** `docker/Dockerfile` y `docker-compose.yml`.
- **Criterios de Aceptación:**
  - Contenedor con reinicio automático (`restart: unless-stopped`).
  - SSL/HTTPS configurado con proxy inverso Caddy o Nginx.

#### [TO DO] Issue #10 — QA: Suite de Pruebas de Carga y Concurrencia
- **Rol:** `QA`
- **Descripción:** Ejecutar pruebas de estrés sobre `/api/sales` simulando 2 cajeros vendiendo el último item disponible al mismo milisegundo para verificar la ausencia de condiciones de carrera.
- **Criterios de Aceptación:**
  - Exactamente 1 venta aprobada y 1 venta rechazada con `INSUFFICIENT_STOCK`.
  - Consistencia matemática en `stock_quantity` y `inventory_movements`.
