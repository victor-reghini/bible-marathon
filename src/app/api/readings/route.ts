import { NextResponse } from "next/server";
import { CreateReadingLogSchema, MoodSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const url = new URL(request.url);
    const translationId = url.searchParams.get("translationId") || undefined;
    const bookId = url.searchParams.get("bookId") || undefined;
    const moodParam = url.searchParams.get("mood");
    const mood = moodParam ? MoodSchema.parse(moodParam) : undefined;
    const pageParam = url.searchParams.get("page");
    const pageSizeParam = url.searchParams.get("pageSize");
    const page = pageParam ? Number(pageParam) : undefined;
    const pageSize = pageSizeParam ? Number(pageSizeParam) : undefined;

    const history = await container.getReadingHistoryUseCase.execute(user.uid, {
      translationId,
      bookId,
      mood,
      page,
      pageSize,
    });
    return NextResponse.json(history);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = CreateReadingLogSchema.parse(body);
    const result = await container.logReadingUseCase.create(user.uid, parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
