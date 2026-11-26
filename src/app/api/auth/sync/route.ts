import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyFirebaseBearerToken } from "@/infrastructure/auth/firebase-token-verifier";
import { container } from "@/infrastructure/di/container";
import { handleApiError } from "@/infrastructure/http/api-helpers";

const SyncBodySchema = z
  .object({
    acceptTerms: z.boolean().optional(),
  })
  .optional();

export async function POST(request: Request) {
  try {
    const verified = await verifyFirebaseBearerToken(
      request.headers.get("authorization"),
    );

    let acceptTerms = false;
    try {
      const text = await request.text();
      if (text.trim()) {
        const parsed = SyncBodySchema.parse(JSON.parse(text));
        acceptTerms = Boolean(parsed?.acceptTerms);
      }
    } catch {
      // Optional body; ignore malformed/empty body unless strict validation needed
    }

    const profile = await container.syncUserUseCase.execute({
      id: verified.uid,
      email: verified.email,
      displayName: verified.displayName,
      acceptTerms,
    });

    return NextResponse.json({ profile });
  } catch (err) {
    return handleApiError(err);
  }
}
