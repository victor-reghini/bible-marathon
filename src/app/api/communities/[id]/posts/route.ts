import { NextResponse } from "next/server";
import { CreateCommunityPostSchema } from "@/application/dtos/schemas";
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
    const parsed = CreateCommunityPostSchema.parse(body);
    const post = await container.manageCommunitiesUseCase.createPost(
      id,
      user.uid,
      parsed,
    );
    return NextResponse.json({ post }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
