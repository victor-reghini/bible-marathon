import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string; postId: string }> },
) {
  try {
    const { id, postId } = await context.params;
    const user = await requireAuth(request);
    const result = await container.manageCommunitiesUseCase.togglePostLike(
      id,
      postId,
      user.uid,
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
