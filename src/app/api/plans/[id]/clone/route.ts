import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await requireAuth(request);
    const cloned = await container.managePlansUseCase.clonePlan(id, user.uid);
    return NextResponse.json({ plan: cloned.plan }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
