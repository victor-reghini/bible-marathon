import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; planId: string }> },
) {
  try {
    const { id, planId } = await context.params;
    const user = await requireAuth(request);
    await container.manageCommunitiesUseCase.unsharePlan(id, user.uid, planId);
    return NextResponse.json({ removed: true });
  } catch (err) {
    return handleApiError(err);
  }
}
