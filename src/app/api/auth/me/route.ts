import { NextRequest } from "next/server";
import { getAuthenticatedUser } from "@/lib/utils/auth-helpers";
import { successResponse, handleApiError } from "@/lib/utils/api-response";

export async function GET(req: NextRequest) {
  try {
    const { user, errorResponse: authErr } = await getAuthenticatedUser(req);
    if (authErr || !user) {
      return authErr;
    }

    return successResponse(user);
  } catch (error) {
    return handleApiError(error);
  }
}
