import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getAuthenticatedUser } from "@/lib/utils/auth-helpers";
import { SaleQuerySchema, CreateSaleSchema } from "@/lib/schemas/sales";
import { successResponse, handleApiError, errorResponse } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const url = new URL(req.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const { page, limit, cashierId, paymentMethod, dateFrom, dateTo, sortBy, sortOrder } =
      SaleQuerySchema.parse(queryParams);
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from("sales")
      .select(`
        id, store_id, cashier_id, total_amount, payment_method, notes, created_at,
        cashier:user_profiles(id, full_name, role)
      `, { count: "exact" })
      .eq("store_id", user.storeId);

    // Si es cajero, solo puede ver sus propias ventas
    if (user.role === "cashier") {
      query = query.eq("cashier_id", user.id);
    } else if (cashierId) {
      query = query.eq("cashier_id", cashierId);
    }

    if (paymentMethod) {
      query = query.eq("payment_method", paymentMethod);
    }

    if (dateFrom) {
      query = query.gte("created_at", dateFrom);
    }

    if (dateTo) {
      query = query.lte("created_at", dateTo);
    }

    const sortColumn = sortBy || "created_at";
    query = query.order(sortColumn, { ascending: sortOrder === "asc" });
    query = query.range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) throw error;

    const formattedData = (data || []).map((s: any) => ({
      id: s.id,
      storeId: s.store_id,
      cashierId: s.cashier_id,
      cashier: s.cashier ? { id: s.cashier.id, fullName: s.cashier.full_name, role: s.cashier.role } : null,
      totalAmount: Number(s.total_amount),
      paymentMethod: s.payment_method,
      notes: s.notes,
      createdAt: s.created_at,
    }));

    const total = count || 0;
    const totalPages = Math.ceil(total / limit);

    return successResponse(formattedData, {
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasMore: page < totalPages,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) return authErr;

    const body = await req.json();
    const input = CreateSaleSchema.parse(body);

    const productIds = input.items.map((i) => i.productId);

    // 1. Obtener los productos en una sola consulta para snapshot de precios y validación preliminar
    const { data: products, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("id, name, sku, price, stock_quantity, is_active")
      .in("id", productIds)
      .eq("store_id", user.storeId);

    if (prodErr || !products || products.length !== productIds.length) {
      return errorResponse("INVALID_PRODUCTS", "Uno o más productos no existen en la tienda", 400);
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    // Verificar productos activos y stock preliminar
    for (const item of input.items) {
      const prod = productMap.get(item.productId)!;
      if (!prod.is_active) {
        return errorResponse("INACTIVE_PRODUCT", `El producto '${prod.name}' (${prod.sku}) está inactivo`, 400);
      }
      if (Number(prod.stock_quantity) < item.quantity) {
        return errorResponse(
          "INSUFFICIENT_STOCK",
          `Stock insuficiente para '${prod.name}' (Disponible: ${prod.stock_quantity}, Solicitado: ${item.quantity})`,
          409,
          { productId: prod.id, available: Number(prod.stock_quantity), requested: item.quantity }
        );
      }
    }

    // 2. Insertar cabecera de venta
    const { data: saleHeader, error: saleErr } = await supabaseAdmin
      .from("sales")
      .insert({
        store_id: user.storeId,
        cashier_id: user.id,
        payment_method: input.paymentMethod,
        notes: input.notes || null,
        total_amount: 0, // se actualizará vía trigger con la suma de items
      })
      .select()
      .single();

    if (saleErr || !saleHeader) {
      throw saleErr || new Error("No se pudo crear la cabecera de la venta");
    }

    // 3. Preparar e insertar líneas de venta (disparará triggers de PostgreSQL de descuento atómico)
    const saleItemsPayload = input.items.map((item) => {
      const prod = productMap.get(item.productId)!;
      return {
        sale_id: saleHeader.id,
        product_id: item.productId,
        quantity: item.quantity,
        unit_price: Number(prod.price),
      };
    });

    const { data: createdItems, error: itemsErr } = await supabaseAdmin
      .from("sale_items")
      .insert(saleItemsPayload)
      .select(`
        id, sale_id, product_id, quantity, unit_price, subtotal,
        product:products(id, sku, name, unit)
      `);

    if (itemsErr) {
      // Revertir cabecera si falló inserción de items (rollback manual si fuera necesario)
      await supabaseAdmin.from("sales").delete().eq("id", saleHeader.id);
      throw itemsErr;
    }

    // 4. Obtener la venta final con el total recalculado por el trigger
    const { data: finalSale } = await supabaseAdmin
      .from("sales")
      .select("total_amount")
      .eq("id", saleHeader.id)
      .single();

    const formattedResponse = {
      id: saleHeader.id,
      storeId: saleHeader.store_id,
      cashierId: saleHeader.cashier_id,
      totalAmount: Number(finalSale?.total_amount || 0),
      paymentMethod: saleHeader.payment_method,
      notes: saleHeader.notes,
      items: (createdItems || []).map((i: any) => ({
        id: i.id,
        saleId: i.sale_id,
        productId: i.product_id,
        product: i.product ? { id: i.product.id, sku: i.product.sku, name: i.product.name, unit: i.product.unit } : undefined,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unit_price),
        subtotal: Number(i.subtotal),
      })),
      createdAt: saleHeader.created_at,
    };

    return successResponse(formattedResponse, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
