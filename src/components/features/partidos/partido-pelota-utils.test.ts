import { beforeEach, describe, expect, it, vi } from "vitest";
import { cambiarPelotaAsignada } from "./partido-pelota-utils";

const mocks = vi.hoisted(() => ({ update: vi.fn() }));

vi.mock("@/lib/api/business-pelotas", () => ({
  businessPelotasApi: { update: mocks.update },
}));

const pelota = (id: string, partidoId: string | null) => ({
  id,
  marca: "LigaHub",
  modelo: "Pro",
  talla: 5,
  estado: "USADA" as const,
  partido_id: partidoId,
});

describe("cambiarPelotaAsignada", () => {
  beforeEach(() => {
    mocks.update.mockReset();
  });

  it("libera la pelota actual antes de asignar la nueva", async () => {
    mocks.update
      .mockResolvedValueOnce(pelota("anterior", null))
      .mockResolvedValueOnce(pelota("nueva", "partido-1"));

    const result = await cambiarPelotaAsignada("partido-1", "anterior", "nueva");

    expect(mocks.update.mock.calls).toEqual([
      ["anterior", { partido_id: null }],
      ["nueva", { partido_id: "partido-1" }],
    ]);
    expect(result.desasignada).toEqual(pelota("anterior", null));
    expect(result.asignada).toEqual(pelota("nueva", "partido-1"));
  });

  it("restaura la pelota anterior si Business rechaza la nueva", async () => {
    mocks.update
      .mockResolvedValueOnce(pelota("anterior", null))
      .mockRejectedValueOnce(new Error("El partido ya tiene una pelota"))
      .mockResolvedValueOnce(pelota("anterior", "partido-1"));

    await expect(
      cambiarPelotaAsignada("partido-1", "anterior", "nueva"),
    ).rejects.toThrow("El partido ya tiene una pelota");
    expect(mocks.update.mock.calls).toEqual([
      ["anterior", { partido_id: null }],
      ["nueva", { partido_id: "partido-1" }],
      ["anterior", { partido_id: "partido-1" }],
    ]);
  });

  it("informa si falla también la restauración de la asignación anterior", async () => {
    mocks.update
      .mockResolvedValueOnce(pelota("anterior", null))
      .mockRejectedValueOnce(new Error("No disponible"))
      .mockRejectedValueOnce(new Error("Error de restauración"));

    await expect(
      cambiarPelotaAsignada("partido-1", "anterior", "nueva"),
    ).rejects.toThrow(/No disponible.*tampoco se pudo restaurar.*Error de restauración/i);
  });

  it("no envía solicitudes si la pelota no cambia", async () => {
    await expect(
      cambiarPelotaAsignada("partido-1", "actual", "actual"),
    ).resolves.toEqual({ desasignada: null, asignada: null });
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
