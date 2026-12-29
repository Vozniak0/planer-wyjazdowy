import { getSupabaseClient } from "@/lib/supabase/client";
import { generateId } from "@/lib/format";

export interface AppUser {
  id: string;
  email: string | null;
  displayName: string;
  isAnonymous: boolean;
}

interface LocalAccountRecord {
  id: string;
  email: string;
  password: string;
  displayName: string;
  createdAt: string;
}

const LOCAL_USERS_KEY = "planer-wyjazdowy:users:v1";
const LOCAL_SESSION_KEY = "planer-wyjazdowy:session:v1";
const LOCAL_GUEST_KEY = "planer-wyjazdowy:guest-id:v1";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readLocalUsers(): LocalAccountRecord[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    return raw ? (JSON.parse(raw) as LocalAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: LocalAccountRecord[]) {
  if (!isBrowser()) return;
  window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function readLocalSessionUserId(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(LOCAL_SESSION_KEY);
}

function writeLocalSessionUserId(id: string | null) {
  if (!isBrowser()) return;
  if (id) window.localStorage.setItem(LOCAL_SESSION_KEY, id);
  else window.localStorage.removeItem(LOCAL_SESSION_KEY);
}

export function getLocalGuestId(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(LOCAL_GUEST_KEY);
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const supabase = getSupabaseClient();
  if (supabase) {
    // Prefer getSession() first: reads locally cached session immediately (no flash / extra RTT).
    // Database security is always enforced server-side by Postgres RLS verifying the JWT.
    const { data: sessionData } = await supabase.auth.getSession();
    const u = sessionData?.session?.user;
    if (!u) return null;
    const isAnon = Boolean((u as { is_anonymous?: boolean }).is_anonymous);
    const metaName =
      typeof u.user_metadata?.display_name === "string"
        ? u.user_metadata.display_name
        : null;
    return {
      id: u.id,
      email: u.email ?? null,
      displayName: metaName || (u.email ? u.email.split("@")[0] : "Gość"),
      isAnonymous: isAnon,
    };
  }

  const sessionId = readLocalSessionUserId();
  if (sessionId) {
    const user = readLocalUsers().find((u) => u.id === sessionId);
    if (user) {
      return {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        isAnonymous: false,
      };
    }
  }

  const guestId = getLocalGuestId();
  if (guestId) {
    return {
      id: guestId,
      email: null,
      displayName: "Gość",
      isAnonymous: true,
    };
  }

  return null;
}

export async function ensureGuestSession(): Promise<AppUser> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const existing = await getCurrentUser();
    if (existing) return existing;
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) {
      throw new Error(
        error?.message ||
          "Nie udało się uruchomić sesji gościa. Sprawdź ustawienie Anonymous Sign-Ins w Supabase."
      );
    }
    return {
      id: data.user.id,
      email: null,
      displayName: "Gość",
      isAnonymous: true,
    };
  }

  const existing = await getCurrentUser();
  if (existing) return existing;

  const guestId = `guest-${generateId()}`;
  if (isBrowser()) {
    window.localStorage.setItem(LOCAL_GUEST_KEY, guestId);
  }
  return {
    id: guestId,
    email: null,
    displayName: "Gość",
    isAnonymous: true,
  };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: AppUser | null; error: string | null }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    return { user: null, error: "Podaj adres e-mail i hasło." };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error || !data.user) {
      return {
        user: null,
        error: "Nieprawidłowy e-mail lub hasło.",
      };
    }
    const metaName =
      typeof data.user.user_metadata?.display_name === "string"
        ? data.user.user_metadata.display_name
        : normalizedEmail.split("@")[0];
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? normalizedEmail,
        displayName: metaName,
        isAnonymous: false,
      },
      error: null,
    };
  }

  const users = readLocalUsers();
  const found = users.find((u) => u.email === normalizedEmail);
  if (!found || found.password !== password) {
    return { user: null, error: "Nieprawidłowy e-mail lub hasło." };
  }
  writeLocalSessionUserId(found.id);
  return {
    user: {
      id: found.id,
      email: found.email,
      displayName: found.displayName,
      isAnonymous: false,
    },
    error: null,
  };
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<{ user: AppUser | null; error: string | null; needsConfirmation?: boolean }> {
  const normalizedEmail = email.trim().toLowerCase();
  const name = displayName.trim() || normalizedEmail.split("@")[0];

  if (!normalizedEmail.includes("@")) {
    return { user: null, error: "Podaj poprawny adres e-mail." };
  }
  if (password.length < 6) {
    return { user: null, error: "Hasło musi mieć minimum 6 znaków." };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: { data: { display_name: name } },
    });
    if (error) {
      return { user: null, error: error.message };
    }
    if (!data.session || !data.user) {
      return { user: null, error: null, needsConfirmation: true };
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? normalizedEmail,
        displayName: name,
        isAnonymous: false,
      },
      error: null,
    };
  }

  const users = readLocalUsers();
  if (users.some((u) => u.email === normalizedEmail)) {
    return { user: null, error: "Konto z tym adresem e-mail już istnieje." };
  }
  const created: LocalAccountRecord = {
    id: `user-${generateId()}`,
    email: normalizedEmail,
    password,
    displayName: name,
    createdAt: new Date().toISOString(),
  };
  users.push(created);
  writeLocalUsers(users);
  writeLocalSessionUserId(created.id);
  return {
    user: {
      id: created.id,
      email: created.email,
      displayName: created.displayName,
      isAnonymous: false,
    },
    error: null,
  };
}

/**
 * Upgrades the current anonymous/guest session to a full email+password account
 * while preserving the user's ID (and therefore all joined trips).
 */
export async function upgradeGuestToAccount(
  email: string,
  password: string,
  displayName: string
): Promise<{ user: AppUser | null; error: string | null; previousGuestId?: string | null }> {
  const normalizedEmail = email.trim().toLowerCase();
  const name = displayName.trim() || normalizedEmail.split("@")[0];

  if (!normalizedEmail.includes("@")) {
    return { user: null, error: "Podaj poprawny adres e-mail." };
  }
  if (password.length < 6) {
    return { user: null, error: "Hasło musi mieć minimum 6 znaków." };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.auth.updateUser({
      email: normalizedEmail,
      password,
      data: { display_name: name },
    });
    if (error || !data.user) {
      return { user: null, error: error?.message || "Nie udało się zapisać konta." };
    }
    return {
      user: {
        id: data.user.id,
        email: data.user.email ?? normalizedEmail,
        displayName: name,
        isAnonymous: false,
      },
      error: null,
    };
  }

  const previousGuestId = getLocalGuestId();
  const res = await signUpWithEmail(normalizedEmail, password, name);
  if (res.error || !res.user) return res;
  if (isBrowser()) {
    window.localStorage.removeItem(LOCAL_GUEST_KEY);
  }
  return { ...res, previousGuestId };
}

export async function signOut(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.auth.signOut();
    return;
  }
  writeLocalSessionUserId(null);
}
