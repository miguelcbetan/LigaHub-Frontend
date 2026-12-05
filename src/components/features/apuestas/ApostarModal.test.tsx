import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MiMetodoPagoDTO, PartidoApostableDTO } from "@/lib/api/business-aficionados";
import { BusinessApiError } from "@/lib/api/business-torneos";
import { ApostarModal } from "./ApostarModal";

const partido: PartidoApostableDTO = {
  id: "p-1",
  fecha_hora: "2026-12-01T20:00:00Z",
  estado: "PROGRAMADO",
  equipo_local_nombre: "Tigres",
  equipo_visitante_nombre: "Leones",
  cuotas: { LOCAL: 1.8, EMPATE: 3.2, VISITANTE: 4.5 },
};
const metodo = (id: string, extra: Partial<MiMetodoPagoDTO> = {}): MiMetodoPagoDTO => ({
  id,
  referencia: `**** ${id}`,
  fecha_registro: "2026-11-01T10:00:00Z",
  predeterminado: false,
  estado: "ACTIVO",
  metodo_pago_id: "visa",
  metodo_pago_nombre: "Visa",
  metodo_pago_tipo: "TARJETA_CREDITO",
  metodo_pago_activo: true,
  tiene_apuestas: false,
  ...extra,
});
const metodos = [
  metodo("1111"),
  metodo("2222", { predeterminado: true }),
  metodo("3333", { estado: "INACTIVO" }),
  // HU-GC-10: activo para el aficionado, pero desactivado en el catálogo.
  metodo("4444", { metodo_pago_activo: false }),
];

function renderModal(onApostar = vi.fn().mockResolvedValue(undefined)) {
  const onClose = vi.fn();
  render(
    <ApostarModal open onClose={onClose} partidos={[partido]} metodos={metodos} onApostar={onApostar} />,
  );
  return { onApostar, onClose };
}

function llenar(pronostico: RegExp, monto: string) {
  fireEvent.change(screen.getByLabelText("Partido"), { target: { value: "p-1" } });
  fireEvent.click(screen.getByRole("button", { name: pronostico }));
  fireEvent.change(screen.getByLabelText("Monto"), { target: { value: monto } });
}

describe("ApostarModal (HU-GC-11)", () => {
  afterEach(cleanup);

  it("ofrece solo métodos activos y disponibles, y preselecciona el predeterminado", () => {
    renderModal();

    const select = screen.getByLabelText("Método de pago") as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.value)).toEqual(["", "1111", "2222"]);
    expect(select.value).toBe("2222");
  });

  it("muestra la cuota del partido y envía la cuota vista, sin estado ni aficionado", async () => {
    const { onApostar, onClose } = renderModal();

    llenar(/Empate/, "10000");

    expect(screen.getByRole("button", { name: /Empate.*3\.20/ })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/32\.000/);

    fireEvent.click(screen.getByRole("button", { name: "Apostar" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onApostar).toHaveBeenCalledWith({
      partido_id: "p-1",
      pronostico: "EMPATE",
      monto: 10000,
      metodo_pago_aficionado_id: "2222",
      cuota_vista: 3.2,
    });
  });

  it("avisa que solo se puede cancelar antes de iniciar el partido", () => {
    renderModal();

    expect(screen.getByText(/solo mientras el partido no haya iniciado/)).toBeTruthy();
  });

  it.each(["9999", "1000001", "10000.555"])("rechaza el monto %s", (monto) => {
    const { onApostar } = renderModal();

    llenar(/Gana local/, monto);
    fireEvent.click(screen.getByRole("button", { name: "Apostar" }));

    expect(screen.getByText(/El monto debe estar entre/)).toBeTruthy();
    expect(onApostar).not.toHaveBeenCalled();
  });

  it("pide el pronóstico antes de enviar", () => {
    const { onApostar } = renderModal();

    fireEvent.change(screen.getByLabelText("Partido"), { target: { value: "p-1" } });
    fireEvent.change(screen.getByLabelText("Monto"), { target: { value: "20000" } });
    fireEvent.click(screen.getByRole("button", { name: "Apostar" }));

    expect(screen.getByText("Elige tu pronóstico.")).toBeTruthy();
    expect(onApostar).not.toHaveBeenCalled();
  });

  it("muestra el rechazo del servidor (p. ej. cuota cambiada) y queda abierto", async () => {
    const { onClose } = renderModal(
      vi.fn().mockRejectedValue(
        new BusinessApiError(409, "La cuota cambió a 2.10. Revísala antes de apostar"),
      ),
    );

    llenar(/Gana local/, "20000");
    fireEvent.click(screen.getByRole("button", { name: "Apostar" }));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("La cuota cambió"));
    expect(onClose).not.toHaveBeenCalled();
  });
});
