import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser, validateRole } from "@/lib/utils/auth-helpers";
import { AnalyzeRequestSchema } from "@/lib/schemas/predictions";
import { predictionEngine, ProductInventoryState } from "@/lib/ai/openrouter";
import { successResponse, handleApiError } from "@/lib/utils/api-response";

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const { allowed, errorResponse: roleErr } = validateRole(user, ["owner"]);
    if (!allowed || roleErr) return roleErr;

    const body = await req.json().catch(() => ({}));
    const { daysHistory, categoryIds } = AnalyzeRequestSchema.parse(body);

    // 1. Obtener productos activos de la tienda
    let productQuery = supabaseAdmin
      .from("products")
      .select("id, sku, name, unit, price, stock_quantity, min_stock_threshold, is_perishable, expiry_date")
      .eq("store_id", user.storeId)
      .eq("is_active", true);

    if (categoryIds && categoryIds.length > 0) {
      productQuery = productQuery.in("category_id", categoryIds);
    }

    const { data: products, error: prodErr } = await productQuery;
    if (prodErr || !products) throw prodErr || new Error("No se pudieron obtener productos");

    // 2. Obtener movimientos de ventas en el periodo histórico (ej. 30 días)
    const historyDate = new Date();
    historyDate.setDate(historyDate.getDate() - daysHistory);
    const historyDateIso = historyDate.toISOString();

    const { data: movements } = await supabaseAdmin
      .from("inventory_movements")
      .select("product_id, quantity_change")
      .eq("store_id", user.storeId)
      .eq("movement_type", "sale")
      .gte("created_at", historyDateIso);

    // Mapear ventas acumuladas por producto
    const salesVolumeMap = new Map<string, number>();
    (movements || []).forEach((m: any) => {
      const current = salesVolumeMap.get(m.product_id) || 0;
      salesVolumeMap.set(m.product_id, current + Math.abs(Number(m.quantity_change)));
    });

    // 3. Preparar estado de inventario para el motor de IA
    const inventoryState: ProductInventoryState[] = products.map((p: any) => {
      const totalSold = salesVolumeMap.get(p.id) || 0;
      const avgDaily = totalSold / daysHistory;
      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        price: Number(p.price),
        stockQuantity: Number(p.stock_quantity),
        minStockThreshold: Number(p.min_stock_threshold),
        isPerishable: p.is_perishable,
        expiryDate: p.expiry_date,
        recentSalesVolume: totalSold,
        avgDailySales: avgDaily,
      };
    });

    // 4. Invocar análisis predictivo de IA
    const aiResult = await predictionEngine.analyzeInventory(inventoryState, daysHistory);

    // 5. Persistir alertas en la base de datos
    const createdAlerts: any[] = [];

    for (const alert of aiResult.alerts) {
      const { data: rawAlert, error: alertErr } = await supabaseAdmin
        .from("prediction_alerts")
        .insert({
          store_id: user.storeId,
          product_id: alert.productId,
          alert_type: alert.alertType,
          estimated_stockout_date: alert.estimatedStockoutDate,
          days_until_stockout: alert.daysUntilStockout,
          confidence_score: alert.confidenceScore,
          ai_reasoning: alert.aiReasoning,
          recommended_action: alert.recommendedAction,
          is_resolved: false,
        })
        .select(`
          id, store_id, product_id, alert_type, estimated_stockout_date, days_until_stockout,
          confidence_score, ai_reasoning, recommended_action, is_resolved, resolved_at, resolved_by, generated_at,
          product:products(id, sku, name, unit, price, stock_quantity, min_stock_threshold)
        `)
        .single();

      if (!alertErr && rawAlert) {
        const savedAlert: any = rawAlert;
        const prodObj = Array.isArray(savedAlert.product) ? savedAlert.product[0] : savedAlert.product;

        createdAlerts.push({
          id: savedAlert.id,
          storeId: savedAlert.store_id,
          productId: savedAlert.product_id,
          product: prodObj ? {
            id: prodObj.id,
            sku: prodObj.sku,
            name: prodObj.name,
            unit: prodObj.unit,
            price: Number(prodObj.price),
            stockQuantity: Number(prodObj.stock_quantity),
            minStockThreshold: Number(prodObj.min_stock_threshold),
          } : undefined,
          alertType: savedAlert.alert_type,
          estimatedStockoutDate: savedAlert.estimated_stockout_date,
          daysUntilStockout: savedAlert.days_until_stockout,
          confidenceScore: Number(savedAlert.confidence_score),
          aiReasoning: savedAlert.ai_reasoning,
          recommendedAction: savedAlert.recommended_action,
          isResolved: savedAlert.is_resolved,
          resolvedAt: savedAlert.resolved_at,
          resolvedBy: savedAlert.resolved_by,
          generatedAt: savedAlert.generated_at,
        });
      }
    }

    const executionTimeMs = Date.now() - startTime;

    return successResponse({
      analyzedProductsCount: products.length,
      generatedAlertsCount: createdAlerts.length,
      alerts: createdAlerts,
      modelUsed: aiResult.modelUsed,
      executionTimeMs,
      summary: aiResult.summary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
