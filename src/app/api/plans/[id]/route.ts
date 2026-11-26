import { NextResponse } from "next/server";
import { UpdatePlanSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import {
  handleApiError,
  optionalAuth,
  requireAuth,
} from "@/infrastructure/http/api-helpers";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await optionalAuth(request);
    const detail = await container.managePlansUseCase.getPlanDetail(id, user?.uid);
    return NextResponse.json(detail);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = UpdatePlanSchema.parse(body);
    const plan = await container.managePlansUseCase.updatePlan(id, user.uid, parsed);
    return NextResponse.json({ plan });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await requireAuth(request);
    await container.managePlansUseCase.deletePlan(id, user.uid);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
