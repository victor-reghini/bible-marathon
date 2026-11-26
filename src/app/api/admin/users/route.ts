import { NextResponse } from "next/server";
import { container } from "@/infrastructure/di/container";
import { handleApiError, requireAuth } from "@/infrastructure/http/api-helpers";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const url = new URL(request.url);
    const search = url.searchParams.get("search") || undefined;
    const users = await container.manageAdminRolesUseCase.listUsers(
      user.uid,
      search,
    );
    return NextResponse.json({ users });
  } catch (err) {
    return handleApiError(err);
  }
}
