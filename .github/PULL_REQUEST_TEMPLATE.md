## 📌 Descripción del Cambio
<!-- Explica de forma clara y concisa qué problema resuelve este Pull Request o qué funcionalidad agrega. -->

## 🔗 Issue Relacionado
<!-- Vincula el issue correspondiente (ej. Closes #12) -->
Closes #

## 🏷️ Tipo de Cambio
- [ ] 🚀 `feat`: Nueva funcionalidad
- [ ] 🐛 `fix`: Corrección de bug
- [ ] ♻️ `refactor`: Refactorización de código sin cambio funcional
- [ ] 📚 `docs`: Cambios en documentación o contratos
- [ ] ⚙️ `chore`: Mantenimiento, dependencias o configuración CI/CD
- [ ] 🧪 `test`: Nuevas pruebas o ajustes en test suite

## 🛡️ Checklist de Calidad
- [ ] Mi código sigue la guía de estilo del proyecto (TypeScript en modo estricto, sin `any`).
- [ ] He ejecutado `npm run lint` y no hay advertencias de ESLint.
- [ ] He ejecutado `npm run type-check` y pasa sin errores.
- [ ] Si modifiqué endpoints o esquemas, actualicé `docs/api-contract.yaml` y los esquemas Zod en `src/lib/schemas/`.
- [ ] Si modifiqué la base de datos, agregué una migración idempotente en `supabase/migrations/` con prefijo de timestamp.
- [ ] He verificado que los endpoints respetan las políticas de RLS y control de roles (`owner` vs `cashier`).
- [ ] Mis commits siguen el formato de Conventional Commits (`feat:`, `fix:`, `docs:`, etc.).
