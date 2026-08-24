# ADR-006: Estrategia de Inferencia y Persistencia con OpenRouter AI

## Estado
Aprobado

## Contexto
El cálculo predictivo de quiebres de stock y merma perecible requiere analizar la serie temporal de movimientos de inventario y generar explicaciones en lenguaje natural para el dueño. Las llamadas directas al modelo de lenguaje (Llama 3 vía OpenRouter) introducen una latencia de 3 a 10 segundos, lo cual no es admisible para consultas frecuentes en el dashboard de la aplicación.

## Decisión
1. **Llamadas Exclusivas Server-Side:** Las peticiones a OpenRouter se ejecutan únicamente desde el backend (`/api/predictions/analyze`), protegiendo la clave `OPENROUTER_API_KEY`.
2. **Persistencia de Alertas en Base de Datos:** Los resultados del análisis se estructuran en JSON y se insertan inmediatamente en la tabla `prediction_alerts`.
3. **Consultas Rápidas Desacopladas:** El dashboard y las pantallas de consulta leen directamente de `prediction_alerts` (tiempo de respuesta < 50ms).
4. **Resiliencia con Motor Heurístico de Fallback:** Si OpenRouter presenta indisponibilidad, cuota agotada o latencia excesiva, el sistema activa automáticamente un motor heurístico local basado en la velocidad de rotación diaria (`avgDailySales = totalVentas / dias`), garantizando alta disponibilidad continua.

## Consecuencias
- **Positivas:** Dashboard ultra-rápido; persistencia histórica de alertas y trazabilidad de acciones resueltas por el dueño; tolerancia a fallos del proveedor de IA.
- **Negativas:** El dueño debe disparar el análisis manualmente o mediante un cron job nocturno.
