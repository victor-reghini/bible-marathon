import { NextResponse } from "next/server";
import { RecalculateEnrollmentSchema } from "@/application/dtos/schemas";
import { getTodayIsoLocal } from "@/domain/value-objects/date-utils";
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
    const parsed = RecalculateEnrollmentSchema.parse(body);
    const result = await container.manageEnrollmentsUseCase.recalculate(
      id,
      user.uid,
      parsed.strategy,
      parsed.todayIso ?? getTodayIsoLocal(),
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
