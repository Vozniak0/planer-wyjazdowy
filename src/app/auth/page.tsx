"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/providers/AuthProvider";
import {
  signInWithEmail,
  signUpWithEmail,
  upgradeGuestToAccount,
} from "@/lib/auth/authService";
import {
  isDemoMode,
  migrateLocalGuestTripsToUser,
} from "@/lib/repository/tripRepository";

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth, isGuest } = useAuth();

  const initialUpgrade = searchParams.get("upgrade") === "1";
  const initialMode =
    searchParams.get("mode") === "register" || initialUpgrade
      ? "register"
      : "login";

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isUpgradeFlow = (initialUpgrade || isGuest) && mode === "register";

  useEffect(() => {
    const m = searchParams.get("mode");
    if (m === "register" || searchParams.get("upgrade") === "1") {
      setMode("register");
    } else if (m === "login") {
      setMode("login");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    if (mode === "login") {
      const res = await signInWithEmail(email, password);
      if (res.error) {
        setError(res.error);
        setLoading(false);
        return;
      }
      await refreshAuth();
      router.replace("/");
      return;
    }

    if (isUpgradeFlow) {
      const res = await upgradeGuestToAccount(email, password, displayName);
      if (res.error) {
        setError(res.error);
        setLoading(false);
        return;
      }
      if (res.previousGuestId && res.user) {
        migrateLocalGuestTripsToUser(res.previousGuestId, res.user.id);
      }
      await refreshAuth();
      router.replace("/");
      return;
    }

    const res = await signUpWithEmail(email, password, displayName);
    if (res.error) {
      setError(res.error);
      setLoading(false);
      return;
    }
    if (res.needsConfirmation) {
      setMessage("Sprawdź skrzynkę e-mail, aby potwierdzić konto.");
      setLoading(false);
      return;
    }
    await refreshAuth();
    router.replace("/");
  };

  return (
    <main className="min-h-dvh pb-10">
      <TopBar
        title={isUpgradeFlow ? "Zapisz konto" : "Konto"}
        backHref="/"
      />
      <div className="px-5 pt-4 space-y-5">
        {isDemoMode() && (
          <Card className="bg-[var(--surface-low)]">
            <div className="text-sm font-semibold text-[var(--text-on-surface)] mb-1">
              Tryb lokalny (symulacja kont)
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Możesz założyć kilka kont lokalnych i przetestować prywatność wyjazdów oraz dołączanie gościem. Po dodaniu kluczy Supabase w{" "}
              <code className="font-mono-num">.env.local</code> aplikacja automatycznie przełączy się na prawdziwy Supabase Auth + RLS.
            </p>
          </Card>
        )}

        {isUpgradeFlow && (
          <Card className="bg-[var(--surface-low)]">
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Założenie konta <strong className="text-[var(--text-on-surface)]">zachowa wszystkie wyjazdy</strong>, do których dołączyłeś jako gość w tej przeglądarce, i pozwoli tworzyć własne.
            </p>
          </Card>
        )}

        <Card>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-[var(--surface-low)] p-1 mb-5 border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-full py-2 text-xs font-semibold cursor-pointer ${
                mode === "login"
                  ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Logowanie
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-full py-2 text-xs font-semibold cursor-pointer ${
                mode === "register"
                  ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              Rejestracja
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Imię lub nick
                </label>
                <input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="np. Ania"
                  className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                E-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ania@przyklad.pl"
                className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Hasło
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 znaków"
                className="w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-low)] px-4 py-3 text-sm focus:outline-none focus:border-[var(--text-primary)]"
              />
            </div>

            {error && <p className="text-xs text-[var(--error)]">{error}</p>}
            {message && <p className="text-xs text-[var(--success)]">{message}</p>}

            <Button type="submit" size="lg" disabled={loading}>
              {loading
                ? "Chwileczkę..."
                : mode === "login"
                  ? "Zaloguj się"
                  : isUpgradeFlow
                    ? "Zapisz konto i wyjazdy"
                    : "Załóż konto"}
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center text-sm text-[var(--text-secondary)]">
          Wczytywanie...
        </div>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
