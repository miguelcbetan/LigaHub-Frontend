import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MiMetodoPagoDTO } from "@/lib/api/business-aficionados";
import type { MetodoPagoDTO } from "@/lib/api/business-metodos-pago";
import { MetodoPagoFormModal } from "./MetodoPagoFormModal";
import { MetodosPagoTable } from "./MetodosPagoTable";
import { MisMetodosPagoTable } from "./MisMetodosPagoTable";

afterEach(cleanup);

const visa: MetodoPagoDTO = { id: "visa", nombre: "Visa", tipo: "TARJETA_CREDITO", activo: true, total_registros: 3 };
const pse: MetodoPagoDTO = { id: "pse", nombre: "PSE", tipo: "PSE", activo: false, total_registros: 0 };

describe("MetodoPagoFormModal (HU-GC-10)", () => {
  it("crea un método con nombre recortado, tipo y estado", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<MetodoPagoFormModal open onClose={onClose} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "  Bancolombia " } });
    fireEvent.change(screen.getByLabelText("Tipo"), { target: { value: "PSE" } });
    fireEvent.click(screen.getByRole("button", { name: "Crear método" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onSubmit).toHaveBeenCalledWith({ nombre: "Bancolombia", tipo: "PSE", activo: true });
  });

  it("exige nombre y tipo", () => {
    const onSubmit = vi.fn();
    render(<MetodoPagoFormModal open onClose={vi.fn()} onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "Crear método" }));

    expect(screen.getByRole("alert").textContent).toContain("Completa el nombre y el tipo");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("bloquea el tipo de un método que ya usan aficionados", () => {
    render(<MetodoPagoFormModal open onClose={vi.fn()} onSubmit={vi.fn()} metodo={visa} />);

    expect((screen.getByLabelText("Tipo") as HTMLSelectElement).disabled).toBe(true);
    expect(screen.getByText(/el tipo no se puede cambiar/)).toBeTruthy();
  });

  it("muestra el rechazo del servidor y queda abierto", async () => {
    const onClose = vi.fn();
    render(
      <MetodoPagoFormModal
        open
        onClose={onClose}
        onSubmit={vi.fn().mockRejectedValue(new Error("Ya existe un método de pago con ese nombre"))}
        metodo={pse}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Ya existe"));
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("MetodosPagoTable (HU-GC-10)", () => {
  it("muestra uso y estado, y solo deja eliminar los que nadie usa", () => {
    const onToggleActivo = vi.fn();
    render(
      <MetodosPagoTable metodos={[visa, pse]} onEdit={vi.fn()} onToggleActivo={onToggleActivo} onDelete={vi.fn()} />,
    );

    expect(screen.getByText("3 registros")).toBeTruthy();
    expect(screen.getByText("Sin aficionados")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Eliminar Visa" })).toBeNull();
    expect(screen.getByRole("button", { name: "Eliminar PSE" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Desactivar Visa" }));
    expect(onToggleActivo).toHaveBeenCalledWith(visa);
    expect(screen.getByRole("button", { name: "Activar PSE" })).toBeTruthy();
  });

  it("sin permisos no muestra acciones", () => {
    render(<MetodosPagoTable metodos={[visa]} />);

    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("MisMetodosPagoTable (HU-GC-10)", () => {
  it("marca como No disponible el método desactivado en el catálogo", () => {
    const registro: MiMetodoPagoDTO = {
      id: "r1", referencia: "**** 4242", fecha_registro: "2026-11-01",
      predeterminado: false, estado: "ACTIVO", metodo_pago_id: "visa",
      metodo_pago_nombre: "Visa", metodo_pago_tipo: "TARJETA_CREDITO", metodo_pago_activo: false,
      tiene_apuestas: false,
    };
    render(<MisMetodosPagoTable registros={[registro]} deleting={false} />);

    expect(screen.getByText("No disponible")).toBeTruthy();
  });
});
