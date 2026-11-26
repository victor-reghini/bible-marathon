import { NextResponse } from "next/server";
import { UpdateEnrollmentSchema } from "@/application/dtos/schemas";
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

    const detail = await container.manageEnrollmentsUseCase.getDetail(
      id,
      user.uid,
      todayIso,
    );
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
    const parsed = UpdateEnrollmentSchema.parse(body);
    const enrollment = await container.manageEnrollmentsUseCase.updateEnrollment(
      id,
      user.uid,
      parsed,
    );
    return NextResponse.json({ enrollment });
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
    await container.manageEnrollmentsUseCase.deleteEnrollment(id, user.uid);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
