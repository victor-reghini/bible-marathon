"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen,
  CalendarCheck,
  Compass,
  Download,
  Home,
  NotebookPen,
  ShieldCheck,
  UserCircle,
  Users,
} from "lucide-react";
import { ADMIN_EMAIL, type Locale } from "@/domain/entities/user";
import { useAuth } from "@/presentation/context/auth-context";
import { LOCALE_LABELS } from "@/presentation/i18n/dictionaries";
import { useI18n } from "@/presentation/i18n/i18n-context";
import { apiFetch } from "@/presentation/lib/api-client";
import type { BeforeInstallPromptEvent } from "./pwa-register";
import { BrandMark } from "./ui-primitives";

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { user, profile, setProfileDirect } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const isAdmin =
    profile?.role === "admin" ||
    user?.email?.toLowerCase() === ADMIN_EMAIL;

  const desktopNavItems = [
    { href: "/", label: t.nav.home, icon: Home },
    { href: "/hoje", label: t.nav.today, icon: CalendarCheck },
    { href: "/planos", label: t.nav.plans, icon: Compass },
    { href: "/comunidades", label: t.nav.communities, icon: Users },
    { href: "/diario", label: t.nav.diary, icon: NotebookPen },
    { href: "/conta", label: t.nav.account, icon: UserCircle },
    ...(isAdmin ? [{ href: "/admin", label: t.nav.admin, icon: ShieldCheck }] : []),
  ];

  const mobileBottomNavItems = [
    { href: "/", label: t.nav.home, icon: Home },
    { href: "/hoje", label: t.nav.today, icon: CalendarCheck },
    { href: "/planos", label: t.nav.plans, icon: Compass },
    { href: "/comunidades", label: t.nav.communities, icon: Users },
    { href: "/diario", label: t.nav.diary, icon: NotebookPen },
  ];

  useEffect(() => {
    const syncPrompt = () => {
      setInstallPrompt(window.__pwaInstallPrompt ?? null);
    };
    syncPrompt();
    window.addEventListener("pwa-install-available", syncPrompt);
    return () => {
      window.removeEventListener("pwa-install-available", syncPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    window.__pwaInstallPrompt = null;
    setInstallPrompt(null);
  };

  const handleLocaleChange = async (nextLocale: Locale) => {
    setLocale(nextLocale);
    if (user) {
      try {
        const res = await apiFetch<{ profile: NonNullable<typeof profile> }>(
          "/api/auth/profile",
          {
            method: "PATCH",
            body: JSON.stringify({ preferredLanguage: nextLocale }),
          },
        );
        if (res.profile) {
          setProfileDirect(res.profile);
        }
      } catch {
        // Local selection still applies immediately
      }
    }
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-dvh bg-[#F5F0E4] text-[#2A231C] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#D8CEB8] lg:bg-[#EAE2CF]">
        <div className="flex items-center gap-3 border-b border-[#D8CEB8] px-5 py-5">
          <BrandMark className="h-8 w-8 shrink-0" />
          <div>
            <Link
              href="/"
              className="font-serif-editorial text-lg font-semibold leading-tight text-[#2A231C]"
            >
              Bible Marathon
            </Link>
            <p className="text-xs text-[#5C5145]">{t.appTagline}</p>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 space-y-1.5 p-3">
          {desktopNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5C45] ${
                  active
                    ? "bg-[#3E5C45] text-[#FAF7EE]"
                    : "text-[#2A231C] hover:bg-[#DFD5BE]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-3">
            <Link
              href="/planos/novo"
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#6E4F3A] bg-[#FAF7EE] px-3.5 py-2.5 text-sm font-semibold text-[#6E4F3A] transition-colors hover:bg-[#ECE3D8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E4F3A]"
            >
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.newPlan}</span>
            </Link>
          </div>
        </nav>

        <div className="space-y-3 border-t border-[#D8CEB8] p-4">
          <div>
            <label
              htmlFor="desktop-lang-select"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#5C5145]"
            >
              {t.accountPage.preferredLanguage}
            </label>
            <select
              id="desktop-lang-select"
              value={locale}
              onChange={(e) => handleLocaleChange(e.target.value as Locale)}
              className="min-h-[40px] w-full rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-2.5 text-xs font-semibold text-[#2A231C]"
            >
              {(Object.keys(LOCALE_LABELS) as Locale[]).map((code) => (
                <option key={code} value={code}>
                  {LOCALE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>

          {installPrompt && (
            <button
              type="button"
              onClick={handleInstall}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#3E5C45] bg-[#E3ECE4] px-3 py-2 text-xs font-semibold text-[#2B4330] hover:bg-[#D5E4D7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5C45]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.nav.installMobile}</span>
            </button>
          )}
          <div className="text-xs text-[#5C5145]">
            {user ? (
              <div>
                <p className="truncate font-semibold text-[#2A231C]">
                  {profile?.displayName || user.displayName || "Reader"}
                </p>
                <p className="truncate">{user.email}</p>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#6E4F3A] px-3 py-2 text-xs font-semibold text-[#FAF7EE] hover:bg-[#573E2D]"
              >
                {t.nav.signIn}
              </Link>
            )}
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-[#D8CEB8] pt-2.5 text-[11px] text-[#5C5145]">
            <Link href="/termos" className="hover:text-[#2A231C] hover:underline">
              {t.nav.terms}
            </Link>
            <Link href="/privacidade" className="hover:text-[#2A231C] hover:underline">
              {t.nav.privacy}
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile Top Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[#D8CEB8] bg-[#EFE9DA]/95 px-3 py-2 lg:hidden">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <BrandMark className="h-7 w-7 shrink-0" />
            <span className="truncate font-serif-editorial text-base font-semibold text-[#2A231C]">
              Bible Marathon
            </span>
          </Link>

          <div className="flex items-center gap-1.5">
            <select
              aria-label={t.accountPage.preferredLanguage}
              value={locale}
              onChange={(e) => handleLocaleChange(e.target.value as Locale)}
              className="min-h-[44px] rounded-lg border border-[#BFB297] bg-[#FAF7EE] px-2 text-xs font-semibold uppercase text-[#2A231C]"
            >
              {(Object.keys(LOCALE_LABELS) as Locale[]).map((code) => (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                </option>
              ))}
            </select>

            {installPrompt && (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#3E5C45] bg-[#E3ECE4] px-2.5 text-xs font-semibold text-[#2B4330]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.installShort}</span>
              </button>
            )}

            {user ? (
              <Link
                href="/conta"
                aria-label={t.nav.account}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#D8CEB8] bg-[#FAF7EE] text-[#2A231C]"
              >
                <UserCircle className="h-5 w-5" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3E5C45] px-3 text-xs font-semibold text-[#FAF7EE]"
              >
                {t.nav.signIn}
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-8">
          {(title || actions) && (
            <div className="mb-6 flex flex-col gap-3 border-b border-[#D8CEB8] pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                {title && (
                  <h1 className="font-serif-editorial text-2xl font-semibold tracking-tight text-[#2A231C] sm:text-3xl">
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p className="mt-1 text-sm text-[#5C5145]">{subtitle}</p>
                )}
              </div>
              {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
          )}

          {children}

          <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#D8CEB8] pt-4 text-xs text-[#5C5145]">
            <span>Bible Marathon</span>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/termos"
                className="inline-flex min-h-[44px] items-center hover:text-[#2A231C] hover:underline"
              >
                {t.nav.terms}
              </Link>
              <Link
                href="/privacidade"
                className="inline-flex min-h-[44px] items-center hover:text-[#2A231C] hover:underline"
              >
                {t.nav.privacy}
              </Link>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D8CEB8] bg-[#EAE2CF] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileBottomNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3E5C45] ${
                  active
                    ? "bg-[#E3ECE4] text-[#2B4330]"
                    : "text-[#5C5145] hover:text-[#2A231C]"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
