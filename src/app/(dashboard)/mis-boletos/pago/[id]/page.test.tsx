import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MiPagoDTO } from "@/lib/api/business-aficionados";
import { BusinessApiError } from "@/lib/api/business-torneos";
import PagoBoletoPage from "./page";

const miPago = vi.fn();

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "pago-1" }) }));
vi.mock("@/lib/api/business-aficionados", () => ({
  miAficionadoApi: { miPago: (id: string) => miPago(id) },
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

function pago(estado: MiPagoDTO["estado"], extra: Partial<MiPagoDTO> = {}): MiPagoDTO {
  return {
    id: "pago-1",
    estado,
    monto: 45000,
    moneda: "COP",
    ref_payco: estado === "PENDIENTE" ? null : "123456",
    respuesta: null,
    fecha_creacion: "2026-12-01T10:00:00Z",
    fecha_vencimiento: "2026-12-01T10:30:00Z",
    fecha_confirmacion: null,
    boleta: {
      id: "boleta-1",
      fecha_compra: "2026-12-01T10:00:00Z",
      precio: 45000,
      estado: estado === "APROBADO" ? "ACTIVA" : estado === "PENDIENTE" ? "PENDIENTE_PAGO" : "ANULADA",
      partido: {
        id: "p-1",
        fecha_hora: "2026-12-06T01:00:00Z",
        estado: "PROGRAMADO",
        equipo_local_nombre: "Tigres",
        equipo_visitante_nombre: "Leones",
      },
      escenario_nombre: "Estadio",
      localidad_id: "l-1",
      localidad_nombre: "Oriental",
    },
    ...extra,
  };
}

const flush = () => act(async () => {});

describe("PagoBoletoPage (HU-GE-04)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    miPago.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("muestra el boleto generado cuando ePayco aprobó el pago", async () => {
    miPago.mockResolvedValue(pago("APROBADO"));

    render(<PagoBoletoPage />);
    await flush();

    expect(screen.getByText("¡Pago aprobado! Tu boleto fue generado")).toBeTruthy();
    expect(screen.getByText("Oriental")).toBeTruthy();
    expect(screen.getByText("123456")).toBeTruthy();
    expect(screen.getByText("Activa")).toBeTruthy();
    expect(miPago).toHaveBeenCalledWith("pago-1");
  });

  it("consulta de nuevo mientras ePayco no confirma", async () => {
    miPago.mockResolvedValueOnce(pago("PENDIENTE")).mockResolvedValueOnce(pago("APROBADO"));

    render(<PagoBoletoPage />);
    await flush();
    expect(screen.getByText("Esperando la confirmación de ePayco…")).toBeTruthy();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    expect(miPago).toHaveBeenCalledTimes(2);
    expect(screen.getByText("¡Pago aprobado! Tu boleto fue generado")).toBeTruthy();
  });

  it("informa el motivo cuando ePayco rechaza el pago", async () => {
    miPago.mockResolvedValue(pago("RECHAZADO", { respuesta: "Fondos insuficientes" }));

    render(<PagoBoletoPage />);
    await flush();

    expect(screen.getByText("El pago no se completó")).toBeTruthy();
    expect(screen.getByText(/Fondos insuficientes/)).toBeTruthy();
    expect(screen.getByText("Anulada")).toBeTruthy();
  });

  it("muestra el error si el pago no es del aficionado", async () => {
    miPago.mockRejectedValue(new BusinessApiError(404, "El pago no fue encontrado"));

    render(<PagoBoletoPage />);
    await flush();

    expect(screen.getByRole("alert").textContent).toContain("El pago no fue encontrado");
  });
});
