import { NextResponse } from "next/server";
import { getTodayIsoLocal } from "@/domain/value-objects/date-utils";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await requireAuth(request);
    const url = new URL(request.url);
    const todayParam = url.searchParams.get("today");
    const todayIso =
      todayParam && /^\d{4}-\d{2}-\d{2}$/.test(todayParam)
        ? todayParam
        : getTodayIsoLocal();

    const metrics = await container.manageCommunitiesUseCase.getCommunityMetrics(
      id,
      user.uid,
      todayIso,
    );
    return NextResponse.json({ metrics });
  } catch (err) {
    return handleApiError(err);
  }
}
