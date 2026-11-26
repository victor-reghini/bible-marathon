import { NextResponse } from "next/server";
import { verifyFirebaseBearerToken } from "@/infrastructure/auth/firebase-token-verifier";
import { container } from "@/infrastructure/di/container";
import { handleApiError } from "@/infrastructure/http/api-helpers";

export async function DELETE(request: Request) {
  try {
    // Verify token directly without calling syncUserUseCase so we do not upsert after deletion
    const user = await verifyFirebaseBearerToken(
      request.headers.get("authorization"),
    );
    const summary = await container.userPrivacyUseCase.deleteUserAccount(user.uid);
    return NextResponse.json({ deleted: true, summary });
  } catch (err) {
    return handleApiError(err);
  }
}
