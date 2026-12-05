import { describe, expect, it } from "vitest";
import { nombrePartido } from "@/components/features/boletos/boleto-utils";
import {
  CUOTAS_POR_DEFECTO,
  esCuotaValida,
  esMontoValido,
  etiquetaLiquidacion,
  gananciaPotencial,
} from "./apuesta-utils";

describe("apuesta-utils", () => {
  it("acepta montos entre 10.000 y 1.000.000 con hasta 2 decimales (HU-GC-11)", () => {
    expect(esMontoValido("10000")).toBe(true);
    expect(esMontoValido("1000000")).toBe(true);
    expect(esMontoValido("25000.50")).toBe(true);
    expect(esMontoValido("9999.99")).toBe(false);
    expect(esMontoValido("1000000.01")).toBe(false);
    expect(esMontoValido("10000.555")).toBe(false);
    expect(esMontoValido("-5")).toBe(false);
    expect(esMontoValido("")).toBe(false);
  });

  it("acepta cuotas entre 1,01 y 50 con hasta 2 decimales", () => {
    expect(esCuotaValida("1.01")).toBe(true);
    expect(esCuotaValida("50")).toBe(true);
    expect(esCuotaValida("1")).toBe(false);
    expect(esCuotaValida("50.01")).toBe(false);
    expect(esCuotaValida("2.555")).toBe(false);
  });

  it("nombra la liquidación según el estado", () => {
    expect(etiquetaLiquidacion("GANADA")).toBe("Pagado");
    expect(etiquetaLiquidacion("PERDIDA")).toBe("Pagado");
    expect(etiquetaLiquidacion("ANULADA")).toBe("Devuelto");
  });

  it("calcula la ganancia potencial redondeada a 2 decimales", () => {
    expect(gananciaPotencial(10000, 3)).toBe(30000);
    expect(gananciaPotencial(333.33, 3)).toBe(999.99);
  });

  it("mantiene la tabla de cuotas del servidor", () => {
    expect(CUOTAS_POR_DEFECTO).toEqual({ LOCAL: 2, EMPATE: 3, VISITANTE: 2.5 });
  });

  it("nombra el partido aunque falte un equipo", () => {
    expect(
      nombrePartido({ equipo_local_nombre: "Tigres", equipo_visitante_nombre: null }),
    ).toBe("Tigres vs Por definir");
  });
});
