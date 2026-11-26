import { NextResponse } from "next/server";
import { UpdateReadingLogSchema } from "@/application/dtos/schemas";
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
    const parsed = UpdateReadingLogSchema.parse(body);
    const log = await container.logReadingUseCase.update(id, user.uid, parsed);
    return NextResponse.json({ log });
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
    await container.logReadingUseCase.delete(id, user.uid);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
