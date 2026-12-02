import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConversacionDTO, MensajeDTO } from "@/lib/api/business-chat";
import { ConversacionesList } from "./ConversacionesList";
import { ConversacionPanel } from "./ConversacionPanel";

afterEach(cleanup);

const conversacion = (disponible: boolean): ConversacionDTO => ({
  id: "c1",
  participante: { user_id: 7, nombre: "Dairo Moreno", email: "dairo@liga.test", perfiles: ["JUGADOR"], disponible },
  ultimo_mensaje: null,
  creada_en: "2026-12-01T10:00:00Z",
  ultimo_mensaje_en: null,
});

const mensaje: MensajeDTO = {
  id: "m1",
  conversacion_id: "c1",
  remitente_user_id: 7,
  remitente_nombre: "Dairo Moreno",
  contenido: "Hola Ana",
  enviado_en: "2026-12-01T10:00:00Z",
};

const renderPanel = (disponible: boolean) =>
  render(
    <ConversacionPanel
      conversacion={conversacion(disponible)}
      mensajes={[mensaje]}
      miUserId={42}
      cargando={false}
      error={null}
      hayAnteriores={false}
      estado="conectado"
      onCargarAnteriores={vi.fn()}
      onEnviar={vi.fn()}
    />,
  );

describe("ConversacionPanel y ConversacionesList (HU-GH-01, CA-18)", () => {
  it("conserva el historial pero bloquea el envío si el destinatario no está disponible", () => {
    renderPanel(false);

    expect(screen.getByText("Hola Ana")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toMatch(/ya no está disponible/);
    expect((screen.getByLabelText("Escribe un mensaje") as HTMLTextAreaElement).disabled).toBe(true);
  });

  it("permite escribir si el destinatario está disponible", () => {
    renderPanel(true);

    expect(screen.queryByText(/ya no está disponible/)).toBeNull();
    expect((screen.getByLabelText("Escribe un mensaje") as HTMLTextAreaElement).disabled).toBe(false);
  });

  it("marca en la lista las conversaciones con destinatario no disponible", () => {
    render(
      <ConversacionesList
        conversaciones={[conversacion(false), { ...conversacion(true), id: "c2" }]}
        seleccionadaId={null}
        miUserId={42}
        onSeleccionar={vi.fn()}
      />,
    );

    expect(screen.getAllByText("No disponible")).toHaveLength(1);
  });
});
