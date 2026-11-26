import { NextResponse } from "next/server";
import { ShareCommunityPlanSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = ShareCommunityPlanSchema.parse(body);
    await container.manageCommunitiesUseCase.sharePlan(
      id,
      user.uid,
      parsed.planId,
    );
    return NextResponse.json({ shared: true }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
