import { NextResponse } from "next/server";
import { UpdateUserRoleSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = UpdateUserRoleSchema.parse(body);
    const updated = await container.manageAdminRolesUseCase.setUserRole(
      user.uid,
      id,
      parsed.role,
    );
    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
