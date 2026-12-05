import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PartidoDTO } from "@/lib/api/business-partidos";
import { ApuestasPartidoModal } from "./ApuestasPartidoModal";

const api = vi.hoisted(() => ({
  estadoPartido: vi.fn(),
  configurarPartido: vi.fn(),
  liquidarPartido: vi.fn(),
}));
vi.mock("@/lib/api/business-apuestas", () => ({ businessApuestasApi: api }));

const partido = (extra: Partial<PartidoDTO> = {}): PartidoDTO => ({
  id: "p-1",
  fecha_hora: new Date(Date.now() + 86_400_000).toISOString(),
  estado: "PROGRAMADO",
  venta_habilitada: false,
  apuestas_habilitadas: false,
  cuotas: null,
  equipo_local_id: "l",
  equipo_visitante_id: "v",
  equipo_local_nombre: "Tigres",
  equipo_visitante_nombre: "Leones",
  goles_local: 0,
  goles_visitante: 0,
  escenario_id: null,
  escenario_nombre: null,
  fase_id: null,
  fase_tipo: null,
  torneo_id: null,
  ...extra,
});

function renderModal(p: PartidoDTO = partido()) {
  const onChange = vi.fn();
  const onClose = vi.fn();
  render(
    <ApuestasPartidoModal
      open
      onClose={onClose}
      partido={p}
      canConfigurar
      canLiquidar
      onChange={onChange}
      onNotify={vi.fn()}
    />,
  );
  return { onChange, onClose };
}

describe("ApuestasPartidoModal (HU-GC-11)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });
  afterEach(cleanup);

  it("propone las cuotas fijas y habilita con las cuotas del administrador", async () => {
    api.estadoPartido.mockResolvedValue({
      partido_id: "p-1",
      apuestas_habilitadas: false,
      cuotas: null,
      total_apuestas: 0,
    });
    const estado = { partido_id: "p-1", apuestas_habilitadas: true, cuotas: {}, total_apuestas: 0 };
    api.configurarPartido.mockResolvedValue(estado);
    const { onChange, onClose } = renderModal();

    const local = (await screen.findByLabelText("Gana local")) as HTMLInputElement;
    expect(local.value).toBe("2.00");
    fireEvent.change(local, { target: { value: "1.75" } });
    fireEvent.click(screen.getByRole("button", { name: "Habilitar apuestas" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(api.configurarPartido).toHaveBeenCalledWith("p-1", {
      habilitadas: true,
      cuotas: { local: 1.75, empate: 3, visitante: 2.5 },
    });
    expect(onChange).toHaveBeenCalledWith(estado);
  });

  it("valida el rango de las cuotas", async () => {
    api.estadoPartido.mockResolvedValue({
      partido_id: "p-1",
      apuestas_habilitadas: false,
      cuotas: null,
      total_apuestas: 0,
    });
    renderModal();

    fireEvent.change(await screen.findByLabelText("Empate"), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Habilitar apuestas" }));

    expect(await screen.findByText(/Cada cuota debe estar entre 1.01 y 50/)).toBeTruthy();
    expect(api.configurarPartido).not.toHaveBeenCalled();
  });

  it("con apuestas registradas bloquea las cuotas y permite cerrar", async () => {
    api.estadoPartido.mockResolvedValue({
      partido_id: "p-1",
      apuestas_habilitadas: true,
      cuotas: { LOCAL: 1.8, EMPATE: 3.2, VISITANTE: 4.5 },
      total_apuestas: 3,
    });
    api.configurarPartido.mockResolvedValue({ apuestas_habilitadas: false });
    renderModal(partido({ apuestas_habilitadas: true }));

    expect(((await screen.findByLabelText("Gana visitante")) as HTMLInputElement).value).toBe("4.50");
    expect(screen.getByText(/las cuotas no se pueden cambiar/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cerrar apuestas" }));

    await waitFor(() =>
      expect(api.configurarPartido).toHaveBeenCalledWith("p-1", { habilitadas: false }),
    );
  });

  it("en un partido finalizado ofrece reintentar la liquidación", async () => {
    api.estadoPartido.mockResolvedValue({
      partido_id: "p-1",
      apuestas_habilitadas: false,
      cuotas: { LOCAL: 1.8, EMPATE: 3.2, VISITANTE: 4.5 },
      total_apuestas: 2,
    });
    api.liquidarPartido.mockResolvedValue({
      partido_id: "p-1",
      resultado: "LOCAL",
      liquidadas: 2,
      ganadas: 1,
      perdidas: 1,
      anuladas: 0,
    });
    renderModal(partido({ estado: "FINALIZADO" }));

    fireEvent.click(await screen.findByRole("button", { name: "Reintentar liquidación" }));

    expect(await screen.findByText(/Liquidadas: 2/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Habilitar apuestas" })).toBeNull();
  });
});
