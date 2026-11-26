"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  signUpWithEmail,
  translateFirebaseError,
} from "@/infrastructure/auth/firebase-client";
import { AppShell } from "@/presentation/components/app-shell";

export default function SignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas digitadas não coincidem.");
      return;
    }
    if (!acceptedLegal) {
      setError(
        "Para criar sua conta, confirme que leu e concorda com os Termos de Uso e a Política de Privacidade.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const user = await signUpWithEmail(email, password, displayName);
      const token = await user.getIdToken();
      await fetch("/api/auth/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ acceptTerms: true }),
      });
      router.push("/");
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Criar conta"
      subtitle="Salve seus planos pessoais de leitura bíblica e acompanhe seu progresso em qualquer dispositivo."
    >
      <div className="mx-auto max-w-md rounded-xl border border-[#D8CEB8] bg-[#FAF7EE] p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#C6938E] bg-[#F6E3E1] p-3 text-sm font-medium text-[#6B2520]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="signup-name"
              className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
            >
              Seu nome
            </label>
            <input
              id="signup-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Como deseja ser chamado"
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] placeholder:text-[#7B6E5F] focus:border-[#3E5C45] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
            >
              E-mail
            </label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] placeholder:text-[#7B6E5F] focus:border-[#3E5C45] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
            >
              Senha
            </label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] placeholder:text-[#7B6E5F] focus:border-[#3E5C45] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="signup-confirm"
              className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
            >
              Confirmar senha
            </label>
            <input
              id="signup-confirm"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repita a senha"
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] placeholder:text-[#7B6E5F] focus:border-[#3E5C45] focus:outline-none"
            />
          </div>

          <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border border-[#D8CEB8] bg-[#EFE9DA] p-3 text-xs leading-relaxed text-[#2A231C]">
            <input
              type="checkbox"
              checked={acceptedLegal}
              onChange={(e) => setAcceptedLegal(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#3E5C45]"
            />
            <span>
              Concordo com os{" "}
              <Link
                href="/termos"
                target="_blank"
                className="font-semibold text-[#3E5C45] underline"
              >
                Termos de Uso
              </Link>{" "}
              e autorizo o tratamento dos meus dados de leitura bíblica conforme a{" "}
              <Link
                href="/privacidade"
                target="_blank"
                className="font-semibold text-[#3E5C45] underline"
              >
                Política de Privacidade (LGPD)
              </Link>
              .
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-lg bg-[#3E5C45] px-4 py-2.5 text-sm font-semibold text-[#FAF7EE] transition-colors hover:bg-[#314A37] disabled:opacity-60"
          >
            {submitting ? "Criando conta..." : "Criar minha conta"}
          </button>
        </form>

        <p className="mt-5 border-t border-[#D8CEB8] pt-4 text-sm text-[#5C5145]">
          Já possui uma conta?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#3E5C45] underline-offset-4 hover:underline"
          >
            Entrar agora
          </Link>
        </p>
      </div>
    </AppShell>
  );
}
