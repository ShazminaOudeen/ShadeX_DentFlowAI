"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { loadClinicSession, saveClinicSession } from "@/lib/clinicState";
import type { UserRole } from "@/lib/types";

const ROLE_STORAGE_KEY = "dentflow_active_role";

interface RoleContextValue {
  activeRole: UserRole;
  isDentist: boolean;
  isReceptionist: boolean;
  setActiveRole: (role: UserRole) => void;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [activeRole, setActiveRoleState] = useState<UserRole>("dentist");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(ROLE_STORAGE_KEY);
      if (stored === "dentist" || stored === "receptionist") {
        setActiveRoleState(stored);
        return;
      }
      const savedSession = loadClinicSession();
      setActiveRoleState(savedSession.role);
    } catch {
      // Ignore storage access errors in restricted/incognito contexts
    }
  }, []);

  const setActiveRole = useCallback((role: UserRole) => {
    setActiveRoleState(role);
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
      const savedSession = loadClinicSession();
      saveClinicSession({ ...savedSession, role });
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const value = useMemo<RoleContextValue>(
    () => ({
      activeRole,
      isDentist: activeRole === "dentist",
      isReceptionist: activeRole === "receptionist",
      setActiveRole,
    }),
    [activeRole, setActiveRole]
  );

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error("useRole must be used within a <RoleProvider>.");
  }
  return ctx;
}
