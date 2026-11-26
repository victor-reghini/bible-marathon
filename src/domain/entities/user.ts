export type UserRole = "member" | "organizer" | "admin";
export type Locale = "pt" | "en" | "es" | "it" | "fr";

export const ADMIN_EMAIL = "victor.hugo.mrts@gmail.com";

export interface UserProfile {
  id: string; // Firebase UID
  email: string;
  displayName: string;
  role: UserRole;
  preferredLanguage: Locale;
  defaultTranslationId: string | null;
  termsAcceptedAt: Date | null;
  privacyAcceptedAt: Date | null;
  consentVersion: string | null;
  createdAt: Date;
}
