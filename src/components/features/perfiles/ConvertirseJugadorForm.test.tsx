import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ConvertirseJugadorForm, validarFechaNacimiento } from "./ConvertirseJugadorForm";

afterEach(cleanup);

const completar = (fecha: string, nacionalidad: string) => {
  fireEvent.change(screen.getByLabelText("Fecha de nacimiento"), { target: { value: fecha } });
  fireEvent.change(screen.getByLabelText("Nacionalidad"), { target: { value: nacionalidad } });
  fireEvent.click(screen.getByRole("button", { name: /registrarme como jugador/i }));
};

describe("ConvertirseJugadorForm (HU-GH-01, CA-16)", () => {
  it("envía la fecha y la nacionalidad sin identificador de usuario", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ConvertirseJugadorForm onSubmit={onSubmit} />);

    completar("1986-10-08", "  Colombiana ");

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ fecha_nacimiento: "1986-10-08", nacionalidad: "Colombiana" }),
    );
  });

  it("valida la edad mínima y los campos obligatorios", () => {
    const onSubmit = vi.fn();
    render(<ConvertirseJugadorForm onSubmit={onSubmit} />);

    completar("", "");

    expect(screen.getByText("Ingresa tu fecha de nacimiento.")).toBeTruthy();
    expect(screen.getByText("Ingresa tu nacionalidad.")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("aplica la misma regla de edad que el servidor", () => {
    const hoy = new Date("2026-12-01T12:00:00Z");
    expect(validarFechaNacimiento("2012-12-01", hoy)).toBeNull();
    expect(validarFechaNacimiento("2012-12-02", hoy)).toMatch(/al menos 14 años/);
    expect(validarFechaNacimiento("2027-01-01", hoy)).toMatch(/futura/);
  });

  it("muestra el error del servidor, por ejemplo si ya es jugador", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Tu usuario ya está registrado como jugador"));
    render(<ConvertirseJugadorForm onSubmit={onSubmit} />);

    completar("1986-10-08", "Colombiana");

    expect(await screen.findByText("Tu usuario ya está registrado como jugador")).toBeTruthy();
  });
});
