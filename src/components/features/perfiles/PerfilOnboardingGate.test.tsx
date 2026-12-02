import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  misPerfiles: vi.fn(),
  pathname: "/dashboard",
  permitido: true,
  user: { id: "42" } as { id: string } | null,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
  usePathname: () => mocks.pathname,
}));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: mocks.user }) }));
vi.mock("@/lib/access", () => ({
  useAccess: () => ({ hasPermission: () => mocks.permitido }),
}));
vi.mock("@/lib/api/business-perfiles", async (original) => ({
  ...(await original<typeof import("@/lib/api/business-perfiles")>()),
  misPerfilesApi: { misPerfiles: mocks.misPerfiles },
}));

import { PerfilOnboardingGate } from "./PerfilOnboardingGate";

const sinPerfiles = { user_id: 42, aficionado: null, jugador: null };

describe("PerfilOnboardingGate (HU-GH-01, CA-15)", () => {
  beforeEach(() => {
    mocks.pathname = "/dashboard";
    mocks.permitido = true;
    mocks.user = { id: "42" };
    mocks.misPerfiles.mockResolvedValue(sinPerfiles);
  });
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("lleva a elegir perfil a una cuenta sin perfiles", async () => {
    render(<PerfilOnboardingGate />);

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/completar-perfil"));
  });

  it("no redirige si la cuenta ya es hincha o jugador", async () => {
    mocks.misPerfiles.mockResolvedValue({ ...sinPerfiles, jugador: { id: "j", activo: true } });
    render(<PerfilOnboardingGate />);

    await waitFor(() => expect(mocks.misPerfiles).toHaveBeenCalled());
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("no redirige si la consulta falla", async () => {
    mocks.misPerfiles.mockRejectedValue(new Error("503"));
    render(<PerfilOnboardingGate />);

    await waitFor(() => expect(mocks.misPerfiles).toHaveBeenCalled());
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("no consulta sin el permiso (por ejemplo, administradores)", () => {
    mocks.permitido = false;
    render(<PerfilOnboardingGate />);

    expect(mocks.misPerfiles).not.toHaveBeenCalled();
  });

  it("no consulta si ya está en la pantalla de elección", () => {
    mocks.pathname = "/completar-perfil";
    render(<PerfilOnboardingGate />);

    expect(mocks.misPerfiles).not.toHaveBeenCalled();
  });

  it("redirige aunque la sesión se refresque mientras consulta (mismo usuario, objeto nuevo)", async () => {
    let responder: (valor: typeof sinPerfiles) => void = () => {};
    mocks.misPerfiles.mockReturnValue(new Promise((resolve) => (responder = resolve)));
    const { rerender } = render(<PerfilOnboardingGate />);

    mocks.user = { id: "42" };
    rerender(<PerfilOnboardingGate />);
    responder(sinPerfiles);

    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/completar-perfil"));
    expect(mocks.misPerfiles).toHaveBeenCalledTimes(1);
  });

  it("no redirige si la persona cierra sesión antes de la respuesta", async () => {
    let responder: (valor: typeof sinPerfiles) => void = () => {};
    mocks.misPerfiles.mockReturnValue(new Promise((resolve) => (responder = resolve)));
    const { rerender } = render(<PerfilOnboardingGate />);

    mocks.user = null;
    rerender(<PerfilOnboardingGate />);
    responder(sinPerfiles);

    await Promise.resolve();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("comprueba una sola vez por usuario aunque cambie de ruta", async () => {
    const { rerender } = render(<PerfilOnboardingGate />);
    await waitFor(() => expect(mocks.misPerfiles).toHaveBeenCalledTimes(1));

    mocks.pathname = "/mis-chats";
    rerender(<PerfilOnboardingGate />);

    expect(mocks.misPerfiles).toHaveBeenCalledTimes(1);
  });
});
