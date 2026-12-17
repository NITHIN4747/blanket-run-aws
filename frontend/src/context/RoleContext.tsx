"use client";

import React, { createContext, useContext, useState } from "react";
import type { Role } from "@/lib/types";

interface RoleContextValue {
  role: Role;
  setRole: (role: Role) => void;
  volunteerId: string;
  setVolunteerId: (id: string) => void;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>("Volunteer");
  const [volunteerId, setVolunteerId] = useState<string>("vol-1");

  return (
    <RoleContext.Provider value={{ role, setRole, volunteerId, setVolunteerId }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used inside RoleProvider");
  return ctx;
}
