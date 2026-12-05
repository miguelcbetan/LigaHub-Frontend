import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MiApuestaDTO } from "@/lib/api/business-aficionados";
import { MisApuestasTable } from "./MisApuestasTable";

const apuesta = (id: string, extra: Partial<MiApuestaDTO> = {}): MiApuestaDTO => ({
  id,
  fecha_apuesta: "2026-11-20T10:00:00Z",
  monto: 20000,
  pronostico: "LOCAL",
  cuota: 1.8,
  ganancia_potencial: 36000,
  estado: "PENDIENTE",
  valor_liquidado: null,
  fecha_liquidacion: null,
  motivo_anulacion: null,
  cancelable: true,
  partido: {
    id: "p-1",
    fecha_hora: "2026-12-06T01:00:00Z",
    estado: "PROGRAMADO",
    equipo_local_nombre: "Tigres",
    equipo_visitante_nombre: "Leones",
  },
  metodo_pago_aficionado_id: "m-1",
  metodo_pago_referencia: "**** 4242",
  metodo_pago_nombre: "Visa",
  ...extra,
});

describe("MisApuestasTable (HU-GC-11)", () => {
  afterEach(cleanup);

  it("solo ofrece cancelar las apuestas cancelables", () => {
    const onCancelar = vi.fn();
    render(
      <MisApuestasTable
        apuestas={[apuesta("a-1"), apuesta("a-2", { cancelable: false })]}
        onCancelar={onCancelar}
      />,
    );

    const botones = screen.getAllByRole("button", { name: "Cancelar apuesta" });
    expect(botones).toHaveLength(1);
    fireEvent.click(botones[0]);
    expect(onCancelar).toHaveBeenCalledWith(expect.objectContaining({ id: "a-1" }));
  });

  it("muestra el valor pagado o devuelto y el motivo de anulación", () => {
    render(
      <MisApuestasTable
        apuestas={[
          apuesta("a-1", { estado: "GANADA", valor_liquidado: 36000, cancelable: false }),
          apuesta("a-2", {
            estado: "ANULADA",
            valor_liquidado: 20000,
            motivo_anulacion: "PARTIDO_CANCELADO",
            cancelable: false,
          }),
          apuesta("a-3"),
        ]}
      />,
    );

    expect(screen.getAllByText(/Pagado\s+\$\s*36\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Devuelto\s+\$\s*20\.000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("El partido fue cancelado").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Se liquida al finalizar el partido").length).toBeGreaterThan(0);
  });
});
