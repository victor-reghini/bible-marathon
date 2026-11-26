import { NextResponse } from "next/server";
import { getTodayIsoLocal } from "@/domain/value-objects/date-utils";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const url = new URL(request.url);
    const todayParam = url.searchParams.get("today");
    const todayIso =
      todayParam && /^\d{4}-\d{2}-\d{2}$/.test(todayParam)
        ? todayParam
        : getTodayIsoLocal();

    const dashboard = await container.getDashboardUseCase.execute(user.uid, todayIso);
    return NextResponse.json({ dashboard });
  } catch (err) {
    return handleApiError(err);
  }
}
