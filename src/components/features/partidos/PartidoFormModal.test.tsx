import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PartidoDTO } from "@/lib/api/business-partidos";
import type { PelotaDTO } from "@/lib/api/business-pelotas";
import { PartidoFormModal } from "./PartidoFormModal";
import type { PartidoCatalogos } from "./partido-utils";

const catalogos: PartidoCatalogos = {
  torneos: [
    { id: "t-1", nombre: "Copa Caldas", descripcion: "", estado: "EN_CURSO", max_equipos: 8, activo: true, deporte_id: "d-1" },
    { id: "t-2", nombre: "Copa Cerrada", descripcion: "", estado: "FINALIZADO", max_equipos: 8, activo: true, deporte_id: "d-1" },
  ],
  fases: [
    { id: "f-1", tipo: "GRUPOS", numero_orden: 1, fecha_inicio: "2026-12-01", fecha_fin: "2026-12-20", estado: "EN_CURSO", torneo_id: "t-1", fase_grupos_id: "g-1", nombre: "Grupo A" },
    { id: "f-2", tipo: "FINAL", numero_orden: 2, fecha_inicio: "2026-12-21", fecha_fin: "2026-12-30", estado: "FINALIZADA", torneo_id: "t-1" },
  ],
  equipos: [
    { id: "e-1", nombre: "Once Caldas", activo: true, fase_grupos_id: "g-1" },
    { id: "e-2", nombre: "Manizales FC", activo: true, fase_grupos_id: "g-1" },
    { id: "e-3", nombre: "Inactivo FC", activo: false, fase_grupos_id: "g-1" },
    { id: "e-4", nombre: "Sin inscripción", activo: true, fase_grupos_id: "g-1" },
    { id: "e-5", nombre: "Otro grupo", activo: true, fase_grupos_id: "g-2" },
  ],
  inscripciones: [
    { id: "i-1", fecha_inscripcion: "2026-11-01", estado: "ACEPTADA", equipo_id: "e-1", torneo_id: "t-1" },
    { id: "i-2", fecha_inscripcion: "2026-11-01", estado: "ACEPTADA", equipo_id: "e-2", torneo_id: "t-1" },
    { id: "i-3", fecha_inscripcion: "2026-11-01", estado: "ACEPTADA", equipo_id: "e-3", torneo_id: "t-1" },
    { id: "i-4", fecha_inscripcion: "2026-11-01", estado: "PENDIENTE", equipo_id: "e-4", torneo_id: "t-1" },
    { id: "i-5", fecha_inscripcion: "2026-11-01", estado: "ACEPTADA", equipo_id: "e-5", torneo_id: "t-1" },
  ],
  escenarios: [
    { id: "s-1", nombre: "Estadio Palogrande", direccion: "Cra 23", capacidad: 36000 },
    { id: "s-2", nombre: "Cancha ajena", direccion: "Calle 1", capacidad: 100 },
  ],
  escenariosTorneo: [
    { id: "et-1", fecha_asignacion: "2026-11-01", estado: "ACTIVO", escenario_id: "s-1", torneo_id: "t-1" },
  ],
};

function renderModal(props: Partial<Parameters<typeof PartidoFormModal>[0]> = {}) {
  const onSubmit = vi.fn();
  render(
    <PartidoFormModal
      open
      onClose={vi.fn()}
      onSubmit={onSubmit}
      catalogos={catalogos}
      pelotas={[]}
      canAssignPelota
      {...props}
    />,
  );
  return onSubmit;
}

const select = (name: string) => screen.getByRole("combobox", { name });
const optionLabels = (name: string) =>
  Array.from((select(name) as HTMLSelectElement).options).map((option) => option.text);

