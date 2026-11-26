import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string; postId: string }> },
) {
  try {
    const { id, postId } = await context.params;
    const user = await requireAuth(request);
    await container.manageCommunitiesUseCase.deletePost(id, postId, user.uid);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
