import { NextResponse } from "next/server";
import { UpdateProfileSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const profile = await container.userRepo.findById(user.uid);
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = UpdateProfileSchema.parse(body);
    const profile = await container.syncUserUseCase.updateProfile(user.uid, parsed);
    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}
