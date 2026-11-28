import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Role } from "@/data/mockData";
import type { AuthUser } from "@/services/authService";

const KEY = "careerbridge.session";

let currentUser: AuthUser | null = (() => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
})();

const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AuthUser | null {
  return currentUser;
}

function getServerSnapshot(): AuthUser | null {
  return null;
}

export function useAuth() {
  const user = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Initial sync
    try {
      const raw = window.localStorage.getItem(KEY);
      currentUser = raw ? (JSON.parse(raw) as AuthUser) : null;
      emitChange();
    } catch {
      /* ignore */
    }
    setReady(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        currentUser = e.newValue ? (JSON.parse(e.newValue) as AuthUser) : null;
        emitChange();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const signIn = useCallback((next: AuthUser) => {
    currentUser = next;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    emitChange();
  }, []);

  const signOut = useCallback(() => {
    currentUser = null;
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    emitChange();
  }, []);

  return { user, ready, signIn, signOut };
}

export const roleHome: Record<Role, string> = {
  student: "/student",
  mentor: "/mentor",
  admin: "/admin",
};
