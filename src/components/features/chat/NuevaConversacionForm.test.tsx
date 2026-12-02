import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NuevaConversacionForm } from "./NuevaConversacionForm";

afterEach(cleanup);

const escribir = (valor: string) =>
  fireEvent.change(screen.getByLabelText("Correo del hincha o jugador"), { target: { value: valor } });

describe("NuevaConversacionForm (HU-GH-01)", () => {
  it("inicia la conversación con el correo normalizado (CA-03)", async () => {
    const onIniciar = vi.fn().mockResolvedValue(undefined);
    render(<NuevaConversacionForm onIniciar={onIniciar} />);

    escribir("  Dairo@Liga.TEST ");
    fireEvent.click(screen.getByRole("button", { name: /iniciar/i }));

    await waitFor(() => expect(onIniciar).toHaveBeenCalledWith("dairo@liga.test"));
  });

  it("valida el correo antes de llamar al servidor", () => {
    const onIniciar = vi.fn();
    render(<NuevaConversacionForm onIniciar={onIniciar} />);

    escribir("no-es-correo");
    fireEvent.click(screen.getByRole("button", { name: /iniciar/i }));

    expect(screen.getByText("Ingresa un correo electrónico válido.")).toBeTruthy();
    expect(onIniciar).not.toHaveBeenCalled();
  });

  it("informa que el destinatario no está disponible (CA-05)", async () => {
    const onIniciar = vi.fn().mockRejectedValue(new Error("El destinatario no está disponible"));
    render(<NuevaConversacionForm onIniciar={onIniciar} />);

    escribir("nadie@liga.test");
    fireEvent.click(screen.getByRole("button", { name: /iniciar/i }));

    expect(await screen.findByText("El destinatario no está disponible")).toBeTruthy();
  });
});
