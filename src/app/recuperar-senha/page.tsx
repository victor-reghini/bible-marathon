"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  sendPasswordReset,
  translateFirebaseError,
} from "@/infrastructure/auth/firebase-client";
import { AppShell } from "@/presentation/components/app-shell";

export default function RecoverPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);
    setSubmitting(true);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(translateFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Recuperar conta"
      subtitle="Enviaremos um link de redefinição de senha para o seu e-mail cadastrado."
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

          {sent && (
            <div
              role="status"
              className="rounded-lg border border-[#3E5C45] bg-[#E3ECE4] p-3 text-sm font-medium text-[#2B4330]"
            >
              E-mail de recuperação enviado para {email}. Verifique sua caixa de entrada e spam.
            </div>
          )}

          <div>
            <label
              htmlFor="recover-email"
              className="mb-1.5 block text-sm font-semibold text-[#2A231C]"
            >
              E-mail da conta
            </label>
            <input
              id="recover-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="min-h-[44px] w-full rounded-lg border border-[#BFB297] bg-[#F5F0E4] px-3.5 text-base text-[#2A231C] placeholder:text-[#7B6E5F] focus:border-[#3E5C45] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] w-full rounded-lg bg-[#6E4F3A] px-4 py-2.5 text-sm font-semibold text-[#FAF7EE] transition-colors hover:bg-[#573E2D] disabled:opacity-60"
          >
            {submitting ? "Enviando..." : "Enviar link de recuperação"}
          </button>
        </form>

        <div className="mt-5 border-t border-[#D8CEB8] pt-4 text-sm">
          <Link
            href="/login"
            className="font-semibold text-[#3E5C45] underline-offset-4 hover:underline"
          >
            Voltar para o login
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
