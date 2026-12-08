import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PelotaDTO } from "@/lib/api/business-pelotas";
import { PelotaFormModal } from "./PelotaFormModal";

const pelota: PelotaDTO = {
  id: "pelota-1",
  marca: "LigaHub",
  modelo: "Pro",
  talla: 5,
  estado: "USADA",
  partido_id: "partido-1",
};

function renderForm(props: Partial<Parameters<typeof PelotaFormModal>[0]> = {}) {
  const onSubmit = vi.fn();
  render(
    <PelotaFormModal
      open
      onClose={vi.fn()}
      onSubmit={onSubmit}
      {...props}
    />,
  );
  return onSubmit;
}

describe("PelotaFormModal", () => {
  afterEach(cleanup);

  it("registra los datos de una pelota sin asignarla desde este formulario", async () => {
    const onSubmit = renderForm();
    fireEvent.change(screen.getByLabelText("Marca"), { target: { value: "  Adidas " } });
    fireEvent.change(screen.getByLabelText("Modelo"), { target: { value: "  Tango " } });
    fireEvent.change(screen.getByLabelText("Talla"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar pelota" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        operation: "create",
        input: { marca: "Adidas", modelo: "Tango", talla: 5 },
      }),
    );
  });

  it("envía solo los campos que cambiaron al editar", async () => {
    const onSubmit = renderForm({ pelota });

    fireEvent.change(screen.getByLabelText("Estado"), { target: { value: "DESGASTADA" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        operation: "update",
        input: { estado: "DESGASTADA" },
      }),
    );
  });

  it("valida marca, modelo, talla y rango de caracteres antes de enviar", () => {
    const onSubmit = renderForm();
    fireEvent.change(screen.getByLabelText("Marca"), { target: { value: " " } });
    fireEvent.change(screen.getByLabelText("Modelo"), { target: { value: "m".repeat(81) } });
    fireEvent.change(screen.getByLabelText("Talla"), { target: { value: "5.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar pelota" }));

    expect(screen.getByText("Ingresa la marca de la pelota.")).toBeTruthy();
    expect(screen.getByText("El modelo admite hasta 80 caracteres.")).toBeTruthy();
    expect(screen.getByText("La talla debe ser un número entero entre 3 y 5.")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("no presenta control de asignación en el formulario de gestión de pelotas", () => {
    renderForm({ pelota });
    expect(screen.queryByLabelText("Partido asignado")).toBeNull();
    expect(screen.getByText(/Su asignación se gestiona desde el partido/)).toBeTruthy();
  });
});