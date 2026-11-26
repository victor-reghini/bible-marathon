"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  signInWithEmail,
  translateFirebaseError,
} from "@/infrastructure/auth/firebase-client";
import { AppShell } from "@/presentation/components/app-shell";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      router.push("/");
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Entrar na sua conta"
      subtitle="Acesse seus planos pessoais, marcações diárias e histórico por tradução."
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
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
            >
              E-mail
            </label>
            <input
              id="login-email"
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
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
            >
              Senha
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Sua senha"
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] placeholder:text-[#7B6E5F] focus:border-[#3E5C45] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-lg bg-[#3E5C45] px-4 py-2.5 text-sm font-semibold text-[#FAF7EE] transition-colors hover:bg-[#314A37] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E5C45]"
          >
            {submitting ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <div className="mt-5 flex flex-col gap-2 border-t border-[#D8CEB8] pt-4 text-sm text-[#5C5145]">
          <Link
            href="/recuperar-senha"
            className="inline-flex min-h-[44px] items-center font-medium text-[#6E4F3A] underline-offset-4 hover:underline"
          >
            Esqueci minha senha
          </Link>
          <p>
            Ainda não tem cadastro?{" "}
            <Link
              href="/cadastro"
              className="font-semibold text-[#3E5C45] underline-offset-4 hover:underline"
            >
              Criar conta gratuita
            </Link>
          </p>
          <p className="pt-2 text-xs">
            Consulte nossos{" "}
            <Link href="/termos" className="font-semibold text-[#3E5C45] underline">
              Termos de Uso
            </Link>{" "}
            e{" "}
            <Link href="/privacidade" className="font-semibold text-[#3E5C45] underline">
              Política de Privacidade (LGPD)
            </Link>
            .
          </p>
        </div>
      </div>
    </AppShell>
  );
}
