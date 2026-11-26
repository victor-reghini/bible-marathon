import { NextResponse } from "next/server";
import { CreateCommunitySchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import {
  handleApiError,
  optionalAuth,
  requireAuth,
} from "@/infrastructure/http/api-helpers";

export async function GET(request: Request) {
  try {
    const user = await optionalAuth(request);
    const communities = await container.manageCommunitiesUseCase.listCommunities(
      user?.uid ?? null,
    );
    return NextResponse.json({ communities });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = CreateCommunitySchema.parse(body);
    const community = await container.manageCommunitiesUseCase.createCommunity(
      user.uid,
      parsed,
    );
    return NextResponse.json({ community }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
