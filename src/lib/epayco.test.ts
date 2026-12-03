import { afterEach, describe, expect, it, vi } from "vitest";
import { abrirCheckoutEpayco } from "./epayco";

describe("abrirCheckoutEpayco (HU-GE-04)", () => {
  afterEach(() => {
    delete window.ePayco;
  });

  it("abre la sesión creada por Business y avisa una sola vez al terminar", async () => {
    let hooks: Record<string, (data: unknown) => void> = {};
    const open = vi.fn();
    const configure = vi.fn(() => ({
      setHooks: (h: typeof hooks) => {
        hooks = h;
      },
      open,
    }));
    window.ePayco = { checkout: { configure } };
    const onFinalizar = vi.fn();

    await abrirCheckoutEpayco({ sessionId: "sesion-1", test: true, onFinalizar });

    expect(configure).toHaveBeenCalledWith({ sessionId: "sesion-1", type: "onpage", test: true });
    expect(open).toHaveBeenCalled();
    hooks.onResponse?.({});
    hooks.onClosed?.({});
    expect(onFinalizar).toHaveBeenCalledOnce();
  });
});
