import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function DELETE(request: Request) {
  try {
    const user = await requireAuth(request);
    const summary = await container.userPrivacyUseCase.purgeUserData(user.uid);
    return NextResponse.json({ purged: true, summary });
  } catch (err) {
    return handleApiError(err);
  }
}
