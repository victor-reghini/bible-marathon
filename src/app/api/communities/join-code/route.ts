import { NextResponse } from "next/server";
import { JoinByCodeSchema } from "@/application/dtos/schemas";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function POST(request: Request) {
  try {
    const user = await requireAuth(request);
    const body = await request.json();
    const parsed = JoinByCodeSchema.parse(body);
    const community = await container.manageCommunitiesUseCase.joinByInviteCode(
      parsed.inviteCode,
      user.uid,
    );
    return NextResponse.json({ community });
  } catch (err) {
    return handleApiError(err);
  }
}
