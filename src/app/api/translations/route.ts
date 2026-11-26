import { NextResponse } from "next/server";
import { CreateCustomTranslationSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import {
  handleApiError,
  optionalAuth,
  requireAuth,
} from "@/infrastructure/http/api-helpers";

export async function GET(request: Request) {
  try {
    const user = await optionalAuth(request);
    const data = await container.manageTranslationsUseCase.list(user?.uid);
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = CreateCustomTranslationSchema.parse(body);
    const translation = await container.manageTranslationsUseCase.createCustom(
      user.uid,
      parsed,
    );
    return NextResponse.json({ translation }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
