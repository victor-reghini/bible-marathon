"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Star } from "lucide-react";
import type { BibleTranslation } from "@/domain/entities/bible";
import {
  ADMIN_EMAIL,
  type Locale,
  type UserProfile,
} from "@/domain/entities/user";
import {
  changeUserPassword,
  deleteCurrentFirebaseUser,
  getFirebaseAuth,
  reauthenticateUser,
  sendPasswordReset,
  translateFirebaseError,
  updateFirebaseDisplayName,
} from "@/infrastructure/auth/firebase-client";
import { paginateArray } from "@/domain/value-objects/pagination";
import { AppShell } from "@/presentation/components/app-shell";
import { TranslationSelect } from "@/presentation/components/translation-select";
import {
  EmptyPaperState,
  LoadingPaper,
  ModalDialog,
  PaginationControls,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { LOCALE_LABELS } from "@/presentation/i18n/dictionaries";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch } from "@/presentation/lib/api-client";

export default function AccountPage() {
  const router = useRouter();
  const { user, profile, loading, refreshProfile, setProfileDirect, logout } =
    useAuth();
  const { locale, setLocale, t } = useI18n();

  const [translations, setTranslations] = useState<BibleTranslation[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [favLangFilter, setFavLangFilter] = useState<string>("all");
  const [favSearch, setFavSearch] = useState("");
  const [favPage, setFavPage] = useState(1);
  const [togglingFavId, setTogglingFavId] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<Locale>(locale);
  const [defaultTranslationId, setDefaultTranslationId] = useState<string>("");
  const [profileStatus, setProfileStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [resetSent, setResetSent] = useState<string | null>(null);

  // LGPD states
  const [privacyStatus, setPrivacyStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [exporting, setExporting] = useState(false);

  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [purgeConfirmText, setPurgeConfirmText] = useState("");
  const [purgingData, setPurgingData] = useState(false);

  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    apiFetch<{ translations: BibleTranslation[]; favoriteIds: string[] }>(
      "/api/translations",
      { requireAuth: false },
    )
      .then((res) => {
        setTranslations(res.translations);
        setFavoriteIds(res.favoriteIds ?? []);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setPreferredLanguage(profile.preferredLanguage ?? locale);
      setDefaultTranslationId(profile.defaultTranslationId ?? "");
    } else if (user) {
      setDisplayName(user.displayName ?? "");
    }
  }, [profile, user, locale]);

  const isAdmin =
    profile?.role === "admin" ||
    user?.email?.toLowerCase() === ADMIN_EMAIL;

  const translationLanguages = useMemo(
    () => Array.from(new Set(translations.map((tr) => tr.language))).sort(),
    [translations],
  );

  const filteredTranslationsForFav = useMemo(() => {
    const q = favSearch.trim().toLowerCase();
    return translations.filter((tr) => {
      if (favLangFilter !== "all" && tr.language !== favLangFilter) return false;
      if (
        q &&
        !tr.code.toLowerCase().includes(q) &&
        !tr.name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [translations, favLangFilter, favSearch]);

  const pagedTranslationsForFav = useMemo(
    () => paginateArray(filteredTranslationsForFav, favPage, 12),
    [filteredTranslationsForFav, favPage],
  );

  const handleToggleFavorite = async (translationId: string) => {
    setTogglingFavId(translationId);
    try {
      const res = await apiFetch<{ favorited: boolean; favoriteIds: string[] }>(
        "/api/translations/favorites",
        {
          method: "POST",
          body: JSON.stringify({ translationId }),
        },
      );
      setFavoriteIds(res.favoriteIds);
    } catch {
      // Ignore transient error
    } finally {
      setTogglingFavId(null);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileStatus(null);
    setSavingProfile(true);
    try {
      const trimmedName = displayName.trim();
      await updateFirebaseDisplayName(trimmedName);
      const current = getFirebaseAuth().currentUser;
      if (current) {
        await current.getIdToken(true);
      }
      const res = await apiFetch<{ profile: UserProfile }>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          displayName: trimmedName,
          preferredLanguage,
          defaultTranslationId: defaultTranslationId || null,
        }),
      });
      setLocale(preferredLanguage);
      if (res.profile) {
        setProfileDirect(res.profile);
      }
      setProfileStatus({
        type: "success",
        text: "Perfil e preferências salvos com sucesso.",
      });
    } catch (err) {
      setProfileStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao atualizar perfil.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (newPassword.length < 6) {
      setPasswordStatus({
        type: "error",
        text: "A nova senha precisa ter pelo menos 6 caracteres.",
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordStatus({
        type: "error",
        text: "A confirmação da nova senha não coincide.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      await changeUserPassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordStatus({
        type: "success",
        text: "Sua senha foi alterada com segurança.",
      });
    } catch (err) {
      setPasswordStatus({
        type: "error",
        text: translateFirebaseError(err),
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setResetSent(null);
    try {
      await sendPasswordReset(user.email);
      setResetSent(`Link de recuperação enviado para ${user.email}.`);
    } catch (err) {
      setResetSent(translateFirebaseError(err));
    }
  };

  const handleExportData = async () => {
    setPrivacyStatus(null);
    setExporting(true);
    try {
      const currentUser = getFirebaseAuth().currentUser;
      if (!currentUser) {
        throw new Error("Você precisa estar conectado para exportar seus dados.");
      }
      const token = await currentUser.getIdToken();
      const res = await fetch("/api/auth/export", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Não foi possível exportar seus dados.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "bible-marathon-data.json";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setPrivacyStatus({
        type: "success",
        text: "Arquivo JSON com seus dados exportado com sucesso.",
      });
    } catch (err) {
      setPrivacyStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao exportar dados.",
      });
    } finally {
      setExporting(false);
    }
  };

  const handlePurgeData = async (e: FormEvent) => {
    e.preventDefault();
    if (purgeConfirmText.trim().toUpperCase() !== "EXCLUIR DADOS") return;
    setPurgingData(true);
    setPrivacyStatus(null);
    try {
      const res = await apiFetch<{
        summary: {
          deletedLogs: number;
          deletedEnrollments: number;
          deletedPlans: number;
          deletedCustomTranslations: number;
        };
      }>("/api/auth/data", { method: "DELETE" });

      await refreshProfile();
      setFavoriteIds([]);
      setShowPurgeModal(false);
      setPurgeConfirmText("");
      setPrivacyStatus({
        type: "success",
        text: `Dados excluídos (${res.summary.deletedLogs} leituras, ${res.summary.deletedEnrollments} inscrições, ${res.summary.deletedPlans} planos e ${res.summary.deletedCustomTranslations} traduções customizadas). Sua conta permanece ativa.`,
      });
    } catch (err) {
      setPrivacyStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Erro ao excluir dados.",
      });
    } finally {
      setPurgingData(false);
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== "EXCLUIR CONTA") return;
    setDeletingAccount(true);
    setPrivacyStatus(null);
    try {
      await reauthenticateUser(deletePassword);
      await apiFetch("/api/auth/account", { method: "DELETE" });
      await deleteCurrentFirebaseUser();
      setShowDeleteAccountModal(false);
      router.push("/?contaExcluida=1");
    } catch (err) {
      setPrivacyStatus({
        type: "error",
        text: translateFirebaseError(err),
      });
    } finally {
      setDeletingAccount(false);
    }
  };

  const formattedAcceptance = profile?.termsAcceptedAt
    ? new Date(profile.termsAcceptedAt).toLocaleDateString("pt-BR")
    : null;

  return (
    <AppShell
      title={t.accountPage.title}
      subtitle={t.accountPage.subtitle}
      actions={
        isAdmin ? (
          <Link
            href="/admin"
            className="inline-flex min-h-[44px] items-center rounded-lg bg-[#6E4F3A] px-4 text-xs font-semibold text-[#FAF7EE] hover:bg-[#573E2D]"
          >
            {t.accountPage.adminPanelLink}
          </Link>
        ) : undefined
      }
    >
      {loading ? (
        <LoadingPaper />
      ) : !user ? (
        <EmptyPaperState
          title={t.todayPage.signInTitle}
          description={t.todayPage.signInDesc}
          action={
            <div className="flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/cadastro"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#6E4F3A] bg-[#FAF7EE] px-5 text-sm font-semibold text-[#6E4F3A] hover:bg-[#ECE3D8]"
              >
                {t.dashboard.createFreeAccount}
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Profile Settings */}
            <section className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                    {t.accountPage.profileTitle}
                  </h2>
                  <p className="mt-1 text-sm text-[#5C5145]">
                    {t.accountPage.connectedAs}{" "}
                    <span className="font-semibold">{user.email}</span>
                  </p>
                </div>
                {profile?.role && (
                  <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2.5 py-1 text-xs font-semibold uppercase text-[#6E4F3A]">
                    {profile.role === "admin"
                      ? t.adminPage.roleAdmin
                      : profile.role === "organizer"
                        ? t.adminPage.roleOrganizer
                        : t.adminPage.roleMember}
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
                {profileStatus && (
                  <div
                    role="status"
                    className={`rounded-lg border p-3 text-sm font-medium ${
                      profileStatus.type === "success"
                        ? "border-[#3E5C45] bg-[#E3ECE4] text-[#2B4330]"
                        : "border-[#C6938E] bg-[#F6E3E1] text-[#6B2520]"
                    }`}
                  >
                    {profileStatus.text}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="profile-name"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.accountPage.displayName}
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] focus:border-[#3E5C45] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-language"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.accountPage.preferredLanguage}
                  </label>
                  <select
                    id="profile-language"
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value as Locale)}
                    className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C]"
                  >
                    {(Object.keys(LOCALE_LABELS) as Locale[]).map((code) => (
                      <option key={code} value={code}>
                        {LOCALE_LABELS[code]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="profile-translation"
                    className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
                  >
                    {t.accountPage.defaultTranslation}
                  </label>
                  <TranslationSelect
                    id="profile-translation"
                    translations={translations}
                    favoriteIds={favoriteIds}
                    value={defaultTranslationId}
                    onChange={setDefaultTranslationId}
                    includeEmptyOption
                    emptyLabel="Selecionar ao registrar"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37] disabled:opacity-60"
                >
                  {savingProfile ? t.common.saving : t.accountPage.saveProfile}
                </button>
              </form>
            </section>

            {/* Security & Password */}
            <section className="space-y-6 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 sm:p-6">
              <div>
                <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                  {t.accountPage.changePasswordTitle}
                </h2>

                <form onSubmit={handleChangePassword} className="mt-4 space-y-3.5">
                  {passwordStatus && (
                    <div
                      role="status"
                      className={`rounded-lg border p-3 text-sm font-medium ${
                        passwordStatus.type === "success"
                          ? "border-[#3E5C45] bg-[#E3ECE4] text-[#2B4330]"
                          : "border-[#C6938E] bg-[#F6E3E1] text-[#6B2520]"
                      }`}
                    >
                      {passwordStatus.text}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="current-pass"
                      className="mb-1 block text-sm font-semibold text-[#2A231C]"
                    >
                      {t.accountPage.currentPassword}
                    </label>
                    <input
                      id="current-pass"
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] focus:border-[#3E5C45] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="new-pass"
                      className="mb-1 block text-sm font-semibold text-[#2A231C]"
                    >
                      {t.accountPage.newPassword}
                    </label>
                    <input
                      id="new-pass"
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] focus:border-[#3E5C45] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-pass"
                      className="mb-1 block text-sm font-semibold text-[#2A231C]"
                    >
                      {t.accountPage.confirmNewPassword}
                    </label>
                    <input
                      id="confirm-new-pass"
                      type="password"
                      required
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] focus:border-[#3E5C45] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="min-h-[44px] rounded-lg bg-[#6E4F3A] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#573E2D] disabled:opacity-60"
                  >
                    {savingPassword ? t.common.saving : t.accountPage.updatePassword}
                  </button>
                </form>
              </div>

              <div className="border-t border-[#D8CEB8] pt-4">
                {resetSent && (
                  <p className="mb-3 rounded-lg bg-[#EFE9DA] p-2.5 text-xs font-medium text-[#2A231C]">
                    {resetSent}
                  </p>
                )}
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleSendResetEmail}
                    className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold text-[#2A231C] hover:bg-[#E2D9C5]"
                  >
                    {t.accountPage.sendResetEmail}
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="min-h-[44px] rounded-lg border border-[#8E3B36] bg-[#F6E3E1] px-4 text-sm font-semibold text-[#6B2520] hover:bg-[#EED3D0]"
                  >
                    {t.accountPage.signOut}
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Favorite Translations Manager */}
          <section className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 sm:p-6">
            <div className="flex flex-col gap-3 border-b border-[#E6DEC9] pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                  {t.accountPage.favoriteTranslationsTitle} ({favoriteIds.length})
                </h2>
                <p className="mt-0.5 text-sm text-[#5C5145]">
                  {t.accountPage.favoriteTranslationsDesc}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  value={favSearch}
                  onChange={(e) => {
                    setFavSearch(e.target.value);
                    setFavPage(1);
                  }}
                  placeholder={`${t.common.search}...`}
                  className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
                />
                <select
                  aria-label={t.accountPage.filterByLang}
                  value={favLangFilter}
                  onChange={(e) => {
                    setFavLangFilter(e.target.value);
                    setFavPage(1);
                  }}
                  className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
                >
                  <option value="all">{t.accountPage.allLanguages}</option>
                  {translationLanguages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {pagedTranslationsForFav.items.map((tr) => {
                const isFav = favoriteIds.includes(tr.id);
                return (
                  <button
                    key={tr.id}
                    type="button"
                    disabled={togglingFavId === tr.id}
                    onClick={() => handleToggleFavorite(tr.id)}
                    aria-pressed={isFav}
                    title={t.common.onlyFavorites}
                    className={`flex min-h-[44px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                      isFav
                        ? "border-[#3E5C45] bg-[#E3ECE4] text-[#2B4330]"
                        : "border-[#D8CEB8] bg-[#F5F0E4] text-[#2A231C] hover:bg-[#EFE9DA]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {tr.code} - {tr.name}
                      </p>
                      <p className="text-[11px] opacity-80">
                        {tr.language} |{" "}
                        {tr.canonType === "catholic_73" ? t.common.books73 : t.common.books66}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center">
                      <Star
                        className={
                          isFav
                            ? "h-4 w-4 fill-[#3E5C45] text-[#3E5C45]"
                            : "h-4 w-4 text-[#6E4F3A]"
                        }
                        aria-hidden="true"
                      />
                      {isFav && (
                        <span className="sr-only">{t.common.onlyFavorites}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-4">
              <PaginationControls
                page={pagedTranslationsForFav.pagination.page}
                totalPages={pagedTranslationsForFav.pagination.totalPages}
                totalItems={pagedTranslationsForFav.pagination.totalItems}
                pageSize={pagedTranslationsForFav.pagination.pageSize}
                onPageChange={setFavPage}
              />
            </div>
          </section>

          {/* LGPD Privacy and Data Control Section */}
          <section className="rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5 sm:p-6">
            <div className="flex flex-col gap-2 border-b border-[#E6DEC9] pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-serif-editorial text-lg font-semibold text-[#2A231C]">
                  {t.accountPage.lgpdTitle}
                </h2>
                <p className="mt-0.5 text-sm text-[#5C5145]">{t.accountPage.lgpdDesc}</p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs font-semibold">
                <Link href="/termos" className="text-[#3E5C45] underline">
                  {t.nav.terms}
                </Link>
                <Link href="/privacidade" className="text-[#3E5C45] underline">
                  {t.nav.privacy}
                </Link>
              </div>
            </div>

            {formattedAcceptance && (
              <p className="mt-3 text-xs text-[#5C5145]">
                Termos e Política aceitos em{" "}
                <span className="font-semibold text-[#2A231C]">{formattedAcceptance}</span>{" "}
                (versão {profile?.consentVersion ?? "-"}).
              </p>
            )}

            {privacyStatus && (
              <div
                role="status"
                className={`mt-4 rounded-lg border p-3 text-sm font-medium ${
                  privacyStatus.type === "success"
                    ? "border-[#3E5C45] bg-[#E3ECE4] text-[#2B4330]"
                    : "border-[#C6938E] bg-[#F6E3E1] text-[#6B2520]"
                }`}
              >
                {privacyStatus.text}
              </div>
            )}

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="flex flex-col justify-between rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] p-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#2A231C]">
                    {t.accountPage.exportJson}
                  </h3>
                  <p className="mt-1 text-xs text-[#5C5145]">
                    Baixe uma cópia completa em JSON do seu perfil, planos, inscrições e diário.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportData}
                  className="mt-4 min-h-[44px] rounded-lg border border-[#3E5C45] bg-[#FAF7EE] px-4 text-xs font-semibold text-[#3E5C45] hover:bg-[#E3ECE4] disabled:opacity-60"
                >
                  {exporting ? t.common.loading : t.accountPage.exportJson}
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] p-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#2A231C]">
                    {t.accountPage.purgeData}
                  </h3>
                  <p className="mt-1 text-xs text-[#5C5145]">
                    Apaga histórico, inscrições, planos criados e traduções customizadas, mantendo sua conta.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPurgeConfirmText("");
                    setShowPurgeModal(true);
                  }}
                  className="mt-4 min-h-[44px] rounded-lg border border-[#9A562B] bg-[#F5E6DB] px-4 text-xs font-semibold text-[#7D411D] hover:bg-[#ECD4C3]"
                >
                  {t.accountPage.purgeData}
                </button>
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-[#C6938E] bg-[#F6E3E1]/50 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#6B2520]">
                    {t.accountPage.deleteAccount}
                  </h3>
                  <p className="mt-1 text-xs text-[#6B2520]">
                    Remove permanentemente todos os seus dados no banco e sua conta no Firebase Auth.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeletePassword("");
                    setDeleteConfirmText("");
                    setShowDeleteAccountModal(true);
                  }}
                  className="mt-4 min-h-[44px] rounded-lg border border-[#8E3B36] bg-[#8E3B36] px-4 text-xs font-semibold text-[#FAF7EE] hover:bg-[#732E2A]"
                >
                  {t.accountPage.deleteAccount}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Modal: Purge Reading Data Only */}
      <ModalDialog
        open={showPurgeModal}
        title={t.accountPage.purgeData}
        onClose={() => setShowPurgeModal(false)}
      >
        <form onSubmit={handlePurgeData} className="space-y-4">
          <p className="text-sm text-[#5C5145]">
            Esta ação apaga permanentemente todos os seus registros de leitura, anotações,
            inscrições em planos, planos criados por você e traduções customizadas.
          </p>
          <div>
            <label
              htmlFor="purge-confirm"
              className="mb-1.5 block text-xs font-semibold text-[#2A231C]"
            >
              Digite <span className="font-bold">EXCLUIR DADOS</span> para confirmar:
            </label>
            <input
              id="purge-confirm"
              type="text"
              required
              value={purgeConfirmText}
              onChange={(e) => setPurgeConfirmText(e.target.value)}
              placeholder="EXCLUIR DADOS"
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPurgeModal(false)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={
                purgingData || purgeConfirmText.trim().toUpperCase() !== "EXCLUIR DADOS"
              }
              className="min-h-[44px] rounded-lg bg-[#9A562B] px-5 text-sm font-semibold text-[#FAF7EE] disabled:opacity-50"
            >
              {purgingData ? t.common.saving : t.common.confirm}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Delete Account Permanently */}
      <ModalDialog
        open={showDeleteAccountModal}
        title={t.accountPage.deleteAccount}
        onClose={() => setShowDeleteAccountModal(false)}
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <div className="rounded-lg border border-[#C6938E] bg-[#F6E3E1] p-3 text-sm text-[#6B2520]">
            Atenção: esta ação é irreversível. Todos os seus dados pessoais, diário, planos e sua
            credencial de acesso serão eliminados imediatamente.
          </div>

          <div>
            <label
              htmlFor="delete-acc-password"
              className="mb-1.5 block text-xs font-semibold text-[#2A231C]"
            >
              {t.accountPage.currentPassword}
            </label>
            <input
              id="delete-acc-password"
              type="password"
              required
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
            />
          </div>

          <div>
            <label
              htmlFor="delete-acc-confirm"
              className="mb-1.5 block text-xs font-semibold text-[#2A231C]"
            >
              Digite <span className="font-bold">EXCLUIR CONTA</span> para confirmar:
            </label>
            <input
              id="delete-acc-confirm"
              type="text"
              required
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="EXCLUIR CONTA"
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm text-[#2A231C]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDeleteAccountModal(false)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={
                deletingAccount ||
                !deletePassword ||
                deleteConfirmText.trim().toUpperCase() !== "EXCLUIR CONTA"
              }
              className="min-h-[44px] rounded-lg bg-[#8E3B36] px-5 text-sm font-semibold text-[#FAF7EE] disabled:opacity-50"
            >
              {deletingAccount ? t.common.saving : t.common.confirm}
            </button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
