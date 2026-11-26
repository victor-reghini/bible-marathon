import { NextResponse } from "next/server";
import { ToggleFavoriteTranslationSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = ToggleFavoriteTranslationSchema.parse(body);
    const result = await container.manageTranslationsUseCase.toggleFavorite(
      user.uid,
      parsed.translationId,
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
