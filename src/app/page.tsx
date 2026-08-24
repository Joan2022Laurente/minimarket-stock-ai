export default function HomePage() {
  return (
    <main className="min-h-screen p-8 bg-slate-50 flex flex-col items-center justify-center">
      <div className="max-w-3xl w-full bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-3xl">🏪</span>
          <h1 className="text-2xl font-bold text-slate-800">
            Minimarket "El Buen Vecino"
          </h1>
        </div>
        <p className="text-slate-600 mb-6">
          Sistema Cloud de Gestión de Inventario, Ventas Transaccionales y Predicción de Quiebres de Stock asistido por IA.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-6">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
            <h2 className="font-semibold text-blue-900 mb-1">📡 API REST & Contrato OpenAPI</h2>
            <p className="text-sm text-blue-700">
              Contrato disponible en <code className="bg-blue-100 px-1 py-0.5 rounded">docs/api-contract.yaml</code> con 18 endpoints tipados.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <h2 className="font-semibold text-emerald-900 mb-1">⚡ Base de Datos & RLS</h2>
            <p className="text-sm text-emerald-700">
              Supabase PostgreSQL con 11 migraciones versionadas, triggers con <code className="bg-emerald-100 px-1 py-0.5 rounded">FOR UPDATE</code> y auditoría inmutable.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 flex flex-wrap items-center justify-between text-xs text-slate-500">
          <span>Backend & IA Module — Listo para integración Día 0</span>
          <span>Versión 1.0.0 (Producción)</span>
        </div>
      </div>
    </main>
  );
}
