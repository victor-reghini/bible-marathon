import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await requireAuth(request);
    await container.manageCommunitiesUseCase.joinCommunity(id, user.uid);
    return NextResponse.json({ joined: true });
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
    await container.manageCommunitiesUseCase.leaveCommunity(id, user.uid);
    return NextResponse.json({ left: true });
  } catch (err) {
    return handleApiError(err);
  }
}
