import { createRemoteJWKSet, jwtVerify } from "jose";
import { DomainError } from "@/domain/errors/domain-error";

function getFirebaseProjectId(): string {
  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("Configuração do Firebase ausente no servidor.");
  }
  return projectId;
}

const JWKS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  displayName: string;
}

export async function verifyFirebaseBearerToken(
  authorizationHeader: string | null,
): Promise<VerifiedFirebaseUser> {
  if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
    throw new DomainError("Token de autenticação ausente.", "UNAUTHORIZED");
  }

  const token = authorizationHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new DomainError("Token de autenticação inválido.", "UNAUTHORIZED");
  }

  const projectId = getFirebaseProjectId();

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });

    const uid = typeof payload.sub === "string" ? payload.sub : "";
    if (!uid) {
      throw new DomainError("Token sem identificador de usuário.", "UNAUTHORIZED");
    }

    const email = typeof payload.email === "string" ? payload.email : "";
    const displayName =
      typeof payload.name === "string" && payload.name.trim()
        ? payload.name.trim()
        : email.split("@")[0] || "Leitor";

    return { uid, email, displayName };
  } catch (err) {
    if (err instanceof DomainError) throw err;
    throw new DomainError("Sessão expirada ou token inválido.", "UNAUTHORIZED");
  }
}
