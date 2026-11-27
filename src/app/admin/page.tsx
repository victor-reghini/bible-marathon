"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ADMIN_EMAIL, type UserProfile } from "@/domain/entities/user";
import type { PaginationMeta } from "@/domain/value-objects/pagination";
import { AppShell } from "@/presentation/components/app-shell";
import {
  EmptyPaperState,
  ErrorBanner,
  LoadingPaper,
  PaginationControls,
} from "@/presentation/components/ui-primitives";
import { useAuth } from "@/presentation/context/auth-context";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch } from "@/presentation/lib/api-client";

export default function AdminPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const { t } = useI18n();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const isAdmin =
    profile?.role === "admin" || user?.email?.toLowerCase() === ADMIN_EMAIL;

  const loadUsers = useCallback(
    async (query: string, targetPage: number) => {
      if (!user || !isAdmin) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const qs = new URLSearchParams();
        qs.set("page", String(targetPage));
        qs.set("pageSize", "15");
        if (query.trim()) qs.set("search", query.trim());

        const res = await apiFetch<{
          users: UserProfile[];
          pagination: PaginationMeta;
        }>(`/api/admin/users?${qs.toString()}`);
        setUsers(res.users);
        setPagination(res.pagination);
        if (res.pagination && res.pagination.page !== targetPage) {
          setPage(res.pagination.page);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao carregar usuários.");
      } finally {
        setLoading(false);
      }
    },
    [user, isAdmin],
  );

  useEffect(() => {
    if (!authLoading) {
      loadUsers(appliedSearch, page);
    }
  }, [authLoading, loadUsers, appliedSearch, page]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(search);
  };

  const handleRoleToggle = async (target: UserProfile) => {
    const nextRole = target.role === "organizer" ? "member" : "organizer";
    setUpdatingId(target.id);
    setError(null);
    try {
      const res = await apiFetch<{ user: UserProfile }>(
        `/api/admin/users/${target.id}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({ role: nextRole }),
        },
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? res.user : u)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao atualizar papel.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AppShell title={t.adminPage.title} subtitle={t.adminPage.subtitle}>
      {authLoading || loading ? (
        <LoadingPaper />
      ) : !user || !isAdmin ? (
        <EmptyPaperState
          title={t.adminPage.title}
          description={t.adminPage.forbidden}
        />
      ) : (
        <div className="space-y-5">
          {error && (
            <ErrorBanner
              message={error}
              onRetry={() => loadUsers(appliedSearch, page)}
            />
          )}

          <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.adminPage.searchPlaceholder}
              className="min-h-[44px] flex-1 rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-3.5 text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] rounded-lg bg-[#3E5C45] px-5 text-sm font-semibold text-[#FAF7EE]"
            >
              {t.common.search}
            </button>
          </form>

          <div className="space-y-2.5">
            {users.map((u) => {
              const isMainAdmin = (u.email ?? "").toLowerCase() === ADMIN_EMAIL;
              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#2A231C]">
                        {u.displayName}
                      </span>
                      <span className="rounded border border-[#D8CEB8] bg-[#EFE9DA] px-2 py-0.5 text-xs font-semibold text-[#6E4F3A]">
                        {u.role === "admin"
                          ? t.adminPage.roleAdmin
                          : u.role === "organizer"
                            ? t.adminPage.roleOrganizer
                            : t.adminPage.roleMember}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C5145]">{u.email}</p>
                  </div>

                  {!isMainAdmin && (
                    <button
                      type="button"
                      disabled={updatingId === u.id}
                      onClick={() => handleRoleToggle(u)}
                      className={`min-h-[44px] shrink-0 rounded-lg px-4 text-xs font-semibold ${
                        u.role === "organizer"
                          ? "border border-[#C6938E] bg-[#F6E3E1] text-[#6B2520]"
                          : "bg-[#3E5C45] text-[#FAF7EE]"
                      }`}
                    >
                      {updatingId === u.id
                        ? t.common.saving
                        : u.role === "organizer"
                          ? t.adminPage.removeOrganizer
                          : t.adminPage.makeOrganizer}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {pagination && (
            <PaginationControls
              page={pagination.page}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              pageSize={pagination.pageSize}
              onPageChange={(next) => {
                setPage(next);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
