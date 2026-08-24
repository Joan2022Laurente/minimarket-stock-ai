# 🏪 Sistema de Gestión de Inventario con Predicción IA — "El Buen Vecino"

[![CI Status](https://github.com/el-buen-vecino/inventory-system/actions/workflows/ci.yml/badge.svg)](https://github.com/el-buen-vecino/inventory-system/actions)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-blue.svg)](https://www.typescriptlang.org/)
[![Next.js 15](https://img.shields.io/badge/Next.js-15%20(App%20Router)-black.svg)](https://nextjs.org/)
[![Supabase PostgreSQL](https://img.shields.io/badge/Database-Supabase%20PostgreSQL%20%2B%20RLS-green.svg)](https://supabase.com/)
[![OpenRouter](https://img.shields.io/badge/AI-OpenRouter%20(Llama%203.3)-purple.svg)](https://openrouter.ai/)

Sistema cloud de gestión de inventario, registro transaccional de ventas (< 1s) y predicción preventiva de quiebres de stock y merma perecible para el minimarket **"El Buen Vecino"**.

---

## 🎯 Problema de Negocio Resuelto

1. **Quiebres de stock de alta rotación (leche, pan, huevos):** Pérdida recurrente de clientes por falta de productos básicos. Se resuelve con **descuento atómico en tiempo real** y **predicciones de IA** que alertan antes de que el stock llegue a cero.
2. **Sobrestock y vencimiento de perecibles:** Pérdida financiera por productos caducados en estante. Se resuelve con **trazabilidad de fechas de expiración** y **alertas de merma asistidas por IA**.
3. **Control de roles y seguridad:** 1 Dueño/Administrador (acceso total a costos, márgenes y auditoría) + 2 Cajeros (caja rápida, sin visibilidad de datos financieros confidenciales mediante **Row Level Security** a nivel de base de datos).

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología | Propósito |
|---|---|---|
| **Frontend & Backend** | Next.js 15 (App Router), React 19, TypeScript estricto | Monorepo modular con API Routes desacopladas |
| **Estilos** | Tailwind CSS | Interfaz moderna y responsive |
| **Base de Datos & Auth** | Supabase (PostgreSQL 15 + RLS + Triggers) | Persistencia, atomicidad ACID y seguridad multi-rol |
| **Validación de Esquemas** | Zod | Única fuente de verdad tipada para Frontend y Backend |
| **IA / Predicción** | OpenRouter (`meta-llama/llama-3.3-70b-instruct`) | Detección de quiebres, merma y sugerencias de compra |
| **Contenedores** | Docker + Docker Compose | Despliegue reproducible en contenedor único |
| **Infraestructura** | Oracle Cloud VM (Always Free IaaS) | Hospedaje en nube Always Free |
| **Control de Versiones** | GitHub (Git Flow + Conventional Commits + Actions) | CI/CD automatizado con validación estricta |

---

## 📂 Estructura del Repositorio

```
.
├── .github/
│   ├── ISSUE_TEMPLATE/            # Plantillas para features y bugs
│   ├── PULL_REQUEST_TEMPLATE.md   # Checklist obligatorio de PR
│   └── workflows/
│       └── ci.yml                 # GitHub Actions (Lint, Typecheck, Build)
├── docker/
│   └── Dockerfile                 # Multi-stage production build (Node 20 Alpine)
├── docs/
│   ├── api-contract.yaml          # Especificación OpenAPI 3.0 completa (18 endpoints)
│   ├── er-diagram.md              # Diagrama ER en Mermaid y análisis relacional
│   ├── backlog-inicial.md         # Tablero Kanban con historias de Sprint 0 y 1
│   └── decisions/                 # Architecture Decision Records (ADRs)
│       ├── ADR-001-multi-store.md
│       ├── ADR-002-stock-trigger.md
│       ├── ADR-003-rls.md
│       ├── ADR-004-soft-delete.md
│       ├── ADR-005-zod-source-of-truth.md
│       └── ADR-006-openrouter-strategy.md
├── mocks/                         # Datos de prueba realistas para Frontend/QA
│   ├── products.json              # 25 productos (perecibles, críticos, inactivos)
│   ├── sales.json                 # Historial de ventas multi-item y métodos de pago
│   ├── inventory-movements.json   # Auditoría de entradas, salidas y ajustes
│   └── alerts.json                # Alertas predictivas de IA (stockout, merma, sobrestock)
├── src/
│   ├── app/
│   │   ├── api/                   # API Routes (Backend desacoplado)
│   │   │   ├── auth/              # /login, /logout, /me
│   │   │   ├── products/          # CRUD, /low-stock, [id]
│   │   │   ├── categories/        # CRUD categorías
│   │   │   ├── suppliers/         # CRUD proveedores
│   │   │   ├── sales/             # Registro transaccional de venta, historial
│   │   │   ├── inventory/         # /movements, /restock, /adjustment
│   │   │   └── predictions/       # /analyze (IA OpenRouter), /alerts, /resolve
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── config/
│   │   └── env.ts                 # Validación de variables de entorno con Zod
│   ├── lib/
│   │   ├── ai/
│   │   │   └── openrouter.ts      # Cliente OpenRouter Llama 3 + Fallback heurístico
│   │   ├── schemas/               # Esquemas Zod (Única fuente de verdad)
│   │   │   ├── auth.ts
│   │   │   ├── categories.ts
│   │   │   ├── common.ts
│   │   │   ├── enums.ts
│   │   │   ├── inventory.ts
│   │   │   ├── predictions.ts
│   │   │   ├── products.ts
│   │   │   ├── sales.ts
│   │   │   └── suppliers.ts
│   │   ├── supabase/
│   │   │   ├── admin.ts           # Cliente administrativo (Service Role)
│   │   │   ├── client.ts          # Cliente browser (Anon Key)
│   │   │   └── server.ts          # Cliente server (SSR / Cookies)
│   │   └── utils/
│   │       ├── api-response.ts    # Helpers de respuesta estándar (success/error/validation)
│   │       └── auth-helpers.ts    # Extracción de usuario y validación de roles
│   └── types/
│       └── index.ts               # Tipos TypeScript 100% inferidos de Zod
├── supabase/
│   └── migrations/                # 11 migraciones SQL numeradas e idempotentes
├── .env.example
├── docker-compose.yml
├── package.json
└── tsconfig.json
```

---

## 🚀 Inicio Rápido

### 1. Prerrequisitos
- **Node.js:** `>= 20.x`
- **Docker y Docker Compose** (para despliegue contenerizado)
- Cuenta o proyecto en **Supabase** (o CLI local)

### 2. Configurar Variables de Entorno
Copia el archivo de ejemplo y configura tus credenciales:
```bash
cp .env.example .env.local
```

Variables principales en `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://erjnbkvxppaugiuihcbz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_MODEL=meta-llama/llama-3.3-70b-instruct:free
DEFAULT_STORE_ID=00000000-0000-0000-0000-000000000001
```

### 3. Ejecutar en Modo Desarrollo
```bash
npm install
npm run dev
```
La aplicación estará disponible en `http://localhost:3000`.

### 4. Ejecutar con Docker Compose (Producción / VM)
```bash
docker-compose up -d --build
```

---

## 🗄️ Ejecución de Migraciones en Supabase

Las migraciones en `supabase/migrations/` están ordenadas cronológicamente para garantizar idempotencia:

| Migración | Contenido |
|---|---|
| `20240101000000_create_enums.sql` | Tipos ENUM (`user_role`, `product_unit`, `payment_method`, etc.) |
| `20240101000001_create_stores.sql` | Tabla `stores` (Multi-tienda día 0) |
| `20240101000002_create_user_profiles.sql` | Tabla `user_profiles` vinculada a `auth.users` |
| `20240101000003_create_categories.sql` | Tabla `categories` con unicidad por tienda |
| `20240101000004_create_suppliers.sql` | Tabla `suppliers` con soporte de soft-delete |
| `20240101000005_create_products.sql` | Tabla `products` con precios, stock, umbrales e índices |
| `20240101000006_create_sales.sql` | Tablas `sales` y `sale_items` con snapshot inmutable |
| `20240101000007_create_inventory.sql` | Tabla `inventory_movements` para auditoría y IA |
| `20240101000008_create_predictions.sql` | Tabla `prediction_alerts` para alertas de IA |
| `20240101000009_create_triggers.sql` | Trigger atómico con `SELECT FOR UPDATE` para descontar stock |
| `20240101000010_create_rls_policies.sql` | Políticas RLS para `owner` y `cashier` + vista segura |
| `20240101000011_seed_initial_data.sql` | Datos semilla de tienda, categorías, proveedores y catálogo |

### Aplicar migraciones con Supabase CLI:
```bash
# Vincular a tu proyecto Supabase Cloud
npx supabase link --project-ref erjnbkvxppaugiuihcbz

# Aplicar todas las migraciones en orden
npx supabase db push
```

---

## 📡 Contrato de API y Mocks para Frontend

El contrato de API está formalizado en [`docs/api-contract.yaml`](docs/api-contract.yaml) (OpenAPI 3.0).

### Formato Estándar de Respuesta de la API

**Éxito:**
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2026-08-24T12:00:00.000Z",
    "pagination": { "total": 25, "page": 1, "limit": 20, "totalPages": 2, "hasMore": true }
  }
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Stock insuficiente para producto SKU-LEC-001 (Disponible: 2, Solicitado: 5)",
    "details": { "productId": "...", "available": 2, "requested": 5 },
    "timestamp": "2026-08-24T12:00:00.000Z"
  }
}
```

### Mocks Listos para Usar en Frontend:
Los archivos en `mocks/` tienen exactamente el mismo shape que la API:
- `mocks/products.json`
- `mocks/sales.json`
- `mocks/inventory-movements.json`
- `mocks/alerts.json`

---

## 🌿 Flujo de Trabajo Git y Commits

### Estrategia de Ramas
```
main (protegida, solo despliegues estables vía PR con review)
  └── develop (rama de integración)
        ├── feature/backend-api-<modulo>
        ├── feature/frontend-pos-<pantalla>
        └── fix/<descripcion-bug>
```

### Convención de Commits (Conventional Commits)
- `feat:` Nuevas funcionalidades (ej. `feat(sales): add atomic stock deduction trigger`)
- `fix:` Correcciones de bugs (ej. `fix(auth): handle expired jwt token in middleware`)
- `docs:` Cambios en documentación o contratos (ej. `docs(api): update openapi specs for inventory adjustment`)
- `chore:` Tareas de configuración o dependencias (ej. `chore: update dependencies`)
- `test:` Nuevas pruebas automatizadas (ej. `test(sales): add concurrency stress tests`)

---

## 👥 Equipo y Roles

- **Frontend:** Desarrollo de UI en Next.js / Tailwind (Punto de Venta de Cajero y Dashboard de Dueño).
- **Backend + IA (Este repositorio):** Base de datos, RLS, triggers atómicos, API routes, validaciones Zod y motor de inferencia OpenRouter.
- **Cloud / DevOps:** Despliegue en VM Oracle Cloud, Docker Compose, SSL, configuración de puertos y red.
- **QA / Monitoreo:** Pruebas de carga con K6/Postman, observabilidad con Prometheus y paneles en Grafana.
