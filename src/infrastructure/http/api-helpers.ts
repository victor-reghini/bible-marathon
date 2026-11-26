import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError } from "@/domain/errors/domain-error";
import {
  verifyFirebaseBearerToken,
  type VerifiedFirebaseUser,
} from "@/infrastructure/auth/firebase-token-verifier";
import { container } from "@/infrastructure/di/container";

export async function requireAuth(request: Request): Promise<VerifiedFirebaseUser> {
  const verified = await verifyFirebaseBearerToken(
    request.headers.get("authorization"),
  );
  await container.syncUserUseCase.execute({
    id: verified.uid,
    email: verified.email,
    displayName: verified.displayName,
  });
  return verified;
}

export async function optionalAuth(
  request: Request,
): Promise<VerifiedFirebaseUser | null> {
  const header = request.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) return null;
  try {
    return await verifyFirebaseBearerToken(header);
  } catch {
    return null;
  }
}

export function handleApiError(err: unknown): NextResponse {
  if (err instanceof DomainError) {
    const statusMap: Record<DomainError["code"], number> = {
      VALIDATION_ERROR: 400,
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      CONFLICT: 409,
    };
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: statusMap[err.code] },
    );
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Dados inválidos enviados na requisição.",
        issues: err.issues,
      },
      { status: 400 },
    );
  }

  console.error("API Error:", err);
  return NextResponse.json(
    { error: "Erro interno ao processar a solicitação." },
    { status: 500 },
  );
}
