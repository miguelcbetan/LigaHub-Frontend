import { describe, expect, it } from "vitest";
import {
  agregarMensajes,
  esEnvioBloqueado,
  marcarNoDisponible,
  formatearCorto,
  formatearFechaHora,
  normalizarCorreo,
  puedeEnviar,
  validarCorreo,
} from "./chat-utils";

describe("chat-utils (HU-GH-01)", () => {
  it("normaliza y valida el correo del destinatario (CA-03)", () => {
    expect(normalizarCorreo("  Dairo@Liga.TEST ")).toBe("dairo@liga.test");
    expect(validarCorreo("  Dairo@Liga.TEST ")).toBeNull();
    expect(validarCorreo("")).toMatch(/Ingresa el correo/);
    expect(validarCorreo("no-es-correo")).toMatch(/correo electrónico válido/);
  });

  it("no permite enviar mensajes vacíos ni demasiado largos (CA-13)", () => {
    expect(puedeEnviar("hola")).toBe(true);
    expect(puedeEnviar("")).toBe(false);
    expect(puedeEnviar("   \n\t")).toBe(false);
    expect(puedeEnviar("x".repeat(1001))).toBe(false);
  });

  it("formatea la fecha y la hora de envío (CA-09)", () => {
    const iso = "2026-12-01T20:15:00.000Z";
    expect(formatearFechaHora(iso)).not.toBe("");
    expect(formatearFechaHora("basura")).toBe("");
    const ahora = new Date(iso);
    expect(formatearCorto(iso, ahora).length).toBeLessThan(formatearFechaHora(iso).length);
  });

  it("agrega mensajes sin duplicarlos y en orden cronológico", () => {
    const m = (id: string, enviado_en: string) => ({ id, enviado_en });
    const actuales = [m("b", "2026-12-01T10:01:00Z"), m("a", "2026-12-01T10:00:00Z")];

    expect(
      agregarMensajes(actuales, [m("c", "2026-12-01T10:02:00Z"), m("b", "2026-12-01T10:01:00Z")]).map(
        ({ id }) => id,
      ),
    ).toEqual(["a", "b", "c"]);
  });

  it("reconoce el rechazo por destinatario no disponible y deja la conversación en solo lectura (CA-18)", () => {
    expect(esEnvioBloqueado({ status: 409, message: "x" })).toBe(true);
    expect(esEnvioBloqueado({ status: 404 })).toBe(false);
    expect(esEnvioBloqueado(new Error("x"))).toBe(false);

    const conversaciones = [
      { id: "c1", participante: { disponible: true }, extra: 1 },
      { id: "c2", participante: { disponible: true }, extra: 2 },
    ];
    expect(marcarNoDisponible(conversaciones, "c2")).toEqual([
      { id: "c1", participante: { disponible: true }, extra: 1 },
      { id: "c2", participante: { disponible: false }, extra: 2 },
    ]);
  });
});
