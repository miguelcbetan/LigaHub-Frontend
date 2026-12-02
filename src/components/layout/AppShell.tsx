"use client";

import { useState, type ReactNode } from "react";
import { RouteGuard } from "@/components/features/auth/RouteGuard";
import { PerfilOnboardingGate } from "@/components/features/perfiles/PerfilOnboardingGate";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-dvh">
      <PerfilOnboardingGate />
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onOpenMenu={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <RouteGuard>{children}</RouteGuard>
        </main>
      </div>
    </div>
  );
}
