import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { ApiErrorResponse, ApiResponse, PaginationMeta } from "@/types";

/**
 * Respuesta JSON exitosa estandarizada
 */
export function successResponse<T>(
  data: T,
  options?: {
    status?: number;
    pagination?: PaginationMeta;
    requestId?: string;
  }
): NextResponse<ApiResponse<T>> {
  const { status = 200, pagination, requestId } = options || {};

  return NextResponse.json(
    {
      success: true,
      data,
      meta: {
        timestamp: new Date().toISOString(),
        ...(requestId ? { requestId } : {}),
        ...(pagination ? { pagination } : {}),
      },
    },
    { status }
  );
}

/**
 * Respuesta JSON de error estandarizada
 */
export function errorResponse(
  code: string,
  message: string,
  status: number = 400,
  details?: Record<string, any>,
  requestId?: string
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
        ...(requestId ? { requestId } : {}),
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}

/**
 * Helper para formatear errores de validación de Zod
 */
export function validationErrorResponse(
  zodError: ZodError,
  requestId?: string
): NextResponse<ApiErrorResponse> {
  const formattedErrors = zodError.errors.reduce((acc, curr) => {
    const path = curr.path.join(".") || "body";
    acc[path] = curr.message;
    return acc;
  }, {} as Record<string, string>);

  return errorResponse(
    "VALIDATION_ERROR",
    "Los datos enviados no cumplen con el esquema requerido",
    422,
    formattedErrors,
    requestId
  );
}

/**
 * Manejador general de excepciones en Route Handlers
 */
export function handleApiError(error: unknown, requestId?: string): NextResponse<ApiErrorResponse> {
  if (error instanceof ZodError) {
    return validationErrorResponse(error, requestId);
  }

  // Error de Postgres / Supabase
  if (typeof error === "object" && error !== null && "code" in error && "message" in error) {
    const pgError = error as { code: string; message: string; details?: string };
    
    // Check violation (ej. stock insuficiente por trigger)
    if (pgError.code === "23514" || pgError.message.includes("Stock insuficiente")) {
      return errorResponse("INSUFFICIENT_STOCK", pgError.message, 409, { dbCode: pgError.code }, requestId);
    }
    
    // Unique violation (ej. SKU o nombre duplicado)
    if (pgError.code === "23505") {
      return errorResponse("DUPLICATE_RESOURCE", "Ya existe un registro con el mismo identificador o código único", 409, { dbCode: pgError.code }, requestId);
    }

    // Foreign key violation
    if (pgError.code === "23503") {
      return errorResponse("RESOURCE_NOT_FOUND", "El recurso foráneo referenciado no existe", 400, { dbCode: pgError.code }, requestId);
    }

    return errorResponse("DATABASE_ERROR", pgError.message, 500, { dbCode: pgError.code }, requestId);
  }

  if (error instanceof Error) {
    return errorResponse("INTERNAL_SERVER_ERROR", error.message, 500, undefined, requestId);
  }

  return errorResponse("INTERNAL_SERVER_ERROR", "Ha ocurrido un error inesperado en el servidor", 500, undefined, requestId);
}
