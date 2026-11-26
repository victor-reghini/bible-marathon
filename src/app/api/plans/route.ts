import { NextResponse } from "next/server";
import { CreatePlanSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const result = await container.managePlansUseCase.listUserPlans(user.uid);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = CreatePlanSchema.parse(body);
    const result = await container.createPlanUseCase.execute(user.uid, parsed);
    return NextResponse.json(
      {
        plan: result.planWithItems.plan,
        itemsCount: result.planWithItems.items.length,
        enrollmentId: result.enrollmentId,
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err);
  }
}
