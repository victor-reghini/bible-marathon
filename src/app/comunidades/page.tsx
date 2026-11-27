"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Globe, Lock } from "lucide-react";
import type { CommunitySummary } from "@/domain/entities/community";
import { ADMIN_EMAIL } from "@/domain/entities/user";
import { paginateArray } from "@/domain/value-objects/pagination";
import { AppShell } from "@/presentation/components/app-shell";
import {
  EmptyPaperState,
  ErrorBanner,
  LoadingPaper,
  ModalDialog,
  PaginationControls,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch } from "@/presentation/lib/api-client";

export default function CommunitiesPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const { t } = useI18n();

  const [tab, setTab] = useState<"mine" | "explore">("mine");
  const [page, setPage] = useState(1);
  const [communities, setCommunities] = useState<CommunitySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [inviteCode, setInviteCode] = useState("");
  const [joiningByCode, setJoiningByCode] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newIsPublic, setNewIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  const canCreate =
    profile?.role === "organizer" ||
    profile?.role === "admin" ||
    user?.email?.toLowerCase() === ADMIN_EMAIL;

  const loadCommunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ communities: CommunitySummary[] }>(
        "/api/communities",
        { requireAuth: false },
      );
      setCommunities(res.communities);
      if (!user) {
        setTab("explore");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao carregar comunidades.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      loadCommunities();
    }
  }, [authLoading, loadCommunities]);

  const handleJoinByCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    setJoiningByCode(true);
    setError(null);
    try {
      const res = await apiFetch<{ community: { id: string; name: string } }>(
        "/api/communities/join-code",
        {
          method: "POST",
          body: JSON.stringify({ inviteCode: inviteCode.trim().toUpperCase() }),
        },
      );
      setInviteCode("");
      router.push(`/comunidades/${res.community.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Código inválido.");
    } finally {
      setJoiningByCode(false);
    }
  };

  const handleCreateCommunity = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await apiFetch<{ community: { id: string } }>("/api/communities", {
        method: "POST",
        body: JSON.stringify({
          name: newName.trim(),
          description: newDesc.trim(),
          isPublic: newIsPublic,
        }),
      });
      setShowCreateModal(false);
      setNewName("");
      setNewDesc("");
      router.push(`/comunidades/${res.community.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao criar comunidade.");
    } finally {
      setCreating(false);
    }
  };

  const handleJoinPublic = async (communityId: string) => {
    if (!user) {
      router.push("/login");
      return;
    }
    setError(null);
    try {
      await apiFetch(`/api/communities/${communityId}/join`, { method: "POST" });
      setFeedback(t.communitiesPage.joinButton);
      await loadCommunities();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao participar.");
    }
  };

  const myCommunities = communities.filter((c) => c.isMember || c.isOrganizer);
  const publicCommunities = communities.filter((c) => c.isPublic);
  const visibleList = tab === "mine" ? myCommunities : publicCommunities;
  const pagedCommunities = useMemo(
    () => paginateArray(visibleList, page, 10),
    [visibleList, page],
  );

  return (
    <AppShell
      title={t.communitiesPage.title}
      subtitle={t.communitiesPage.subtitle}
      actions={
        canCreate ? (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="min-h-[44px] rounded-lg bg-[#3E5C45] px-4 text-sm font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
          >
            {t.communitiesPage.createButton}
          </button>
        ) : undefined
      }
    >
      {error && <ErrorBanner message={error} onRetry={loadCommunities} />}

      {feedback && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-[#3E5C45] bg-[#E3ECE4] p-3.5 text-sm font-semibold text-[#2B4330]"
        >
          {feedback}
        </div>
      )}

      {!canCreate && user && (
        <p className="mb-4 rounded-xl border border-[#D8CEB8] bg-[#EFE9DA] p-3.5 text-xs text-[#5C5145]">
          {t.communitiesPage.organizerOnlyHint}
        </p>
      )}

      {/* Join by invite code */}
      <form
        onSubmit={handleJoinByCode}
        className="mb-6 flex flex-col gap-3 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="invite-code-input"
            className="mb-1 block text-xs font-semibold text-[#5C5145]"
          >
            {t.communitiesPage.joinByCode}
          </label>
          <input
            id="invite-code-input"
            type="text"
            required
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder={t.communitiesPage.invitePlaceholder}
            className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm uppercase text-[#2A231C]"
          />
        </div>
        <button
          type="submit"
          disabled={joiningByCode}
          className="min-h-[44px] shrink-0 rounded-lg bg-[#6E4F3A] px-5 text-sm font-semibold text-[#FAF7EE] hover:bg-[#573E2D] disabled:opacity-60"
        >
          {joiningByCode ? t.common.loading : t.communitiesPage.joinButton}
        </button>
      </form>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-[#D8CEB8] pb-3">
        {user && (
          <button
            type="button"
            onClick={() => {
              setTab("mine");
              setPage(1);
            }}
            className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
              tab === "mine"
                ? "bg-[#3E5C45] text-[#FAF7EE]"
                : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
            }`}
          >
            {t.communitiesPage.myCommunities} ({myCommunities.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setTab("explore");
            setPage(1);
          }}
          className={`min-h-[44px] rounded-lg px-4 text-sm font-semibold ${
            tab === "explore"
              ? "bg-[#3E5C45] text-[#FAF7EE]"
              : "border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
          }`}
        >
          {t.communitiesPage.explorePublic} ({publicCommunities.length})
        </button>
      </div>

      {loading || authLoading ? (
        <LoadingPaper />
      ) : visibleList.length === 0 ? (
        <EmptyPaperState
          title={t.communitiesPage.title}
          description={t.communitiesPage.organizerOnlyHint}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {pagedCommunities.items.map((comm) => (
              <article
                key={comm.id}
                className="flex flex-col justify-between rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    {comm.isPublic ? (
                      <span className="inline-flex items-center gap-1 rounded border border-[#B7CEBC] bg-[#E3ECE4] px-2 py-0.5 text-[#2B4330]">
                        <Globe className="h-3 w-3" aria-hidden="true" />
                        <span>{t.communitiesPage.publicLabel}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded border border-[#DFB99E] bg-[#F5E6DB] px-2 py-0.5 text-[#7D411D]">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>{t.communitiesPage.privateLabel}</span>
                      </span>
                    )}
                    <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-[#6E4F3A]">
                      {comm.membersCount} {t.communitiesPage.membersCount}
                    </span>
                    <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-[#5C5145]">
                      {comm.plansCount} {(t.nav?.plans ?? "Planos").toLowerCase()}
                    </span>
                    {comm.isOrganizer && (
                      <span className="rounded border border-[#B7CEBC] bg-[#E3ECE4] px-2 py-0.5 text-[#2B4330]">
                        {t.adminPage.roleOrganizer}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 font-serif-editorial text-lg font-semibold text-[#2A231C]">
                    <Link href={`/comunidades/${comm.id}`} className="hover:underline">
                      {comm.name}
                    </Link>
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5C5145]">
                    {t.adminPage.roleOrganizer}: {comm.organizerName}
                  </p>
                  {comm.description && (
                    <p className="mt-2 text-sm text-[#5C5145]">{comm.description}</p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E6DEC9] pt-3">
                  <Link
                    href={`/comunidades/${comm.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-4 text-xs font-semibold text-[#FAF7EE] hover:bg-[#314A37]"
                  >
                    Abrir comunidade
                  </Link>
                  {!comm.isMember && !comm.isOrganizer && comm.isPublic && (
                    <button
                      type="button"
                      onClick={() => handleJoinPublic(comm.id)}
                      className="min-h-[44px] rounded-lg border border-[#6E4F3A] bg-[#EFE9DA] px-4 text-xs font-semibold text-[#6E4F3A]"
                    >
                      {t.communitiesPage.joinButton}
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          <PaginationControls
            page={pagedCommunities.pagination.page}
            totalPages={pagedCommunities.pagination.totalPages}
            totalItems={pagedCommunities.pagination.totalItems}
            pageSize={pagedCommunities.pagination.pageSize}
            onPageChange={(next) => {
              setPage(next);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      )}

      {/* Modal Create Community */}
      <ModalDialog
        open={showCreateModal}
        title={t.communitiesPage.createTitle}
        onClose={() => setShowCreateModal(false)}
      >
        <form onSubmit={handleCreateCommunity} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
              Nome da comunidade
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2A231C]">
              Descrição
            </label>
            <textarea
              rows={3}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              className="w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] p-3 text-sm"
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-[#2A231C]">
              {t.communitiesPage.visibilityLabel}
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <label
                className={`flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-lg border p-3 ${
                  newIsPublic
                    ? "border-[#3E5C45] bg-[#E3ECE4]"
                    : "border-[#D8CEB8] bg-[#EFE9DA]"
                }`}
              >
                <input
                  type="radio"
                  name="community-visibility"
                  checked={newIsPublic}
                  onChange={() => setNewIsPublic(true)}
                  className="mt-1 h-4 w-4 accent-[#3E5C45]"
                />
                <div>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-[#2A231C]">
                    <Globe className="h-3.5 w-3.5 text-[#3E5C45]" aria-hidden="true" />
                    {t.communitiesPage.publicLabel}
                  </span>
                  <p className="mt-0.5 text-xs text-[#5C5145]">
                    {t.communitiesPage.publicOptionDesc}
                  </p>
                </div>
              </label>

              <label
                className={`flex min-h-[44px] cursor-pointer items-start gap-2.5 rounded-lg border p-3 ${
                  !newIsPublic
                    ? "border-[#6E4F3A] bg-[#F5E6DB]"
                    : "border-[#D8CEB8] bg-[#EFE9DA]"
                }`}
              >
                <input
                  type="radio"
                  name="community-visibility"
                  checked={!newIsPublic}
                  onChange={() => setNewIsPublic(false)}
                  className="mt-1 h-4 w-4 accent-[#6E4F3A]"
                />
                <div>
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-[#2A231C]">
                    <Lock className="h-3.5 w-3.5 text-[#6E4F3A]" aria-hidden="true" />
                    {t.communitiesPage.privateLabel}
                  </span>
                  <p className="mt-0.5 text-xs text-[#5C5145]">
                    {t.communitiesPage.privateOptionDesc}
                  </p>
                </div>
              </label>
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#EFE9DA] px-4 text-sm font-semibold"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={creating}
              className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE]"
            >
              {creating ? t.common.saving : t.communitiesPage.createButton}
            </button>
          </div>
        </form>
      </ModalDialog>
    </AppShell>
  );
}
