import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PelotaDTO } from "@/lib/api/business-pelotas";
import { PelotasTable } from "./PelotasTable";

const pelota: PelotaDTO = {
  id: "pelota-1",
  marca: "LigaHub",
  modelo: "Pro",
  talla: 5,
  estado: "NUEVA",
  partido_id: "partido-1",
};

describe("PelotasTable", () => {
  afterEach(cleanup);

  it("muestra la asignación y bloquea eliminar hasta desasignar", () => {
    render(
      <PelotasTable
        pelotas={[pelota]}
        partidos={[]}
        canEdit
        canDelete
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("partido-1")).toBeTruthy();
    expect(
      (screen.getByRole("button", {
        name: "Desasigna la pelota desde la edición del partido antes de eliminarla",
      }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});
