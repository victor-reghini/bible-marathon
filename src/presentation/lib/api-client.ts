import type { MoodType } from "@/domain/entities/reading-log";
import type { PlanMode } from "@/domain/entities/reading-plan";
import { getFirebaseAuth } from "@/infrastructure/auth/firebase-client";

export interface MoodOption {
  value: MoodType;
  label: string;
  description: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { value: "inspired", label: "Inspirado", description: "Texto falou fundo e trouxe clareza" },
  { value: "peaceful", label: "Em paz", description: "Leitura serena e consoladora" },
  { value: "reflective", label: "Reflexivo", description: "Momento de meditação e estudo" },
  { value: "grateful", label: "Grato", description: "Senso de gratidão e louvor" },
  { value: "challenged", label: "Desafiado", description: "Exigiu atenção ou mudança prática" },
  { value: "tired", label: "Cansado", description: "Leitura feita com esforço hoje" },
];

export const MOOD_LABELS: Record<MoodType, string> = {
  inspired: "Inspirado",
  peaceful: "Em paz",
  reflective: "Reflexivo",
  challenged: "Desafiado",
  grateful: "Grato",
  tired: "Cansado",
};

export const PLAN_MODE_LABELS: Record<PlanMode, string> = {
  by_books: "Por livros",
  by_chapters: "Por capítulos/versículos",
  interleaved: "Intercalado",
};

export function formatPtDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "Sem data definida";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getTodayClientIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { requireAuth?: boolean } = {},
): Promise<T> {
  const { requireAuth = true, headers, ...rest } = options;
  const auth = getFirebaseAuth();
  const user = auth.currentUser;

  const finalHeaders = new Headers(headers);
  if (!finalHeaders.has("Content-Type") && rest.body) {
    finalHeaders.set("Content-Type", "application/json");
  }

  if (user) {
    const token = await user.getIdToken();
    finalHeaders.set("Authorization", `Bearer ${token}`);
  } else if (requireAuth) {
    throw new Error("Você precisa estar conectado para realizar esta ação.");
  }

  const res = await fetch(path, {
    ...rest,
    headers: finalHeaders,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erro na requisição (${res.status}).`);
  }
  return data as T;
}
