import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EscenarioDTO } from "@/lib/api/business-escenarios";
import type { EscenarioTorneoDTO } from "@/lib/api/business-escenarios-torneo";
import type { TorneoDTO } from "@/lib/api/business-torneos";
import { EscenarioTorneoFormModal } from "./EscenarioTorneoFormModal";

const { findByTorneo } = vi.hoisted(() => ({ findByTorneo: vi.fn() }));

vi.mock("@/lib/api/business-escenarios-torneo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/business-escenarios-torneo")>();
  return { ...actual, businessEscenariosTorneoApi: { ...actual.businessEscenariosTorneoApi, findByTorneo } };
});

const torneo: TorneoDTO = {
  id: "torneo-1",
  nombre: "Torneo Apertura",
  descripcion: "Torneo de prueba",
  estado: "PENDIENTE",
  max_equipos: 8,
  activo: true,
  deporte_id: "deporte-1",
};

const escenarios: EscenarioDTO[] = [
  { id: "escenario-1", nombre: "Estadio Norte", direccion: "Calle 1", capacidad: 1000 },
  { id: "escenario-2", nombre: "Coliseo Sur", direccion: "Carrera 2", capacidad: 500 },
];

const asignacionExistente: EscenarioTorneoDTO = {
  id: "asignacion-1",
  fecha_asignacion: "2026-11-09",
  estado: "ACTIVO",
  escenario_id: "escenario-1",
  torneo_id: torneo.id,
};

function renderForm(onSubmit = vi.fn()) {
  return render(
    <EscenarioTorneoFormModal
      open
      onClose={vi.fn()}
      onSubmit={onSubmit}
      escenarios={escenarios}
      torneos={[
        torneo,
        { ...torneo, id: "torneo-inactivo", nombre: "Torneo inactivo", activo: false },
        { ...torneo, id: "torneo-finalizado", nombre: "Torneo finalizado", estado: "FINALIZADO" },
      ]}
      escenarioTorneo={undefined}
    />,
  );
}

describe("EscenarioTorneoFormModal", () => {
  beforeEach(() => {
    findByTorneo.mockReset();
    findByTorneo.mockResolvedValue([asignacionExistente]);
  });

  it("selecciona catálogos existentes y envía la asignación sin pedir UUID manual", async () => {
    const onSubmit = vi.fn();
    renderForm(onSubmit);

    const torneoSelect = screen.getByRole("combobox", { name: "Torneo" });
    expect(screen.queryByRole("option", { name: "Torneo inactivo" })).toBeNull();
    expect(screen.queryByRole("option", { name: "Torneo finalizado" })).toBeNull();
    fireEvent.change(torneoSelect, { target: { value: torneo.id } });

    const escenarioSelect = screen.getByRole("combobox", { name: "Escenario" });
    await screen.findByRole("option", { name: "Coliseo Sur · Carrera 2" });
    expect(screen.queryByRole("option", { name: "Estadio Norte · Calle 1" })).toBeNull();

    fireEvent.change(screen.getByLabelText("Fecha de asignación"), {
      target: { value: "2026-11-09" },
    });
    fireEvent.change(escenarioSelect, { target: { value: "escenario-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Asignar escenario" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        fecha_asignacion: "2026-11-09",
        estado: "ACTIVO",
        escenario_id: "escenario-2",
        torneo_id: torneo.id,
      }),
    );
    expect(findByTorneo).toHaveBeenCalledWith(torneo.id);
  });

  it("muestra el error de disponibilidad y no ofrece escenarios sin poder verificarlos", async () => {
    findByTorneo.mockRejectedValue(new Error("No se pudo consultar el torneo."));
    renderForm();
    fireEvent.change(screen.getByRole("combobox", { name: "Torneo" }), {
      target: { value: torneo.id },
    });

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("No se pudo consultar el torneo.");
    expect(
      (screen.getByRole("combobox", { name: "Escenario" }) as HTMLSelectElement).disabled,
    ).toBe(true);
  });
});
