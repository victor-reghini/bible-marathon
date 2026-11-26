import { NextResponse } from "next/server";
import { UpdateCommunitySchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import {
  handleApiError,
  optionalAuth,
  requireAuth,
} from "@/infrastructure/http/api-helpers";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await optionalAuth(request);
    const detail = await container.manageCommunitiesUseCase.getCommunityDetail(
      id,
      user?.uid ?? null,
    );
    return NextResponse.json(detail);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = UpdateCommunitySchema.parse(body);
    const community = await container.manageCommunitiesUseCase.updateCommunity(
      id,
      user.uid,
      parsed,
    );
    return NextResponse.json({ community });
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
    await container.manageCommunitiesUseCase.deleteCommunity(id, user.uid);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
