# ADR-005: Esquemas Zod como Única Fuente de Verdad para Contratos y Tipos

## Estado
Aprobado

## Contexto
El equipo de desarrollo está desacoplado en 4 roles (Frontend, Backend+IA, DevOps, QA). Para evitar discrepancias entre los tipos de TypeScript del frontend, las validaciones de entrada en los Route Handlers de Next.js y la documentación OpenAPI, es indispensable eliminar la duplicación manual de interfaces.

## Decisión
Se definen todos los esquemas de validación de datos exclusivamente utilizando la biblioteca **Zod** en el directorio `src/lib/schemas/`.

Todos los tipos de TypeScript del proyecto se infieren automáticamente mediante `z.infer<typeof Schema>` y se exportan desde `src/types/index.ts`. La especificación OpenAPI 3.0 (`docs/api-contract.yaml`) refleja fielmente estos esquemas.

## Consecuencias
- **Positivas:** Cero divergencia entre la validación de formularios en el cliente y la validación en el servidor; detección de errores en tiempo de compilación con TypeScript estricto; mantenimiento centralizado del contrato.
- **Negativas:** Pequeño sobrecosto en tiempo de ejecución al validar con Zod (despreciable, < 1ms por request).
