import { env } from "@/config/env";
import type { AlertType } from "@/types";

export interface ProductInventoryState {
  id: string;
  sku: string;
  name: string;
  unit: string;
  price: number;
  stockQuantity: number;
  minStockThreshold: number;
  isPerishable: boolean;
  expiryDate?: string | null;
  recentSalesVolume: number; // Unidades vendidas en el periodo
  avgDailySales: number;     // Promedio de venta diaria
}

export interface GeneratedAiAlert {
  productId: string;
  alertType: AlertType;
  estimatedStockoutDate: string | null;
  daysUntilStockout: number | null;
  confidenceScore: number;
  aiReasoning: string;
  recommendedAction: string;
}

/**
 * Cliente de IA para predicción de inventario vía OpenRouter
 */
export class InventoryPredictionEngine {
  private apiKey: string;
  private model: string;

  constructor() {
    this.apiKey = env.OPENROUTER_API_KEY;
    this.model = env.OPENROUTER_MODEL;
  }

  /**
   * Ejecuta el análisis de predicción de inventario
   */
  public async analyzeInventory(
    products: ProductInventoryState[],
    daysHistory: number
  ): Promise<{ alerts: GeneratedAiAlert[]; modelUsed: string; summary: string }> {
    // Si la API key es de desarrollo o no configurada, ejecutar motor heurístico inteligente
    if (!this.apiKey || this.apiKey.includes("mock-key") || this.apiKey === "your-openrouter-api-key") {
      return this.runHeuristicAnalysis(products);
    }

    try {
      const prompt = this.buildPrompt(products, daysHistory);

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": env.OPENROUTER_SITE_URL,
          "X-Title": env.OPENROUTER_SITE_NAME,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: "system",
              content: `Eres el motor de IA especializado en optimización de inventario para el minimarket 'El Buen Vecino'.
Tu objetivo es predecir con precisión:
1. Quiebres de stock inminentes ('stockout_risk') antes de que ocurran basándote en la velocidad de venta diaria y stock actual.
2. Riesgo de merma/vencimiento ('expiry_risk') en productos perecibles cuya fecha de caducidad está próxima y su rotación es insuficiente.
3. Sobrestock ('overstock') que inmoviliza capital de trabajo.

Debes responder ÚNICAMENTE con un objeto JSON válido con la siguiente estructura:
{
  "summary": "Resumen ejecutivo del estado del inventario...",
  "alerts": [
    {
      "productId": "UUID",
      "alertType": "stockout_risk" | "expiry_risk" | "overstock",
      "estimatedStockoutDate": "YYYY-MM-DD" o null,
      "daysUntilStockout": número entero o null,
      "confidenceScore": número entre 0.00 y 1.00,
      "aiReasoning": "Explicación detallada del por qué...",
      "recommendedAction": "Acción concreta sugerida al dueño (ej. Pedir 24 latas al proveedor X antes del jueves)"
    }
  ]
}`
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.2,
        }),
      });

      if (!response.ok) {
        console.warn(`[OpenRouter] Error ${response.status}: ${await response.text()}. Usando fallback heurístico.`);
        return this.runHeuristicAnalysis(products);
      }

      const result = await response.json();
      const content = result.choices?.[0]?.message?.content;
      if (!content) {
        return this.runHeuristicAnalysis(products);
      }

      const parsed = JSON.parse(content);
      return {
        alerts: parsed.alerts || [],
        modelUsed: this.model,
        summary: parsed.summary || "Análisis de inventario completado.",
      };
    } catch (err) {
      console.error("[OpenRouter Engine Error]:", err);
      return this.runHeuristicAnalysis(products);
    }
  }

  /**
   * Construye el prompt con datos agregados de rotación
   */
  private buildPrompt(products: ProductInventoryState[], daysHistory: number): string {
    const today = new Date().toISOString().split("T")[0];

    const productsData = products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      stockActual: p.stockQuantity,
      umbralMinimo: p.minStockThreshold,
      unidad: p.unit,
      esPerecible: p.isPerishable,
      fechaVencimiento: p.expiryDate || "N/A",
      ventasTotalesPeriodo: p.recentSalesVolume,
      ventaPromedioDiaria: p.avgDailySales.toFixed(2),
    }));

    return `Fecha actual del sistema: ${today}
Periodo de histórico analizado: ${daysHistory} días.

Catálogo actual con métricas de ventas:
${JSON.stringify(productsData, null, 2)}

Por favor genera las alertas prioritarias de quiebre de stock, merma y sobrestock.`;
  }

  /**
   * Motor de análisis heurístico matemático local (Garantiza alta disponibilidad si OpenRouter no responde)
   */
  public runHeuristicAnalysis(products: ProductInventoryState[]): {
    alerts: GeneratedAiAlert[];
    modelUsed: string;
    summary: string;
  } {
    const alerts: GeneratedAiAlert[] = [];
    const today = new Date();

    for (const product of products) {
      const dailyVelocity = product.avgDailySales > 0 ? product.avgDailySales : 0.5;
      const daysOfStock = product.stockQuantity / dailyVelocity;

      // 1. Detección de Quiebre de Stock (stock actual <= umbral o días restantes <= 3)
      if (daysOfStock <= 3 || product.stockQuantity <= product.minStockThreshold) {
        const daysUntil = Math.max(0, Math.round(daysOfStock));
        const estimatedDate = new Date(today.getTime() + daysUntil * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0];

        alerts.push({
          productId: product.id,
          alertType: "stockout_risk",
          estimatedStockoutDate: estimatedDate,
          daysUntilStockout: daysUntil,
          confidenceScore: 0.92,
          aiReasoning: `El producto '${product.name}' tiene un stock crítico de ${product.stockQuantity} ${product.unit}(s) y un ritmo de venta de ${dailyVelocity.toFixed(1)} unidades/día. Se agotará en aprox. ${daysUntil} días.`,
          recommendedAction: `Contactar al proveedor para reabastecer al menos ${Math.ceil(product.minStockThreshold * 2.5)} unidades en las próximas 24 horas.`,
        });
      }

      // 2. Detección de Vencimiento de Perecibles
      if (product.isPerishable && product.expiryDate) {
        const expiry = new Date(product.expiryDate);
        const daysToExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        if (daysToExpiry > 0 && daysToExpiry <= 7) {
          const expectedSalesBeforeExpiry = daysToExpiry * dailyVelocity;
          if (expectedSalesBeforeExpiry < product.stockQuantity) {
            alerts.push({
              productId: product.id,
              alertType: "expiry_risk",
              estimatedStockoutDate: null,
              daysUntilStockout: null,
              confidenceScore: 0.88,
              aiReasoning: `Producto perecible '${product.name}' vence el ${product.expiryDate} (${daysToExpiry} días restantes). Al ritmo actual de ${dailyVelocity.toFixed(1)}/día solo se venderán ${expectedSalesBeforeExpiry.toFixed(1)} de las ${product.stockQuantity} unidades en estante.`,
              recommendedAction: `Aplicar promoción del 20% de descuento o colocar en exhibidor frontal para acelerar la rotación antes del vencimiento.`,
            });
          }
        }
      }

      // 3. Detección de Sobrestock (más de 45 días de stock inmovilizado)
      if (daysOfStock > 45 && product.stockQuantity > product.minStockThreshold * 3) {
        alerts.push({
          productId: product.id,
          alertType: "overstock",
          estimatedStockoutDate: null,
          daysUntilStockout: null,
          confidenceScore: 0.80,
          aiReasoning: `El producto '${product.name}' acumula ${product.stockQuantity} ${product.unit}(s) con una rotación lenta (${dailyVelocity.toFixed(2)}/día), representando capital inmovilizado por más de ${Math.round(daysOfStock)} días.`,
          recommendedAction: `Pausar órdenes de compra de este producto hasta que el stock descienda por debajo de ${product.minStockThreshold * 1.5} unidades.`,
        });
      }
    }

    return {
      alerts,
      modelUsed: "heuristic-deterministic-fallback (Llama-3.3-ready)",
      summary: `Se analizaron ${products.length} productos del inventario. Se detectaron ${alerts.length} alertas prioritarias (riesgos de quiebre de stock, vencimiento y sobrestock).`,
    };
  }
}

export const predictionEngine = new InventoryPredictionEngine();