describe("PartidoFormModal", () => {
  afterEach(cleanup);

  it("solo ofrece torneos abiertos, fases sin finalizar, equipos habilitados y escenarios del torneo", () => {
    renderModal();

    expect(optionLabels("Torneo")).not.toContain("Copa Cerrada");
    fireEvent.change(select("Torneo"), { target: { value: "t-1" } });
    expect(optionLabels("Fase")).toEqual(["Selecciona una fase", "Etapa 1 · Grupo A"]);

    fireEvent.change(select("Fase"), { target: { value: "f-1" } });
    expect(optionLabels("Equipo local")).toEqual([
      "Selecciona el equipo local",
      "Once Caldas",
      "Manizales FC",
    ]);
    expect(optionLabels("Escenario (opcional)")).toEqual(["Por definir", "Estadio Palogrande"]);
  });

  it("registra un partido sin escenario", async () => {
    const onSubmit = renderModal();

    fireEvent.change(select("Torneo"), { target: { value: "t-1" } });
    fireEvent.change(select("Fase"), { target: { value: "f-1" } });
    fireEvent.change(select("Equipo local"), { target: { value: "e-1" } });
    fireEvent.change(select("Equipo visitante"), { target: { value: "e-2" } });
    fireEvent.change(screen.getByLabelText("Fecha y hora"), {
      target: { value: "2026-12-05T20:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar partido" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith({
      partido: {
        fecha_hora: new Date("2026-12-05T20:00").toISOString(),
        equipo_local_id: "e-1",
        equipo_visitante_id: "e-2",
        fase_id: "f-1",
        estado: "PROGRAMADO",
        venta_habilitada: false,
      },
      pelotaId: null,
    });
  });

  it("permite elegir solo pelotas sin asignar al registrar un partido", () => {
    const ocupada: PelotaDTO = {
      id: "pelota-ocupada",
      marca: "Adidas",
      modelo: "League",
      talla: 5,
      estado: "USADA",
      partido_id: "p-otro",
    };
    const disponible: PelotaDTO = {
      ...ocupada,
      id: "pelota-libre",
      modelo: "Pro",
      partido_id: null,
    };
    renderModal({ pelotas: [ocupada, disponible] });

    expect(optionLabels("Pelota del partido (opcional)")).toEqual([
      "Sin pelota asignada",
      "Adidas Pro · talla 5 · usada",
    ]);
  });

  it("mantiene la pelota actual seleccionada y permite reemplazarla al editar", async () => {
    const actual: PelotaDTO = {
      id: "pelota-actual",
      marca: "Nike",
      modelo: "Flight",
      talla: 5,
      estado: "USADA",
      partido_id: "p-1",
    };
    const libre: PelotaDTO = {
      ...actual,
      id: "pelota-libre",
      marca: "Adidas",
      partido_id: null,
    };
    const onSubmit = renderModal({
      partido: { ...partidoBase, pelota: actual },
      pelotas: [actual, libre],
    });

    const pelotaSelect = select("Pelota del partido (opcional)") as HTMLSelectElement;
    expect(pelotaSelect.value).toBe("pelota-actual");
    fireEvent.change(pelotaSelect, { target: { value: "pelota-libre" } });
    fireEvent.change(select("Estado"), { target: { value: "CANCELADO" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ pelotaId: "pelota-libre" }),
    );
  });

  // HU-GE-04: la venta de boletos exige escenario.
  it("no habilita la venta de boletos sin escenario", async () => {
    const onSubmit = renderModal({
      partido: {
        ...partidoBase,
        estado: "PROGRAMADO",
        escenario_id: null,
        escenario_nombre: null,
      },
    });

    fireEvent.click(screen.getByRole("checkbox", { name: /Venta de boletos habilitada/ }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText("Para habilitar la venta de boletos asigna un escenario al partido."),
    ).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("envía la venta habilitada de un partido con escenario", async () => {
    const onSubmit = renderModal({
      partido: { ...partidoBase, estado: "PROGRAMADO" },
    });

    fireEvent.click(screen.getByRole("checkbox", { name: /Venta de boletos habilitada/ }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        partido: expect.objectContaining({ venta_habilitada: true, escenario_id: "s-1" }),
        pelotaId: null,
      }),
    );
  });

  it("al registrar permite cualquier estado y no pide marcador", () => {
    renderModal();

    expect(optionLabels("Estado")).toHaveLength(4);
    expect(screen.queryByLabelText("Goles local")).toBeNull();
    expect(screen.queryByLabelText("Marcador")).toBeNull();
  });

  it("exige fecha antes de enviar", async () => {
    const onSubmit = renderModal();

    fireEvent.change(select("Torneo"), { target: { value: "t-1" } });
    fireEvent.change(select("Fase"), { target: { value: "f-1" } });
    fireEvent.change(select("Equipo local"), { target: { value: "e-1" } });
    fireEvent.change(select("Equipo visitante"), { target: { value: "e-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar partido" }));

    expect(await screen.findByText("Indica la fecha y hora del partido.")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  const partidoBase: PartidoDTO = {
    id: "p-1",
    fecha_hora: "2026-12-06T01:00:00.000Z",
    estado: "EN_JUEGO",
    venta_habilitada: false,
    apuestas_habilitadas: false,
    cuotas: null,
    equipo_local_id: "e-1",
    equipo_visitante_id: "e-2",
    equipo_local_nombre: "Once Caldas",
    equipo_visitante_nombre: "Manizales FC",
    goles_local: 2,
    goles_visitante: 1,
    escenario_id: "s-1",
    escenario_nombre: "Estadio Palogrande",
    fase_id: "f-1",
    fase_tipo: "GRUPOS",
    torneo_id: "t-1",
  };

  it("en un partido en juego solo deja cambiar el estado y muestra el marcador calculado", async () => {
    const onSubmit = renderModal({ partido: partidoBase });

    expect((select("Torneo") as HTMLSelectElement).disabled).toBe(true);
    expect((screen.getByLabelText("Fecha y hora") as HTMLInputElement).disabled).toBe(true);
    expect(optionLabels("Estado")).not.toContain("Programado");
    expect((screen.getByLabelText("Marcador") as HTMLInputElement).value).toBe("2 - 1");
    expect((screen.getByLabelText("Marcador") as HTMLInputElement).readOnly).toBe(true);

    fireEvent.change(select("Estado"), { target: { value: "FINALIZADO" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    const input = onSubmit.mock.calls[0][0];
    expect(input).toEqual(
      expect.objectContaining({
        partido: expect.objectContaining({ estado: "FINALIZADO", escenario_id: "s-1" }),
        pelotaId: null,
      }),
    );
    expect(input.partido).not.toHaveProperty("goles_local");
  });

  it("un partido programado no ofrece pasar directo a finalizado", () => {
    renderModal({ partido: { ...partidoBase, estado: "PROGRAMADO" } });

    expect(optionLabels("Estado")).not.toContain("Finalizado");
    expect(optionLabels("Estado")).toContain("En juego");
  });
});
