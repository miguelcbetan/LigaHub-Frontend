import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MensajeComposer } from "./MensajeComposer";

afterEach(cleanup);

const campo = () => screen.getByLabelText("Escribe un mensaje") as HTMLTextAreaElement;
const boton = () => screen.getByRole("button", { name: /enviar/i }) as HTMLButtonElement;

describe("MensajeComposer (HU-GH-01)", () => {
  it("no permite enviar un mensaje vacío o solo con espacios (CA-13)", () => {
    const onEnviar = vi.fn();
    render(<MensajeComposer conectado onEnviar={onEnviar} />);

    expect(boton().disabled).toBe(true);
    fireEvent.change(campo(), { target: { value: "   \n " } });
    expect(boton().disabled).toBe(true);
    fireEvent.keyDown(campo(), { key: "Enter" });
    expect(onEnviar).not.toHaveBeenCalled();
  });

  it("envía el texto recortado y lo limpia tras la confirmación", async () => {
    const onEnviar = vi.fn().mockResolvedValue(undefined);
    render(<MensajeComposer conectado onEnviar={onEnviar} />);

    fireEvent.change(campo(), { target: { value: "  ¡Gran partido!  " } });
    fireEvent.click(boton());

    await waitFor(() => expect(onEnviar).toHaveBeenCalledWith("¡Gran partido!"));
    await waitFor(() => expect(campo().value).toBe(""));
  });

  it("conserva el texto y muestra el error si no se confirma", async () => {
    const onEnviar = vi.fn().mockRejectedValue(new Error("Sin conexión con el chat."));
    render(<MensajeComposer conectado onEnviar={onEnviar} />);

    fireEvent.change(campo(), { target: { value: "hola" } });
    fireEvent.keyDown(campo(), { key: "Enter" });

    expect(await screen.findByText("Sin conexión con el chat.")).toBeTruthy();
    expect(campo().value).toBe("hola");
  });

  it("deshabilita el envío mientras no hay conexión", () => {
    render(<MensajeComposer conectado={false} onEnviar={vi.fn()} />);
    fireEvent.change(campo(), { target: { value: "hola" } });

    expect(boton().disabled).toBe(true);
  });

  it("no permite escribir ni enviar si el destinatario no está disponible (CA-18)", () => {
    const onEnviar = vi.fn();
    render(<MensajeComposer conectado bloqueado onEnviar={onEnviar} />);

    expect(campo().disabled).toBe(true);
    expect(campo().placeholder).toBe("No puedes enviar mensajes a este usuario");
    expect(boton().disabled).toBe(true);
    fireEvent.keyDown(campo(), { key: "Enter" });
    expect(onEnviar).not.toHaveBeenCalled();
  });
});
